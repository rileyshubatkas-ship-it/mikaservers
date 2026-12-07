let allServers=[];let currentFilter="all";
const root=document.querySelector("#servers");
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const items=currentFilter==="all"?allServers:allServers.filter(x=>x.server_type===currentFilter);
 document.querySelector("#count").textContent=allServers.length;
 if(!items.length){root.innerHTML='<div class="empty">Пока серверов нет. Новые публикации появятся здесь автоматически после подключения бота.</div>';return;}
 root.innerHTML=items.map(x=>`<article class="server"><div><h3>${esc(x.title)}</h3><div class="meta"><span class="tag">${x.server_type==="farm"?"Фарм":x.server_type==="saboteur"?"Саботёр":"Другое"}</span><span>${x.players==null?"Игроки: нет данных":`Игроки: ${x.players}`}</span></div></div>${x.server_link?`<a class="join" href="${esc(x.server_link)}" target="_blank" rel="noopener">Открыть сервер ↗</a>`:"<span class='meta'>Ссылка не указана</span>"}</article>`).join("");
}
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-filter]").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentFilter=b.dataset.filter;render();}));
async function load(){try{const r=await fetch("/api/servers");if(!r.ok)throw Error();allServers=await r.json();render();}catch(e){root.innerHTML='<div class="empty">Не удалось загрузить каталог. Проверь подключение сервера.</div>';}}
load();setInterval(load,30000);
