import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyTelegramInitData(initData: string, botToken: string) {
  if (!initData || initData.length > 10000) throw new Error("Missing Telegram initData");
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash) throw new Error("Missing Telegram hash");
  params.delete("hash");

  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate > now + 300 || now - authDate > 86400) {
    throw new Error("Expired Telegram initData");
  }

  const checkString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const encoder = new TextEncoder();
  const webAppKey = await crypto.subtle.importKey(
    "raw", encoder.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const secret = await crypto.subtle.sign("HMAC", webAppKey, encoder.encode(botToken));
  const validationKey = await crypto.subtle.importKey(
    "raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", validationKey, encoder.encode(checkString))
  );
  const calculatedHash = [...signature].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!safeEqual(calculatedHash, receivedHash.toLowerCase())) {
    throw new Error("Invalid Telegram signature");
  }

  const userRaw = params.get("user");
  if (!userRaw) throw new Error("Missing Telegram user");
  const user = JSON.parse(userRaw);
  if (!Number.isSafeInteger(user.id) || user.id <= 0) throw new Error("Invalid Telegram user ID");
  return { id: user.id as number, first_name: String(user.first_name || "").slice(0, 64), last_name: String(user.last_name || "").slice(0, 64), username: String(user.username || "").slice(0, 64), photo_url: typeof user.photo_url === "string" && user.photo_url.startsWith("https://") ? user.photo_url.slice(0, 2048) : "" };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!supabaseUrl || !serviceKey || !botToken) {
      return json({ error: "Server secrets are not configured" }, 500);
    }

    const body = await req.json();
    const telegramUser = await verifyTelegramInitData(body.initData, botToken);
    const telegramId = telegramUser.id;
    const restUrl = `${supabaseUrl}/rest/v1/player_saves`;
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    if (body.action === "load") {
      const query = new URLSearchParams({
        select: "save_data",
        telegram_id: `eq.${telegramId}`,
        limit: "1",
      });
      const response = await fetch(`${restUrl}?${query}`, { headers });
      if (!response.ok) return json({ error: "Database read failed" }, 502);
      const rows = await response.json();
      const existing = rows[0]?.save_data && typeof rows[0].save_data === "object" ? rows[0].save_data : null;
      if (existing) {
        const profileName = [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(" ").trim()
          || (telegramUser.username ? `@${telegramUser.username}` : "Игрок FNAT1K");
        existing._profile = {
          name: profileName.slice(0, 130),
          username: telegramUser.username,
          photoUrl: telegramUser.photo_url,
        };
        await fetch(`${restUrl}?on_conflict=telegram_id`, {
          method: "POST",
          headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify([{ telegram_id: telegramId, save_data: existing, updated_at: new Date().toISOString() }]),
        });
      }
      return json({ save: existing });
    }

    if (body.action === "leaderboard") {
      const allRows: Array<{ telegram_id: number; save_data: Record<string, unknown> | null }> = [];
      const pageSize = 1000;
      // Read every saved player in pages so the board is not limited to the first page.
      for (let offset = 0; offset < 1000000; offset += pageSize) {
        const query = new URLSearchParams({
          select: "telegram_id,save_data",
          order: "telegram_id.asc",
          limit: String(pageSize),
          offset: String(offset),
        });
        const response = await fetch(`${restUrl}?${query}`, { headers });
        if (!response.ok) return json({ error: "Leaderboard read failed" }, 502);
        const page = await response.json();
        if (!Array.isArray(page)) return json({ error: "Invalid leaderboard response" }, 502);
        allRows.push(...page);
        if (page.length < pageSize) break;
      }

      const players = allRows.map((row) => {
        const data = row.save_data && typeof row.save_data === "object" ? row.save_data : {};
        const coins = Math.max(0, Number(data.coins) || 0);
        const taksas = Math.max(0, Number(data.taksas) || 0);
        const taps = Math.max(0, Number(data.taps) || 0);
        return {
          telegramId: Number(row.telegram_id),
          coins,
          taksas,
          taps,
          level: Math.min(1000, 1 + Math.floor(taps / 100)),
        };
      }).sort((a, b) => b.taps - a.taps || b.coins - a.coins || b.taksas - a.taksas);

      const myIndex = players.findIndex((player) => player.telegramId === telegramId);
      const profileFor = (player: typeof players[number]) => {
        const row = allRows.find((item) => Number(item.telegram_id) === player.telegramId);
        const profile = row?.save_data && typeof row.save_data === "object" && row.save_data._profile && typeof row.save_data._profile === "object"
          ? row.save_data._profile as Record<string, unknown> : {};
        const safePhoto = typeof profile.photoUrl === "string" && profile.photoUrl.startsWith("https://") ? profile.photoUrl : "";
        const safeName = typeof profile.name === "string" && profile.name.trim() ? profile.name.slice(0, 130) : "Игрок FNAT1K";
        const username = typeof profile.username === "string" ? profile.username.slice(0, 64) : "";
        const telegramLink = username ? `https://t.me/${username}` : `tg://user?id=${player.telegramId}`;
        return {
          name: safeName, username, photoUrl: safePhoto, telegramLink,
          coins: Math.floor(player.coins), taksas: Math.floor(player.taksas),
          taps: Math.floor(player.taps), level: player.level,
          isMe: player.telegramId === telegramId,
        };
      };
      return json({
        totalPlayers: players.length,
        myRank: myIndex >= 0 ? myIndex + 1 : null,
        myPlayer: myIndex >= 0 ? profileFor(players[myIndex]) : null,
        players: players.slice(0, 50).map((player) => {
          return profileFor(player);
        }),
      });
    }

    if (body.action === "save") {
      const saveData = body.saveData;
      if (!saveData || typeof saveData !== "object" || Array.isArray(saveData)) {
        return json({ error: "Invalid save data" }, 400);
      }
      if (JSON.stringify(saveData).length > 30000) return json({ error: "Save is too large" }, 413);
      // Identity is taken only from cryptographically verified Telegram initData, never from the browser save payload.
      const profileName = [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(" ").trim()
        || (telegramUser.username ? `@${telegramUser.username}` : "Игрок FNAT1K");
      saveData._profile = {
        name: profileName.slice(0, 130),
        username: telegramUser.username,
        photoUrl: telegramUser.photo_url,
      };

      const response = await fetch(`${restUrl}?on_conflict=telegram_id`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify([{
          telegram_id: telegramId,
          save_data: saveData,
          updated_at: new Date().toISOString(),
        }]),
      });
      if (!response.ok) return json({ error: "Database write failed" }, 502);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Request failed" }, 401);
  }
});
