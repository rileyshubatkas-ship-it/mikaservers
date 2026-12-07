function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

function getText(message) {
  return (message.text || message.caption || "").trim();
}

function classify(text) {
  const value = text.toLowerCase();
  if (value.includes("сабот") || value.includes("saboter")) return "saboter";
  if (value.includes("фарм") || value.includes("farm")) return "farm";
  return "other";
}

function findLink(text, entities = []) {
  for (const entity of entities) {
    if (entity.type === "url") {
      return text.slice(entity.offset, entity.offset + entity.length);
    }
    if (entity.type === "text_link" && entity.url) return entity.url;
  }
  const match = text.match(/https?:\/\/[^\s)]+/i);
  return match ? match[0] : null;
}

function findPlayers(text) {
  const match = text.match(/(?:игрок(?:ов|а)?|players?)\s*[:=—-]?\s*(\d{1,2})/i);
  return match ? Number(match[1]) : null;
}

async function savePost(update, env) {
  const message = update.channel_post;
  if (!message) return;

  const text = getText(message);
  if (!text) return;

  const entities = message.entities || message.caption_entities || [];
  const title = text.split(/\r?\n/).map(s => s.trim()).find(Boolean)?.slice(0, 180) || "Сервер";
  const channelId = String(message.chat.id);
  const messageId = String(message.message_id);

  await env.DB.prepare(`
    INSERT INTO servers
      (channel_id, message_id, title, server_type, players, server_link, status)
    VALUES (?, ?, ?, ?, ?, ?, 'active')
    ON CONFLICT(channel_id, message_id) DO NOTHING
  `).bind(
    channelId,
    messageId,
    title,
    classify(text),
    findPlayers(text),
    findLink(text, entities)
  ).run();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/servers" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(`
          SELECT id, title, server_type, players, server_link, status, created_at
          FROM servers
          ORDER BY id DESC
          LIMIT 200
        `).all();
        return json({ servers: results || [] });
      } catch (error) {
        return json({ error: "Не удалось получить список серверов" }, 500);
      }
    }

    if (url.pathname === "/telegram" && request.method === "POST") {
      const expected = env.TELEGRAM_WEBHOOK_SECRET;
      const received = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (!expected || received !== expected) return new Response("Forbidden", { status: 403 });

      try {
        const update = await request.json();
        await savePost(update, env);
        return new Response("ok");
      } catch (error) {
        return new Response("Bad Request", { status: 400 });
      }
    }

    if (url.pathname === "/health") return json({ ok: true, service: "farm-hub" });

    return env.ASSETS.fetch(request);
  }
};
