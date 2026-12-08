import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function detailEmpty('),source.indexOf('function openDetail('));
function setup(name,data,status='ok'){
  const elements=Object.fromEntries(['#detail-title','#detail-eyebrow','#detail-state','#detail-content'].map(id=>[id,{textContent:'',innerHTML:''}]));
  const context={$:id=>elements[id],displayedData:{[name]:{status,data,updatedAt:'2026-12-08T10:00:00Z'}},detailLabels:{weather:['Tiempo','Previsión'],calendar:['Agenda','Próximos'],shopping:['Compra','Alexa'],news:['Noticias','Actualidad']},demo:false,config:{city:'Andorra'},hour:()=> '11:00',fmt:()=> '8 dic',weatherCode:()=>['Despejado','☀'],escape:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),safeLink:u=>/^https?:/.test(u)?u:'#'};
  vm.createContext(context);vm.runInContext(code,context);vm.runInContext(`renderDetail('${name}')`,context);return elements;
}
test('dialog de detalle queda dentro de shell para funcionar en pantalla completa',()=>{assert.ok(html.indexOf('id="detail-dialog"')<html.indexOf('id="settings-dialog"'));assert.match(html,/aria-labelledby="detail-title"/)});
test('detalle muestra hasta 24 horas de previsión',()=>{const now=Date.now()/1000;const e=setup('weather',{current:{weather_code:0,is_day:1,temperature_2m:5,apparent_temperature:3,wind_speed_10m:4,relative_humidity_2m:50},daily:{temperature_2m_max:[9],temperature_2m_min:[0],precipitation_probability_max:[10]},hourly:{time:Array.from({length:30},(_,i)=>now+(i+1)*3600),temperature_2m:Array(30).fill(4),weather_code:Array(30).fill(0)}});assert.equal((e['#detail-content'].innerHTML.match(/class="forecast-hour"/g)||[]).length,24)});
test('noticias muestra titulares adicionales, escapa contenido y bloquea enlaces inseguros',()=>{const e=setup('news',[{title:'<script>',source:'BBC',url:'javascript:alert(1)'},{title:'Segunda',source:'Otro',url:'https://example.com'}]);const s=e['#detail-content'].innerHTML;assert.ok(s.includes('&lt;script&gt;'));assert.ok(s.includes('href="#"'));assert.ok(s.includes('Segunda'))});
test('compras muestra pendientes y completados e indica lectura',()=>{const e=setup('shopping',{updatedAt:'2026-12-08T10:00:00Z',items:[{name:'Pan',completed:false},{name:'Leche',completed:true}]});const s=e['#detail-content'].innerHTML;assert.ok(s.includes('1 artículo pendiente'));assert.ok(s.includes('1 completado'));assert.ok(s.includes('solo lectura'))});
test('agenda sin conexión indica configuración pendiente',()=>{const e=setup('calendar',null,'unconfigured');assert.match(e['#detail-content'].innerHTML,/Conecta Google Calendar/)});
