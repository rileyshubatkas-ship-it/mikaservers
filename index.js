const CHANNEL_USERNAME = "depfarm";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/telegram" && request.method === "POST") {
      const expected = env.TELEGRAM_WEBHOOK_SECRET;
      const received = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (!expected || received !== expected) {
        return new Response("Unauthorized", { status: 401 });
      }
      const update = await request.json();
      if (update.channel_post) await saveChannelPost(update.channel_post, env);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/api/servers") {
      const { results } = await env.DB.prepare(
        "SELECT id, title, server_type, players, server_link, status, created_at FROM servers ORDER BY id DESC LIMIT 200"
      ).all();
      return Response.json(results || [], {
        headers: { "Access-Control-Allow-Origin": "*" }
      });
    }

    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, database: !!env.DB });
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("FARM HUB API is running. Upload the public site assets.", {
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
};

async function saveChannelPost(post, env) {
  const chatId = String(post.chat?.id ?? "");
  const messageId = String(post.message_id ?? "");
  const raw = post.text || post.caption || "";
  if (!chatId || !messageId || !raw.trim()) return;

  const lower = raw.toLowerCase();
  let type = "other";
  if (lower.includes("сабот") || lower.includes("saboter")) type = "saboteur";
  else if (lower.includes("фарм") || lower.includes("farm")) type = "farm";

  const entities = [...(post.entities || []), ...(post.caption_entities || [])];
  let link = null;
  for (const entity of entities) {
    if (entity.type === "url") {
      link = raw.substring(entity.offset, entity.offset + entity.length);
      break;
    }
    if (entity.type === "text_link" && entity.url) {
      link = entity.url;
      break;
    }
  }
  if (!link) {
    const match = raw.match(/https?:\/\/[^\s]+/i);
    if (match) link = match[0].replace(/[),.!?]+$/, "");
  }

  const title = raw.split("\n").map(s => s.trim()).find(Boolean)?.slice(0, 180) || "Новый сервер";
  const playerMatch = raw.match(/(\d{1,2})\s*(?:\/|из)\s*20\s*(?:игрок|чел|player)?/i);
  const players = playerMatch ? Number(playerMatch[1]) : null;

  await env.DB.prepare(
    `INSERT OR IGNORE INTO servers
     (channel_id, message_id, title, server_type, players, server_link, status)
     VALUES (?, ?, ?, ?, ?, ?, 'active')`
  ).bind(chatId, messageId, title, type, players, link).run();
}
