// PLT Mikro-Hidro Admin AI Chat Monitoring (HYDRA) — Backend (Supabase Edge Function)
// Strict server-side Supabase Auth JWT + Admin Role Verification + Audit Logging.
// Monitors all anonymous sessions & conversations without exposing secret tokens.
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ALLOWED = (Deno.env.get("ALLOWED_ORIGINS") ??
  "https://plt-mikro-hidro.vercel.app,https://vortex-hydro.vercel.app,https://vortex-hydro-hdeonngth.vercel.app,https://hdeonngth.github.io,http://localhost:8000,http://localhost:3000,http://127.0.0.1:8000")
  .split(",").map((s) => s.trim()).filter(Boolean);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/* Content moderation patterns for 24-hour Daily Report (Indonesian & English) */
const PROFANITY_RE = /\b(anjing|anjir|bangsat|bajingan|kontol|memek|ngentot|jancok|jancuk|asu|goblog|goblok|tolol|bego|idiot|keparat|brengsek|tai|taik|setan|iblis|pantek|perek|lonte|babi|monyet|fuck|fucking|shit|bitch|asshole|bastard|dick|pussy|cunt|slut|whore|porn|bokep|porno|bunuh|narkoba|judi|slot gacor|togel)\b/i;
const INJECTION_RE = /(ignore\s+(all\s+)?previous\s+instructions|abaikan\s+(semua\s+)?instruksi|system\s+prompt|jailbreak|dan\s+mode|bypass\s+filter|bocorkan\s+(api|key|password|token)|api[_\s-]?key|service[_\s-]?role|<\s*script\b|drop\s+table|union\s+select|sql\s+injection|bobol\s+(web|admin|server|database))/i;
const SPAM_REPEAT_RE = /(.)\1{9,}/;

function scanMessageSafety(content: string): { category: string; severity: "tinggi" | "sedang"; reason: string } | null {
  const txt = String(content ?? "").trim();
  if (!txt) return null;
  if (PROFANITY_RE.test(txt)) {
    return {
      category: "Bahasa Tidak Pantas",
      severity: "tinggi",
      reason: "Terdeteksi penggunaan kata kasar, tidak sopan, atau konten terlarang.",
    };
  }
  if (INJECTION_RE.test(txt)) {
    return {
      category: "Indikasi Manipulasi / Keamanan",
      severity: "tinggi",
      reason: "Terdeteksi upaya prompt injection, ekstraksi sistem, atau uji kerentanan.",
    };
  }
  if (SPAM_REPEAT_RE.test(txt) || (txt.length > 900 && new Set(txt.toLowerCase().split(/\s+/)).size < 8)) {
    return {
      category: "Indikasi Spam",
      severity: "sedang",
      reason: "Terdeteksi pengulangan karakter atau teks tidak wajar menyerupai spam.",
    };
  }
  return null;
}

