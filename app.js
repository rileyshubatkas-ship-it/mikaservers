const list = document.querySelector("#servers");
const statusLine = document.querySelector("#status");
const search = document.querySelector("#search");
let allServers = [];
let filter = "all";

function render() {
  const query = search.value.trim().toLowerCase();
  const items = allServers.filter(item => {
    const typeMatch = filter === "all" || item.server_type === filter;
    return typeMatch && (item.title || "").toLowerCase().includes(query);
  });
  list.innerHTML = "";
  if (!items.length) {
    list.innerHTML = '<div class="empty">Пока серверов нет. Новые публикации появятся здесь автоматически.</div>';
    return;
  }
  for (const item of items) {
    const card = document.createElement("article");
    card.className = "server";
    const title = document.createElement("h2");
    title.textContent = item.title || "Сервер";
    const meta = document.createElement("div");
    meta.className = "meta";
    const type = document.createElement("span");
    type.className = "tag";
    type.textContent = item.server_type === "farm" ? "Фарм" : item.server_type === "saboter" ? "Саботёр" : "Тип не указан";
    const players = document.createElement("span");
    players.textContent = item.players == null ? "Игроки: не указано" : `Игроки: ${item.players}`;
    meta.append(type, players);
    card.append(title, meta);
    if (item.server_link) {
      const link = document.createElement("a");
      link.href = item.server_link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Открыть сервер →";
      card.append(link);
    }
    list.append(card);
  }
}

async function load() {
  try {
    const response = await fetch("/api/servers");
    if (!response.ok) throw new Error("api");
    const data = await response.json();
    allServers = data.servers || [];
    statusLine.textContent = `Найдено серверов: ${allServers.length}`;
    render();
  } catch {
    statusLine.textContent = "Не удалось загрузить список. Попробуйте обновить страницу.";
  }
}
search.addEventListener("input", render);
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  filter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  render();
}));
load();
setInterval(load, 30000);
