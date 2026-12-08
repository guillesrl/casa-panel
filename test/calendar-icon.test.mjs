import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
const empty=source.slice(source.indexOf('function empty('),source.indexOf('function setState('));
const calendar=source.slice(source.indexOf('function renderCalendar('),source.indexOf('function renderShopping('));
function render(result){
  const content={innerHTML:''};
  const context={$:()=>content,icon:name=>`<svg>${name}</svg>`,escape:s=>String(s),setState:()=>{},fmt:()=> '8 dic',hour:()=> '12:00'};
  vm.createContext(context);vm.runInContext(empty+calendar,context);context.result=result;vm.runInContext('renderCalendar(result)',context);return content.innerHTML;
}
for(const [label,result] of [['sin configurar',{status:'unconfigured',data:null}],['sin conexión',{status:'error',data:null}],['sin eventos',{status:'ok',data:[]}]]){
  test(`agenda ${label} no repite el icono de la cabecera`,()=>{
    const html=render(result);assert.match(html,/class="empty"/);assert.doesNotMatch(html,/<svg|empty-icon/);assert.match(html,/<strong>/);
  });
}
