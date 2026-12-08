const $=s=>document.querySelector(s);
const paths={play:'M8 5v14l11-7Z',pause:'M8 5v14 M16 5v14',home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',refresh:'M20 7v5h-5 M4 17v-5h5 M5 8a8 8 0 0 1 13-3l2 3 M4 16l2 3a8 8 0 0 0 13-3',expand:'M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1Z',pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0 M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',news:'M4 4h13v16H4Z M17 8h4v10a2 2 0 0 1-2 2H4 M7 8h7 M7 12h7 M7 16h4',calendar:'M3 5h18v16H3Z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M13 14h2 M7 18h2',bag:'M5 7h14l2 14H3Z M8 8V6a4 4 0 0 1 8 0v2',close:'m6 6 12 12 M6 18 18 6',link:'m9 15 6-6 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',wind:'M3 8h12a3 3 0 1 0-3-3 M3 12h15a3 3 0 1 1-3 3 M3 16h5',drop:'M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.home}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeLink=url=>{try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?escape(u.href):'#';}catch{return '#';}};
let config={city:'Andorra la Vella',timezone:'Europe/Andorra',refreshMs:900000};
let reconnecting=false;
const displayedData={};
let activeDetail=null;
let demo=false,busy=false,nextRefresh=Date.now()+900000,wake=null,states={},realData={},generation=0;
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
function fmt(value,opts){return new Intl.DateTimeFormat('es-ES',{timeZone:config.timezone,...opts}).format(new Date(value));}
const hour=d=>fmt(d,{hour:'2-digit',minute:'2-digit'});
function weatherCode(code,isDay=1){if(code===0)return [isDay?'Despejado':'Noche despejada',isDay?'☀':'☾'];if(code<=2)return ['Parcialmente nublado','⛅'];if(code===3)return ['Cielo cubierto','☁'];if(code<=48)return ['Niebla','≋'];if(code>=95)return ['Tormenta','ϟ'];if((code>=71&&code<=77)||code===85||code===86)return ['Nieve','❄'];return ['Lluvia','☂'];}
function updateClock(){const now=new Date();$('#clock').textContent=hour(now);$('#date').textContent=fmt(now,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,x=>x.toUpperCase());}
function empty(iconName,title,copy){return `<div class="empty">${iconName?`<span class="empty-icon">${icon(iconName)}</span>`:''}<strong>${escape(title)}</strong><p>${escape(copy)}</p></div>`;}
function setState(name,result){displayedData[name]=result;if(activeDetail===name)renderDetail(name);states[name]=result.status;const labels={unconfigured:'Pendiente de conectar',error:'Sin conexión',stale:'Datos anteriores',login_required:'Iniciar sesión'};$('#'+name+'-state').textContent=demo?'Datos de ejemplo':result.status==='ok'?`Actualizado ${hour(result.updatedAt)}`:labels[result.status]||'';updateConnection();}
function updateConnection(){const sourceLabels={weather:'El tiempo',news:'Noticias',calendar:'Google Calendar',shopping:'Alexa (lista de compras)'};const statuses=Object.values(states);const failed=statuses.some(x=>x==='error'||x==='stale');const login=statuses.includes('login_required');const unavailable=Object.entries(states).filter(([,status])=>status==='error'||status==='stale').map(([name])=>sourceLabels[name]||name);const unavailableMessage=unavailable.length===1?`Fuente no disponible: ${unavailable[0]}`:`Fuentes no disponibles: ${unavailable.join(', ')}`;const message=demo?'Vista de ejemplo · datos ficticios':!navigator.onLine?'Sin internet · se conserva la última información':login?'Alexa necesita reconectarse · pulsa Reconectar Alexa':failed?unavailableMessage:statuses.includes('unconfigured')?'Panel activo · hay conexiones pendientes':'';$('#connection-dot').classList.toggle('warning',failed||login||!navigator.onLine);$('#connection-text').textContent=message;$('.top-connection').hidden=!message;}
function renderWeather(r){setState('weather',r);$('#city').textContent=config.city;if(!r.data){$('#weather-content').innerHTML=empty('pin','El tiempo, en un momento','No podemos consultar la previsión ahora. Volveremos a intentarlo automáticamente.');return;}const d=r.data,c=d.current,[label,symbol]=weatherCode(c.weather_code,c.is_day);let hours=[];for(let i=0;i<d.hourly.time.length&&hours.length<3;i++)if(d.hourly.time[i]*1000>Date.now())hours.push(`<div class="hour"><time>${hour(d.hourly.time[i]*1000)}</time><span class="hour-symbol">${weatherCode(d.hourly.weather_code[i])[1]}</span><span>${Math.round(d.hourly.temperature_2m[i])}°</span></div>`);
$('#weather-content').innerHTML=`<div class="weather-main"><div><div class="temperature">${Math.round(c.temperature_2m)}°</div><div class="weather-description">${label}</div><div class="weather-range">↑ ${Math.round(d.daily.temperature_2m_max[0])}° <span>/</span> ↓ ${Math.round(d.daily.temperature_2m_min[0])}° <span>·</span> Sensación ${Math.round(c.apparent_temperature)}°</div></div><div class="weather-art" aria-hidden="true"><span class="weather-symbol ${c.weather_code>2?'cloudy':''}">${symbol}</span></div></div><div class="weather-details"><span>${icon('wind')}${Math.round(c.wind_speed_10m)} km/h</span><span>${icon('drop')}${c.relative_humidity_2m}% humedad</span><span>${d.daily.precipitation_probability_max[0]??'—'}% lluvia</span></div><div class="hourly">${hours.join('')}</div>`;}
function newsPriority(item){const source=String(item.source||'').toLowerCase();return source.includes('bbc')&&source.includes('mundo')?2:source.includes('euronews')?1:0;}
function renderNews(r){setState('news',r);if(!r.data){$('#news-content').innerHTML=empty('news','Un momento de pausa','No se han podido obtener los titulares. Se reintentará en la próxima actualización.');return;}const selected=[...r.data].map((item,index)=>({item,index})).sort((a,b)=>newsPriority(b.item)-newsPriority(a.item)||a.index-b.index).slice(0,4).map(({item})=>item);$('#news-content').innerHTML=r.data.length?selected.map((x,i)=>`<a class="news-item" href="${safeLink(x.url)}" target="_blank" rel="noopener noreferrer"><span class="news-index">0${i+1}</span><div class="news-copy"><h3>${escape(x.title)}</h3><p>${escape(x.source)}${x.publishedAt?' · '+hour(x.publishedAt):''}</p></div><span class="news-arrow" aria-hidden="true">↗</span></a>`).join(''):empty('news','Sin titulares','La fuente no contiene noticias en este momento.');}
function renderCalendar(r){setState('calendar',r);const now=new Date();let content;if(!r.data)content=empty(null,r.status==='unconfigured'?'Tu agenda tiene su sitio':'No podemos leer tu agenda',r.status==='unconfigured'?'Conecta Google Calendar para ver aquí tus próximos planes.':'Volveremos a intentarlo automáticamente.');else {const events=r.data.filter(x=>new Date(x.end)>now);content=events.length?`<div class="events">${events.map(x=>{const eventDate=fmt(x.start,{day:'numeric'}),eventMonth=fmt(x.start,{month:'short'}).replace('.','').toUpperCase();return `<article class="event"><div class="event-date" aria-hidden="true"><span class="event-day">${eventDate}</span><span class="event-month">${eventMonth}</span></div><div class="event-info"><p class="event-time">${escape(fmt(x.start,{weekday:'long',day:'numeric',month:'long'}))} · ${x.allDay?'Todo el día':hour(x.start)+' – '+hour(x.end)}</p><h3>${escape(x.title)}</h3>${x.location?`<p class="event-location">${escape(x.location)}</p>`:''}</div></article>`;}).join('')}</div>`:empty(null,'Tiempo para ti','No tienes eventos en los próximos siete días.');}$('#calendar-content').innerHTML=content;}
function renderShopping(r){setState('shopping',r);if(!r.data){$('#shopping-count').textContent='LISTA DE COMPRA';const login=r.status==='login_required';$('#shopping-content').innerHTML=empty('bag',login?'Alexa necesita iniciar sesión.':'No podemos consultar tu lista',login?'Pulsa Reconectar Alexa para recuperar el acceso.':'Volveremos a intentarlo en la próxima actualización.');return;}const items=[...r.data.items].sort((a,b)=>Number(a.completed)-Number(b.completed));const count=items.filter(x=>!x.completed).length;$('#shopping-count').textContent=`${count} ${count===1?'PENDIENTE':'PENDIENTES'}`;$('#shopping-content').innerHTML=items.length?`<div class="shopping-grid">${items.map(x=>`<div class="shopping-item ${x.completed?'done':''}"><span class="check-circle" aria-label="${x.completed?'Comprado':'Pendiente'}">${x.completed?'✓':''}</span>${escape(x.name)}</div>`).join('')}</div><p class="list-caption">Consulta de tu lista · los cambios se hacen en Alexa</p>`:empty('bag','Todo listo para casa','Tu lista está vacía. Los próximos artículos aparecerán aquí.');if(r.status!=='login_required'&&Date.now()-Date.parse(r.data.updatedAt)>1800000&&!demo){$('#shopping-state').textContent=`Lista sin actualizar desde ${hour(r.data.updatedAt)}`;states.shopping='stale';updateConnection();}}
const renderers={weather:renderWeather,news:renderNews,calendar:renderCalendar,shopping:renderShopping};
async function api(path,timeout=18000){const r=await fetch(path,{signal:AbortSignal.timeout(timeout),cache:'no-store'});if(!r.ok)throw new Error();return r.json();}
async function reconnectAlexa(){
  if(reconnecting||demo)return;
  if(busy){$('#alexa-reconnect-status').textContent='Espera a que termine la actualización actual.';return;}
  reconnecting=true;const button=$('#alexa-reconnect'),message=$('#alexa-reconnect-status');button.disabled=true;message.textContent='Reconectando con Alexa…';
  try{
    const login=await fetch('/api/alexa-login',{method:'POST',headers:{Accept:'application/json'}});if(!login.ok)throw new Error();
    const start=await fetch('/api/alexa-reconnect/start',{method:'POST',headers:{Accept:'application/json'}});if(!start.ok)throw new Error();
    let status='queued';
    for(let i=0;i<45;i++){
      await new Promise(resolve=>setTimeout(resolve,4000));
      const result=await api('/api/alexa-reconnect/status');status=result.status;
      if(i===14&&['queued','running'].includes(status))message.textContent='Si Amazon solicita acceso, conéctate por VNC para iniciar sesión.';
      if(!['queued','running'].includes(status))break;
    }
    if(status==='login_required'){message.textContent='Amazon necesita iniciar sesión. Conéctate por VNC y vuelve a intentarlo.';return;}
    if(status!=='ok'){message.textContent='No se completó la reconexión. Si Amazon pide acceso, conéctate por VNC y vuelve a intentarlo.';return;}
    message.textContent='Actualizando la lista…';
    const result=await api('/api/shopping?refresh=reconnect',105000);realData.shopping=result;if(!demo)renderShopping(result);
    message.textContent=result.status==='ok'?'Lista actualizada.':'No se pudo actualizar la lista.';
  }catch{message.textContent='No se pudo reconectar. Inténtalo de nuevo.';}
  finally{reconnecting=false;button.disabled=false;}
}
$('#alexa-reconnect').onclick=reconnectAlexa;
async function refresh(force=false){if(busy||demo)return;busy=true;const id=generation;$('#refresh').disabled=true;await Promise.all(Object.entries(renderers).map(async([name,render])=>{if(name==='shopping'&&reconnecting)return;let result;try{const query=name==='shopping'||force?'?refresh=1':'';result=await api(`/api/${name}${query}`,name==='shopping'?105000:18000);}catch{result={status:realData[name]?.data?'stale':'error',data:realData[name]?.data||null,updatedAt:realData[name]?.updatedAt||null};}realData[name]=result;if(!demo&&id===generation)render(result);}));busy=false;$('#refresh').disabled=false;nextRefresh=Date.now()+config.refreshMs;updateClock();}
function example(){const now=Date.now();const at=h=>new Date(now+h*3600000).toISOString();const result=data=>({status:'ok',updatedAt:new Date().toISOString(),data});renderWeather(result({current:{temperature_2m:17,apparent_temperature:16,weather_code:0,is_day:1,wind_speed_10m:3,relative_humidity_2m:48},daily:{temperature_2m_max:[20],temperature_2m_min:[9],precipitation_probability_max:[5]},hourly:{time:[1,2,3,4].map(h=>(now+h*3600000)/1000),temperature_2m:[18,19,20,18],weather_code:[0,0,2,2]}}));renderNews(result([{title:'El mundo, de un vistazo: los titulares que te acompañan cada mañana',source:'Titular de ejemplo',url:'https://elpais.com/'},{title:'Un espacio para seguir la actualidad de España y del mundo',source:'Titular de ejemplo',url:'https://elpais.com/'},{title:'Las noticias se renuevan automáticamente, mientras tú sigues con tu día',source:'Titular de ejemplo',url:'https://elpais.com/'}]));renderCalendar(result([{title:'Lavar el coche',start:at(2),end:at(3),allDay:false,location:'Un rato para poner todo a punto'},{title:'Cena en casa',start:at(5),end:at(6),allDay:false,location:''}]));renderShopping(result({updatedAt:new Date().toISOString(),items:[{name:'Leche',completed:false},{name:'Aguacates',completed:false},{name:'Café',completed:false},{name:'Pan',completed:false},{name:'Huevos',completed:false},{name:'Aceite de oliva',completed:true}]}));}
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;setTimeout(()=>$('#toast').hidden=true,4500);}
const carouselCards=['.weather-card','.calendar-card','.shopping-card','.news-card'];
let carouselActive=false,carouselIndex=0,carouselTimer=null;
function showCarouselCard(){
  const cards=carouselCards.map(selector=>$(selector));
  cards.forEach((card,index)=>{card.hidden=carouselActive&&Math.floor(index/2)!==carouselIndex;});
  if(carouselActive){
    const duration=carouselIndex===1?20000:12000;
    carouselTimer=setTimeout(()=>{carouselIndex=(carouselIndex+1)%2;showCarouselCard();},duration);
  }
}
function toggleCarousel(){
  carouselActive=!carouselActive;
  clearTimeout(carouselTimer);carouselTimer=null;carouselIndex=0;
  $('.grid').classList.toggle('carousel-active',carouselActive);
  $('.shell').classList.toggle('carousel-mode',carouselActive);
  const button=$('#carousel');
  const label=carouselActive?'Detener carrusel':'Iniciar carrusel';
  button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(carouselActive));button.title=label;
  button.innerHTML=icon(carouselActive?'pause':'play');
  showCarouselCard();
}
$('#carousel').onclick=toggleCarousel;
// El botón ofrece acceso por teclado; el resto de la tarjeta también responde al toque.
const detailLabels={weather:['El tiempo','Previsión'],calendar:['Tu agenda','Próximos 7 días'],shopping:['Lista de la compra','Alexa'],news:['Noticias','Actualidad']};
for(const [name,labels] of Object.entries(detailLabels)){
  const card=$('.'+name+'-card');
  const button=document.createElement('button');button.type='button';button.className='detail-open';button.textContent='Ver detalle';button.setAttribute('aria-label','Ver detalle: '+labels[0]);button.setAttribute('aria-haspopup','dialog');
  card.querySelector('.card-head').append(button);
  card.addEventListener('click',event=>{if(event.target.closest('a,button,input,select,textarea'))return;openDetail(name);});
  button.addEventListener('click',()=>openDetail(name));
}
function detailEmpty(name,r){
  const messages={weather:'No hay datos del tiempo disponibles.',calendar:r?.status==='unconfigured'?'Conecta Google Calendar para ver tu agenda.':'No hay datos de la agenda disponibles.',shopping:r?.status==='login_required'?'Alexa necesita iniciar sesión. Usa «Reconectar Alexa» en la tarjeta principal.':'No hay datos de la lista disponibles.',news:'No hay noticias disponibles.'};
  return `<div class="detail-empty">${escape(messages[name])}</div>`;
}
function renderDetail(name){
  const r=displayedData[name],d=r?.data,labels=detailLabels[name];
  $('#detail-title').textContent=labels[0];$('#detail-eyebrow').textContent=labels[1];
  const stateLabels={unconfigured:'Pendiente de conectar',error:'Sin conexión',stale:'Mostrando datos anteriores',login_required:'Alexa necesita iniciar sesión'};
  $('#detail-state').textContent=demo?'Datos de ejemplo':r?.status==='ok'?(r.updatedAt?'Actualizado '+hour(r.updatedAt):'Actualizado'):stateLabels[r?.status]||'Consultando…';
  let html='';
  if(!d)html=detailEmpty(name,r);
  else if(name==='weather'){
    const c=d.current,[description,symbol]=weatherCode(c.weather_code,c.is_day);
    const items=[];for(let i=0;i<d.hourly.time.length&&items.length<24;i++){const time=d.hourly.time[i]*1000;if(time>Date.now())items.push(`<div class="forecast-hour"><span>${escape(fmt(time,{weekday:'short',hour:'2-digit',minute:'2-digit'}))}</span><b>${weatherCode(d.hourly.weather_code[i])[1]}</b><strong>${Math.round(d.hourly.temperature_2m[i])}°</strong></div>`);}
    html=`<div class="detail-weather"><div><span class="detail-temperature">${Math.round(c.temperature_2m)}°</span><p>${escape(description)} · Sensación ${Math.round(c.apparent_temperature)}°</p></div><span class="detail-weather-symbol" aria-hidden="true">${symbol}</span></div><div class="detail-metrics"><div><span>Máxima / mínima</span><strong>${Math.round(d.daily.temperature_2m_max[0])}° / ${Math.round(d.daily.temperature_2m_min[0])}°</strong></div><div><span>Viento</span><strong>${Math.round(c.wind_speed_10m)} km/h</strong></div><div><span>Humedad</span><strong>${escape(c.relative_humidity_2m)} %</strong></div><div><span>Probabilidad de lluvia hoy</span><strong>${escape(d.daily.precipitation_probability_max[0]??'—')} %</strong></div></div><h3 class="detail-section-title">Próximas horas</h3><div class="forecast-grid">${items.join('')||'<p>Sin previsión por horas disponible.</p>'}</div><p class="detail-caption">Datos de ${escape(config.city)} · Open-Meteo</p>`;
  }else if(name==='calendar'){
    const events=d.filter(x=>new Date(x.end)>new Date());
    html=events.length?`<div class="detail-list">${events.map(x=>`<article class="detail-row"><div class="detail-date"><strong>${escape(fmt(x.start,{day:'numeric'}))}</strong><span>${escape(fmt(x.start,{month:'short'}))}</span></div><div><p class="detail-meta">${escape(fmt(x.start,{weekday:'long',day:'numeric',month:'long'}))} · ${x.allDay?'Todo el día':escape(hour(x.start)+' – '+hour(x.end))}</p><h3>${escape(x.title)}</h3>${x.location?`<p class="detail-meta">${escape(x.location)}</p>`:''}</div></article>`).join('')}</div>`:'<div class="detail-empty">No tienes eventos en los próximos siete días.</div>';
    html+='<p class="detail-caption">Google Calendar · Consulta de los próximos 7 días</p>';
  }else if(name==='shopping'){
    const items=[...d.items].sort((a,b)=>Number(a.completed)-Number(b.completed)),pending=items.filter(x=>!x.completed).length;
    html=`<p class="detail-summary">${pending} ${pending===1?'artículo pendiente':'artículos pendientes'} · ${items.length-pending} ${items.length-pending===1?'completado':'completados'}</p>${items.length?`<div class="detail-shopping">${items.map(x=>`<div class="shopping-item ${x.completed?'done':''}"><span class="check-circle" aria-label="${x.completed?'Comprado':'Pendiente'}">${x.completed?'✓':''}</span>${escape(x.name)}</div>`).join('')}</div>`:'<div class="detail-empty">Tu lista está vacía.</div>'}<p class="detail-caption">Lista de Alexa de solo lectura · Los cambios se hacen en Alexa${d.updatedAt?' · Lectura: '+escape(fmt(d.updatedAt,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})):''}</p>`;
  }else if(name==='news'){
    html=d.length?`<div class="detail-list">${d.map(x=>`<a class="detail-news" href="${safeLink(x.url)}" target="_blank" rel="noopener noreferrer"><div><p class="detail-meta">${escape(x.source)}${x.publishedAt?' · '+escape(fmt(x.publishedAt,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})):''}</p><h3>${escape(x.title)}</h3></div><span aria-hidden="true">↗</span></a>`).join('')}</div><p class="detail-caption">Toca un titular para leer la noticia en su fuente.</p>`:'<div class="detail-empty">No hay titulares disponibles.</div>';
  }
  $('#detail-content').innerHTML=html;
}
function openDetail(name){
  if($('#detail-dialog').open)return;
  activeDetail=name;clearTimeout(carouselTimer);carouselTimer=null;renderDetail(name);$('#detail-dialog').showModal();
}
$('#close-detail').onclick=()=>$('#detail-dialog').close();
$('#detail-dialog').addEventListener('click',event=>{if(event.target===$('#detail-dialog'))$('#detail-dialog').close();});
$('#detail-dialog').addEventListener('close',()=>{activeDetail=null;if(carouselActive)showCarouselCard();});
$('#refresh').onclick=()=>demo?example():refresh(true);
$('#settings').onclick=()=>$('#settings-dialog').showModal();$('#close-settings').onclick=()=>$('#settings-dialog').close();
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('.shell').requestFullscreen)await $('.shell').requestFullscreen();else toast('Este navegador no permite pantalla completa. Usa «Añadir a pantalla de inicio».');}catch{toast('No se pudo activar la pantalla completa.');}};
$('#light-mode').checked=storage.get('casa-light')==='1';document.body.classList.toggle('light',$('#light-mode').checked);$('#light-mode').onchange=e=>{document.body.classList.toggle('light',e.target.checked);storage.set('casa-light',e.target.checked?'1':'0');};
async function keepAwake(){if(!$('#awake').checked)return;try{if(!navigator.wakeLock)throw new Error();wake=await navigator.wakeLock.request('screen');$('#awake-status').textContent='La pantalla permanecerá encendida mientras el panel esté visible.';wake.addEventListener('release',()=>{wake=null;$('#awake-status').textContent='El navegador ha liberado la pantalla. Se reactivará al volver al panel.';});}catch{$('#awake-status').textContent='El navegador no permite mantener la pantalla encendida. Revisa el tiempo de espera de la tablet.';}}
$('#awake').checked=storage.get('casa-awake')==='1';$('#awake').onchange=async e=>{storage.set('casa-awake',e.target.checked?'1':'0');if(e.target.checked)await keepAwake();else{await wake?.release();$('#awake-status').textContent='';}};
$('#demo-mode').onchange=()=>{demo=$('#demo-mode').checked;generation++;$('#demo-label').hidden=!demo;if(demo)example();else{states={};for(const [name,render]of Object.entries(renderers))if(realData[name])render(realData[name]);if(!busy)refresh();else setTimeout(()=>refresh(),18500);}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){keepAwake();if(Date.now()>=nextRefresh)refresh();updateClock();}});window.addEventListener('online',()=>refresh(true));window.addEventListener('offline',updateConnection);
async function start(){try{config=await api('/api/config');}catch{}$('#city').textContent=config.city;updateClock();refresh();keepAwake();setInterval(updateClock,1000);setInterval(()=>{if(Date.now()>=nextRefresh&&!document.hidden){if(demo)nextRefresh=Date.now()+config.refreshMs;else refresh();}},5000);}
start();
