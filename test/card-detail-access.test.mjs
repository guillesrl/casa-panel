import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('const detailLabels='),source.indexOf('function detailEmpty('));
function setup(){
  const cards={},opened=[];
  const context={document:{createElement:()=>({attributes:{},listeners:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,f){this.listeners[k]=f}})},$:selector=>cards[selector]??=( {listeners:{},querySelector(){return {append:button=>{this.button=button}}},addEventListener(k,f){this.listeners[k]=f}}),openDetail:name=>opened.push(name)};
  vm.createContext(context);vm.runInContext(code,context);return {cards,opened};
}
test('las cuatro tarjetas conservan control accesible para teclado',()=>{const {cards}=setup();assert.equal(Object.keys(cards).length,4);for(const card of Object.values(cards)){assert.equal(card.button.type,'button');assert.equal(card.button.attributes['aria-haspopup'],'dialog');assert.match(card.button.attributes['aria-label'],/Ver detalle/);card.button.listeners.click();}});
test('tocar la tarjeta abre su detalle sin interferir con enlaces ni botones',()=>{const {cards,opened}=setup(),card=cards['.weather-card'];card.listeners.click({target:{closest:()=>null}});card.listeners.click({target:{closest:()=>({})}});assert.deepEqual(opened,['weather']);});
test('el control accesible también abre la vista correspondiente',()=>{const {cards,opened}=setup();cards['.news-card'].button.listeners.click();assert.deepEqual(opened,['news']);});
