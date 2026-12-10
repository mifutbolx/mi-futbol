/*
 MI FÚTBOL — interfaz estática + API.
 Por defecto usa football-data.org (token gratuito requerido).
 No pongas tu token en este archivo si el repositorio será público.
 Para publicar de forma segura, sigue README.md y usa Cloudflare Worker como proxy.
*/
const API_BASE = "https://api.football-data.org/v4";
const API_TOKEN = ""; // Solo para pruebas locales. En producción utiliza el proxy descrito en README.
const PROXY_URL = ""; // Pega aquí la URL de tu Cloudflare Worker, por ejemplo https://futbol-api.tucuenta.workers.dev
const $ = s => document.querySelector(s);
let matches=[], filter="all", view="scores", favorites=JSON.parse(localStorage.getItem("mf-favs")||"[]"), lastData=false;
const compNames={PL:"Premier League",PD:"LaLiga",BL1:"Bundesliga",SA:"Serie A",FL1:"Ligue 1",CL:"Champions League"};
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function status(m){return ["IN_PLAY","PAUSED","LIVE"].includes(m.status)?"live":["FINISHED"].includes(m.status)?"finished":"scheduled";}
function dateText(s){return new Date(s).toLocaleString("es-ES",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});}
async function api(path){
 const url=(PROXY_URL?PROXY_URL.replace(/\/$/,"")+path:API_BASE+path);
 const headers=PROXY_URL?{}:{"X-Auth-Token":API_TOKEN};
 const r=await fetch(url,{headers}); if(!r.ok) throw new Error("La API respondió "+r.status+". Comprueba el plan, token o límites."); return r.json();
}
async function loadMatches(){
 $("#notice").textContent=PROXY_URL||API_TOKEN?"Conectando con el proveedor de datos…":"La web está lista. Para ver datos reales, configura una fuente gratuita siguiendo el README.";
 if(!PROXY_URL&&!API_TOKEN){matches=[];render();$("#updated").textContent="Demo sin datos conectados";return;}
 try{
  const d=await api("/matches"); matches=d.matches||[];lastData=true;
  $("#notice").textContent="Datos recibidos de football-data.org. La disponibilidad de partidos y estadísticas depende de la competición y del plan.";
  $("#updated").textContent="Actualizado: "+new Date().toLocaleTimeString("es-ES");
  const leagues=[...new Set(matches.map(m=>m.competition?.code).filter(Boolean))];
  $("#league").innerHTML='<option value="">Todas las ligas</option>'+leagues.map(c=>`<option value="${esc(c)}">${esc(compNames[c]||c)}</option>`).join("");
  render();
 }catch(e){$("#notice").textContent=e.message;$("#updated").textContent="Error de conexión";render();}
}
function visible(){const q=$("#search").value.toLowerCase(),lg=$("#league").value;return matches.filter(m=>(filter==="all"||status(m)===filter)&&(!lg||m.competition?.code===lg)&&(!q||(m.homeTeam?.name+" "+m.awayTeam?.name+" "+m.competition?.name).toLowerCase().includes(q)));}
function matchCard(m){const st=status(m),fav=favorites.includes(m.id);return `<article class="match"><div><div class="league-name">${esc(m.competition?.name||"Fútbol")} · ${esc(m.competition?.area?.name||"")}</div><div class="teams"><div class="team"><span>${esc(m.homeTeam?.name||"Local")}</span><span class="score">${m.score?.fullTime?.home??m.score?.halfTime?.home??"—"}</span></div><div class="team"><span>${esc(m.awayTeam?.name||"Visitante")}</span><span class="score">${m.score?.fullTime?.away??m.score?.halfTime?.away??"—"}</span></div></div><div class="match-meta"><span class="${st==="live"?"status":""}">${st==="live"?"● EN DIRECTO":st==="finished"?"FINALIZADO":"PRÓXIMO"}</span><span>${dateText(m.utcDate)}</span></div></div><div class="match-actions"><button class="small-btn" data-fav="${m.id}">${fav?"★":"☆"}</button><button class="small-btn" data-detail="${m.id}">Analizar →</button></div></article>`;}
function render(){const list=visible();$("#matches").innerHTML=list.length?list.map(matchCard).join(""):'<div class="empty">No hay partidos para mostrar. Conecta la API o cambia los filtros.</div>';$("#favorite-list").innerHTML=matches.filter(m=>favorites.includes(m.id)).map(matchCard).join("")||'<div class="empty">Todavía no has guardado partidos. Pulsa ☆ en cualquier encuentro.</div>'; }
function switchView(v){view=v;document.querySelectorAll(".nav").forEach(n=>n.classList.toggle("active",n.dataset.view===v));$("#matches").classList.toggle("hidden",v!=="scores");$(".tabs").classList.toggle("hidden",v!=="scores");$(".toolbar").classList.toggle("hidden",v!=="scores");$("#standings-view").classList.toggle("hidden",v!=="standings");$("#favorites-view").classList.toggle("hidden",v!=="favorites");}
async function showDetail(id){const m=matches.find(x=>x.id===Number(id));if(!m)return;const h=m.homeTeam?.name,a=m.awayTeam?.name;$("#modalContent").innerHTML=`<p class="eyebrow">${esc(m.competition?.name||"PARTIDO")}</p><h2>${esc(h)} <span class="muted">vs</span> ${esc(a)}</h2><p class="muted">${dateText(m.utcDate)} · ${esc(m.status)}</p><div class="stat-grid"><div class="stat"><b>${m.score?.fullTime?.home??"—"} : ${m.score?.fullTime?.away??"—"}</b><span>Marcador</span></div><div class="stat"><b>${esc(m.stage||"—")}</b><span>Fase</span></div><div class="stat"><b>${esc(m.matchday??"—")}</b><span>Jornada</span></div></div><h3>Análisis y estadísticas</h3><p class="muted">El proveedor gratuito seleccionado no ofrece necesariamente córners, tarjetas, posesión, tiros o xG para todos los partidos. No se mostrarán cifras inventadas. Esta ficha está preparada para añadir una fuente que proporcione esos datos.</p><div class="panel"><b>Predicción estadística</b><p class="muted">Aún no disponible: se necesitan datos históricos suficientes y homogéneos de ambos equipos. Las predicciones futuras se calcularán como estimaciones, no como certezas.</p></div><h3>Últimos cinco partidos y enfrentamientos directos</h3><p class="muted">Esta versión inicial incluye la estructura de análisis. Para rellenarla se debe habilitar el endpoint de historial en el proveedor elegido y respetar sus límites.</p>`;$("#modal").classList.remove("hidden");}
document.addEventListener("click",e=>{const f=e.target.closest("[data-fav]");if(f){const id=Number(f.dataset.fav);favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];localStorage.setItem("mf-favs",JSON.stringify(favorites));render();}const d=e.target.closest("[data-detail]");if(d)showDetail(d.dataset.detail);});
document.querySelectorAll(".nav").forEach(n=>n.addEventListener("click",()=>switchView(n.dataset.view)));
document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>{filter=t.dataset.filter;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("selected",x===t));render();}));
$("#search").addEventListener("input",render);$("#league").addEventListener("change",render);$("#refresh").addEventListener("click",loadMatches);$("#closeModal").addEventListener("click",()=>$("#modal").classList.add("hidden"));$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").classList.add("hidden")});
$("#standingsLeague").addEventListener("change",async e=>{const c=e.target.value;$("#standings").textContent="Consultando clasificación…";try{const d=await api(`/competitions/${c}/standings`);const rows=d.standings?.[0]?.table||[];$("#standings").innerHTML=rows.length?`<table class="table"><thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>Pts</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${x.position}</td><td>${esc(x.team.name)}</td><td>${x.playedGames}</td><td>${x.won}</td><td>${x.draw}</td><td>${x.lost}</td><td><b>${x.points}</b></td></tr>`).join("")}</tbody></table>`:"No hay clasificación disponible para esta competición/plan.";}catch(err){$("#standings").textContent=err.message;}});
loadMatches();setInterval(()=>{if(PROXY_URL||API_TOKEN)loadMatches()},60000);