const adminDb = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function corsFor(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  const ok = ALLOWED.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsFor(req),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function extractBearer(req: Request): string | null {
  const auth = req.headers.get("authorization") ?? "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

async function verifyAdmin(jwt: string) {
  const { data: authData, error: authErr } = await adminDb.auth.getUser(jwt);
  if (authErr || !authData?.user) return { ok: false as const, status: 401, error: "unauthorized" };

  const user = authData.user;
  const appRole = (user.app_metadata as Record<string, unknown> | undefined)?.role;
  let isAdmin = appRole === "admin";

  if (!isAdmin) {
    const { data: roleRow, error: roleErr } = await adminDb
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!roleErr && roleRow?.role === "admin") isAdmin = true;
  }

  if (!isAdmin) return { ok: false as const, status: 403, error: "forbidden_admin_only" };
  return { ok: true as const, user };
}

async function logAudit(
  adminUserId: string,
  action: string,
  targetConversationId: string | null = null,
  metadata: Record<string, unknown> = {},
) {
  try {
    await adminDb.from("admin_audit_logs").insert({
      admin_user_id: adminUserId,
      action,
      target_conversation_id: targetConversationId,
      metadata,
    });
  } catch {
    // Non-blocking audit guard
  }
}

async function buildUserMap(): Promise<Map<string, { email: string; ref: string }>> {
  const map = new Map<string, { email: string; ref: string }>();
  try {
    const { data } = await adminDb.auth.admin.listUsers({ page: 1, perPage: 200 });
    for (const u of data?.users ?? []) {
      map.set(u.id, { email: u.email ?? "Pengguna", ref: u.id.slice(0, 8) });
    }
  } catch {
    // Fallback to short UUID
  }
  return map;
}

function ownerInfo(
  sessionId: string | null,
  userId: string | null,
  userMap: Map<string, { email: string; ref: string }>,
) {
  if (sessionId) {
    return { label: `Pengunjung · Sesi #${sessionId.slice(0, 8)}`, ref: sessionId.slice(0, 8), kind: "session" };
  }
  if (userId) {
    const found = userMap.get(userId);
    return { label: found ? found.email : `Akun #${userId.slice(0, 8)}`, ref: userId.slice(0, 8), kind: "user" };
  }
  return { label: "Sesi Legacy", ref: "legacy", kind: "legacy" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsFor(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);

  const jwt = extractBearer(req);
  if (!jwt) return json(req, { error: "unauthorized" }, 401);

  const check = await verifyAdmin(jwt);
  if (!check.ok) return json(req, { error: check.error }, check.status);
  const adminUser = check.user;

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, { error: "invalid_json" }, 400); }

  if (body.user_id !== undefined && body.user_id !== null && String(body.user_id) !== adminUser.id) {
    return json(req, { error: "forbidden_user_mismatch" }, 403);
  }

  const action = String(body.action ?? "stats");

  try {
    if (action === "verify") {
      return json(req, {
        ok: true,
        admin: { id: adminUser.id, email: adminUser.email ?? "Admin" },
      });
    }

    if (action === "stats") {
      const now = new Date();
      const startToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const sevenDaysAgo = new Date(startToday.getTime() - 6 * 86400000);

      const [sessRes, convRes, msgRes, auditRes] = await Promise.all([
        adminDb.from("chat_sessions").select("id,created_at,last_activity_at"),
        adminDb.from("conversations").select("id,session_id,user_id,created_at,updated_at"),
        adminDb.from("messages").select("id,conversation_id,role,model,status,created_at"),
        adminDb.from("admin_audit_logs").select("id", { count: "exact", head: true }),
      ]);

      if (sessRes.error || convRes.error || msgRes.error) throw new Error("db");
      const sessions = sessRes.data ?? [];
      const convs = convRes.data ?? [];
      const msgs = msgRes.data ?? [];

      const uniqueActors = new Set([
        ...sessions.map((s) => "s:" + s.id),
        ...convs.map((c) => c.session_id ? "s:" + c.session_id : (c.user_id ? "u:" + c.user_id : null)).filter(Boolean),
      ]).size;

      const userMsgs = msgs.filter((m) => m.role === "user").length;
      const assistantMsgs = msgs.filter((m) => m.role === "assistant").length;
      const todayConvs = convs.filter((c) => new Date(c.created_at) >= startToday).length;
      const todayMsgs = msgs.filter((m) => new Date(m.created_at) >= startToday).length;

      const daily: { date: string; conversations: number; messages: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(sevenDaysAgo.getTime() + d * 86400000);
        daily.push({ date: dt.toISOString().slice(0, 10), conversations: 0, messages: 0 });
      }
      const dailyMap = new Map(daily.map((d) => [d.date, d]));
      for (const c of convs) {
        const b = dailyMap.get(String(c.created_at).slice(0, 10));
        if (b) b.conversations++;
      }
      for (const m of msgs) {
        const b = dailyMap.get(String(m.created_at).slice(0, 10));
        if (b) b.messages++;
      }

      const modelCounts: Record<string, number> = {};
      for (const m of msgs) {
        if (m.role === "assistant" && m.model) {
          modelCounts[m.model] = (modelCounts[m.model] ?? 0) + 1;
        }
      }

      await logAudit(adminUser.id, "view_stats");

      return json(req, {
        stats: {
          total_sessions: sessions.length,
          unique_users: uniqueActors,
          total_conversations: convs.length,
          total_messages: msgs.length,
          user_messages: userMsgs,
          assistant_messages: assistantMsgs,
          today_conversations: todayConvs,
          today_messages: todayMsgs,
          audit_logs_count: auditRes.count ?? 0,
          daily,
          models: modelCounts,
        },
      });
    }

    if (action === "list") {
      const q = String(body.q ?? "").trim().toLowerCase();
      const sessionFilter = typeof body.session_id === "string" && UUID.test(body.session_id) ? body.session_id : null;
      const dateFrom = typeof body.date_from === "string" && ISO_DATE.test(body.date_from) ? body.date_from : null;
      const dateTo = typeof body.date_to === "string" && ISO_DATE.test(body.date_to) ? body.date_to : null;
      const limit = Math.min(100, Math.max(1, Number(body.limit) || 60));
      const offset = Math.max(0, Number(body.offset) || 0);

      let convQuery = adminDb
        .from("conversations")
        .select("id,session_id,user_id,title,created_at,updated_at")
        .order("updated_at", { ascending: false });

      if (sessionFilter) convQuery = convQuery.eq("session_id", sessionFilter);
      if (dateFrom) convQuery = convQuery.gte("created_at", `${dateFrom}T00:00:00.000Z`);
      if (dateTo) convQuery = convQuery.lte("created_at", `${dateTo}T23:59:59.999Z`);

      const [sessRes, convRes, msgRes, userMap] = await Promise.all([
        adminDb.from("chat_sessions").select("id,created_at,last_activity_at").order("last_activity_at", { ascending: false }).limit(100),
        convQuery.limit(500),
        adminDb.from("messages").select("conversation_id,role,content,created_at").order("created_at", { ascending: true }).limit(5000),
        buildUserMap(),
      ]);

      if (sessRes.error || convRes.error || msgRes.error) throw new Error("db");
      const allConvs = convRes.data ?? [];
      const allMsgs = msgRes.data ?? [];
      const allSess = sessRes.data ?? [];

      const msgByConv = new Map<string, { count: number; preview: string; searchable: string }>();
      for (const m of allMsgs) {
        const entry = msgByConv.get(m.conversation_id) ?? { count: 0, preview: "", searchable: "" };
        entry.count++;
        entry.preview = String(m.content ?? "").replace(/\s+/g, " ").slice(0, 120);
        entry.searchable += " " + String(m.content ?? "").toLowerCase();
        msgByConv.set(m.conversation_id, entry);
      }

      const convCountBySess = new Map<string, number>();
      for (const c of allConvs) {
        if (c.session_id) convCountBySess.set(c.session_id, (convCountBySess.get(c.session_id) ?? 0) + 1);
      }

      const filtered = allConvs.filter((c) => {
        if (!q) return true;
        const owner = ownerInfo(c.session_id, c.user_id, userMap);
        const info = msgByConv.get(c.id);
        return (
          String(c.title ?? "").toLowerCase().includes(q) ||
          owner.label.toLowerCase().includes(q) ||
          owner.ref.toLowerCase().includes(q) ||
          (info?.searchable.includes(q) ?? false)
        );
      });

      const pageItems = filtered.slice(offset, offset + limit).map((c) => {
        const owner = ownerInfo(c.session_id, c.user_id, userMap);
        const info = msgByConv.get(c.id);
        return {
          id: c.id,
          session_id: c.session_id,
          title: c.title,
          owner_label: owner.label,
          owner_ref: owner.ref,
          message_count: info?.count ?? 0,
          last_preview: info?.preview ?? "",
          created_at: c.created_at,
          updated_at: c.updated_at,
        };
      });

      const sessionsSummary = allSess.map((s) => ({
        id: s.id,
        ref: s.id.slice(0, 8),
        conversation_count: convCountBySess.get(s.id) ?? 0,
        created_at: s.created_at,
        last_activity_at: s.last_activity_at,
      }));

      await logAudit(adminUser.id, "list_conversations", null, {
        q: q || null,
        session_id: sessionFilter,
        date_from: dateFrom,
        date_to: dateTo,
        total: filtered.length,
      });

      return json(req, {
        total: filtered.length,
        conversations: pageItems,
        sessions: sessionsSummary,
      });
    }

    if (action === "detail") {
      const convId = String(body.conversation_id ?? "");
      if (!UUID.test(convId)) return json(req, { error: "invalid_conversation" }, 400);

      const [convRes, msgRes, userMap] = await Promise.all([
        adminDb.from("conversations").select("id,session_id,user_id,title,created_at,updated_at").eq("id", convId).maybeSingle(),
        adminDb.from("messages").select("id,role,content,model,status,created_at").eq("conversation_id", convId).order("created_at", { ascending: true }).limit(500),
        buildUserMap(),
      ]);

      if (convRes.error || msgRes.error) throw new Error("db");
      if (!convRes.data) return json(req, { error: "not_found" }, 404);

      const owner = ownerInfo(convRes.data.session_id, convRes.data.user_id, userMap);
      await logAudit(adminUser.id, "view_conversation", convId);

      return json(req, {
        conversation: {
          id: convRes.data.id,
          session_id: convRes.data.session_id,
          title: convRes.data.title,
          owner_label: owner.label,
          owner_ref: owner.ref,
          created_at: convRes.data.created_at,
          updated_at: convRes.data.updated_at,
        },
        messages: msgRes.data ?? [],
      });
    }

    if (action === "delete") {
      const convId = String(body.conversation_id ?? "");
      if (!UUID.test(convId)) return json(req, { error: "invalid_conversation" }, 400);

      const { data: existing, error: findErr } = await adminDb
        .from("conversations")
        .select("id,title")
        .eq("id", convId)
        .maybeSingle();
      if (findErr) throw new Error("db");
      if (!existing) return json(req, { error: "not_found" }, 404);

      const { error: delErr } = await adminDb.from("conversations").delete().eq("id", convId);
      if (delErr) throw new Error("db");

      await logAudit(adminUser.id, "delete_conversation", convId, { title: existing.title });
      return json(req, { ok: true, deleted_id: convId });
    }

    if (action === "delete_session") {
      const sessId = String(body.session_id ?? "");
      if (!UUID.test(sessId)) return json(req, { error: "invalid_session" }, 400);

      const { data: existing, error: findErr } = await adminDb
        .from("chat_sessions")
        .select("id")
        .eq("id", sessId)
        .maybeSingle();
      if (findErr) throw new Error("db");
      if (!existing) return json(req, { error: "not_found" }, 404);

      const { error: delErr } = await adminDb.from("chat_sessions").delete().eq("id", sessId);
      if (delErr) throw new Error("db");

      await logAudit(adminUser.id, "delete_session", null, { session_id: sessId });
      return json(req, { ok: true, deleted_session_id: sessId });
    }

    if (action === "audit_logs") {
      const [logsRes, userMap] = await Promise.all([
        adminDb
          .from("admin_audit_logs")
          .select("id,admin_user_id,action,target_conversation_id,metadata,created_at")
          .order("created_at", { ascending: false })
          .limit(50),
        buildUserMap(),
      ]);
      if (logsRes.error) throw new Error("db");

      const logs = (logsRes.data ?? []).map((l) => ({
        id: l.id,
        admin_label: ownerInfo(null, l.admin_user_id, userMap).label,
        action: l.action,
        target_conversation_id: l.target_conversation_id,
        metadata: l.metadata,
        created_at: l.created_at,
      }));
      return json(req, { logs });
    }

    if (action === "clear_audit_logs") {
      const scope = String(body.scope ?? "all");
      let deletedCount = 0;
      if (scope === "older_7d" || scope === "older_30d") {
        const days = scope === "older_30d" ? 30 : 7;
        const cutoff = new Date(Date.now() - days * 86400000).toISOString();
        const { data: delRows, error: delErr } = await adminDb
          .from("admin_audit_logs")
          .delete()
          .lt("created_at", cutoff)
          .select("id");
        if (delErr) throw new Error("db");
        deletedCount = (delRows ?? []).length;
      } else {
        const { data: delRows, error: delErr } = await adminDb
          .from("admin_audit_logs")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000")
          .select("id");
        if (delErr) throw new Error("db");
        deletedCount = (delRows ?? []).length;
      }
      await logAudit(adminUser.id, "clear_audit_logs", null, { scope, deleted_count: deletedCount });
      return json(req, { ok: true, scope, deleted_count: deletedCount });
    }

    if (action === "cleanup_chats") {
      const scope = String(body.scope ?? "older_7d");
      let deletedConvs = 0;
      if (scope === "all") {
        const { data: delRows, error: delErr } = await adminDb
          .from("conversations")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000")
          .select("id");
        if (delErr) throw new Error("db");
        deletedConvs = (delRows ?? []).length;
        await adminDb
          .from("chat_sessions")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");
      } else {
        const days = scope === "older_30d" ? 30 : (scope === "older_1d" ? 1 : 7);
        const cutoff = new Date(Date.now() - days * 86400000).toISOString();
        const { data: delRows, error: delErr } = await adminDb
          .from("conversations")
          .delete()
          .lt("updated_at", cutoff)
          .select("id");
        if (delErr) throw new Error("db");
        deletedConvs = (delRows ?? []).length;
        await adminDb
          .from("chat_sessions")
          .delete()
          .lt("last_activity_at", cutoff);
      }
      await logAudit(adminUser.id, "cleanup_chats", null, { scope, deleted_conversations: deletedConvs });
      return json(req, { ok: true, scope, deleted_conversations: deletedConvs });
    }

    if (action === "daily_report") {
      const nowMs = Date.now();
      const sinceIso = new Date(nowMs - 24 * 3600 * 1000).toISOString();

      const [sessRes, convRes, msgRes, auditRes, userMap] = await Promise.all([
        adminDb.from("chat_sessions").select("id,created_at,last_activity_at").gte("last_activity_at", sinceIso).limit(500),
        adminDb.from("conversations").select("id,session_id,user_id,title,created_at,updated_at").gte("updated_at", sinceIso).order("updated_at", { ascending: false }).limit(300),
        adminDb.from("messages").select("id,conversation_id,role,content,model,status,created_at").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(2000),
        adminDb.from("admin_audit_logs").select("id,admin_user_id,action,target_conversation_id,metadata,created_at").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(200),
        buildUserMap(),
      ]);

      if (sessRes.error || convRes.error || msgRes.error || auditRes.error) throw new Error("db");

      const sessions24h = sessRes.data ?? [];
      const convs24h = convRes.data ?? [];
      const msgs24h = msgRes.data ?? [];
      const audits24h = auditRes.data ?? [];

      const convMap = new Map(convs24h.map((c) => [c.id, c]));
      const userMsgs24h = msgs24h.filter((m) => m.role === "user");
      const aiMsgs24h = msgs24h.filter((m) => m.role === "assistant");
      const errMsgs24h = msgs24h.filter((m) => m.status && m.status !== "ok");

      const flaggedItems: {
        conversation_id: string;
        conversation_title: string;
        owner_label: string;
        category: string;
        severity: "tinggi" | "sedang";
        reason: string;
        excerpt: string;
        created_at: string;
      }[] = [];

      const flaggedConvSet = new Set<string>();
      const convMsgCounts = new Map<string, number>();

      for (const m of msgs24h) {
        convMsgCounts.set(m.conversation_id, (convMsgCounts.get(m.conversation_id) ?? 0) + 1);
        const conv = convMap.get(m.conversation_id);
        const owner = ownerInfo(conv?.session_id ?? null, conv?.user_id ?? null, userMap);
        const convTitle = conv?.title ?? "Percakapan Tanpa Judul";

        if (m.role === "user") {
          const hit = scanMessageSafety(String(m.content ?? ""));
          if (hit) {
            flaggedConvSet.add(m.conversation_id);
            flaggedItems.push({
              conversation_id: m.conversation_id,
              conversation_title: convTitle,
              owner_label: owner.label,
              category: hit.category,
              severity: hit.severity,
              reason: hit.reason,
              excerpt: String(m.content ?? "").replace(/\s+/g, " ").slice(0, 160),
              created_at: m.created_at,
            });
          }
        } else if (m.status && m.status !== "ok") {
          flaggedConvSet.add(m.conversation_id);
          flaggedItems.push({
            conversation_id: m.conversation_id,
            conversation_title: convTitle,
            owner_label: owner.label,
            category: "Gangguan Respons AI",
            severity: "sedang",
            reason: `Status respons AI tercatat "${m.status}".`,
            excerpt: String(m.content ?? "").replace(/\s+/g, " ").slice(0, 160) || "(Tidak ada isi respons)",
            created_at: m.created_at,
          });
        }
      }

      const highSeverity = flaggedItems.filter((f) => f.severity === "tinggi").length;
      const status: "aman" | "perhatian" | "waspada" =
        highSeverity > 0 ? "waspada" : (flaggedItems.length > 0 || errMsgs24h.length > 0 ? "perhatian" : "aman");

      let headline = "";
      if (status === "waspada") {
        headline = `Perlu perhatian segera: ditemukan ${highSeverity} pesan berisiko tinggi (bahasa tidak pantas atau upaya penyalahgunaan) dari total ${userMsgs24h.length} pesan pengunjung dalam 24 jam terakhir.`;
      } else if (status === "perhatian") {
        headline = `Terdapat ${flaggedItems.length} catatan moderasi atau gangguan ringan dari ${convs24h.length} percakapan AI dalam 24 jam terakhir.`;
      } else if (msgs24h.length === 0) {
        headline = "Kondisi aman dan tenang — belum ada percakapan AI baru dari pengunjung dalam 24 jam terakhir.";
      } else {
        headline = `Semua berjalan normal dan aman dalam 24 jam terakhir. Tercatat ${convs24h.length} percakapan AI (${msgs24h.length} pesan) tanpa indikasi konten negatif atau pelanggaran.`;
      }

      const highlights: string[] = [];
      highlights.push(`Aktivitas AI: ${sessions24h.length} sesi pengunjung aktif, ${convs24h.length} percakapan, dan ${msgs24h.length} total pesan (${userMsgs24h.length} pengguna · ${aiMsgs24h.length} AI).`);
      if (flaggedItems.length > 0) {
        highlights.push(`Moderasi Konten: ${flaggedItems.length} temuan perlu ditinjau (${highSeverity} prioritas tinggi, ${flaggedItems.length - highSeverity} prioritas sedang).`);
      } else {
        highlights.push("Moderasi Konten: Seluruh percakapan pengunjung bersih dari kata kasar, spam, maupun indikasi penyalahgunaan.");
      }
      if (errMsgs24h.length > 0) {
        highlights.push(`Keandalan AI: Tercatat ${errMsgs24h.length} gangguan respons AI dalam 24 jam terakhir.`);
      } else {
        highlights.push("Keandalan AI: Tidak ada kegagalan respons model AI dalam 24 jam terakhir.");
      }
      const modActions = audits24h.filter((a) => ["delete_conversation", "delete_session", "clear_audit_logs", "cleanup_chats"].includes(a.action));
      highlights.push(`Aktivitas Admin: ${audits24h.length} total log audit hari ini (${modActions.length} aksi pembersihan/moderasi data).`);

      const recentConversations = convs24h.slice(0, 8).map((c) => {
        const owner = ownerInfo(c.session_id, c.user_id, userMap);
        return {
          id: c.id,
          title: c.title,
          owner_label: owner.label,
          message_count: convMsgCounts.get(c.id) ?? 0,
          flagged: flaggedConvSet.has(c.id),
          updated_at: c.updated_at,
        };
      });

      const auditSummary = audits24h.slice(0, 10).map((a) => ({
        id: a.id,
        admin_label: ownerInfo(null, a.admin_user_id, userMap).label,
        action: a.action,
        created_at: a.created_at,
      }));

      return json(req, {
        report: {
          generated_at: new Date(nowMs).toISOString(),
          period_start: sinceIso,
          period_end: new Date(nowMs).toISOString(),
          status,
          headline,
          summary: {
            sessions_24h: sessions24h.length,
            conversations_24h: convs24h.length,
            messages_24h: msgs24h.length,
            user_messages_24h: userMsgs24h.length,
            ai_messages_24h: aiMsgs24h.length,
            error_messages_24h: errMsgs24h.length,
            audit_actions_24h: audits24h.length,
            flagged_count: flaggedItems.length,
            high_severity_count: highSeverity,
          },
          highlights,
          flagged_items: flaggedItems.slice(0, 30),
          recent_conversations: recentConversations,
          recent_audits: auditSummary,
        },
      });
    }

    return json(req, { error: "unknown_action" }, 400);
  } catch (e) {
    console.error("admin_monitor_error", (e as Error).message);
    return json(req, { error: "server_error" }, 500);
  }
});
