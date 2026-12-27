'use strict';
// Exercise the shipping road, forecast and notice functions in a local DOM
// fixture. No location lookup, HTTP request, account or browser is required.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const read = name => readFileSync(join(__dirname, '../web', name), 'utf8');
const app = read('app.js');
function extract(start,end) {
  return app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
}
function fixture() {
  const now = Date.parse('2026-12-27T12:30:00+09:00');
  let focus, refreshes=0, recordsPage=true;
  const events = {}, roots = {};
  class Element {
    constructor(tag) {
      this.tag=tag;
      this.children=[];
      this.dataset={};
      this.textContent='';
      this.classes=new Set();
      this.classList={
        add:k=>this.classes.add(k),
        toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k),
        contains:k=>this.classes.has(k)
      };
      this.controls={};
      this.listeners={};
    }
    set innerHTML(s) {
      this.markup=s;
      if(this.id==='tnBrief51') {
        this.rows = [0,1].map(()=>{
          const line = new Element('span');
          line.append(new Element('b'),new Element('span'),new Element('time'));
          return line;
        });
      }
      for(const [sel,re] of [
        ['.bnbig',/class="bnbig">([^<]*)</],['.wxForecast',/class="wxForecast">([^<]*)</],['small',/<small>([^<]*)</]
      ])this.controls[sel]=s.match(re)?{textContent:s.match(re)[1]}:null;
    }
    get allText(){return [this.textContent,...this.children.map(x=>x.allText)].join(' ')}
    querySelector(sel) {
      if(sel in this.controls)return this.controls[sel];
      return sel.startsWith('.tnSignal')?null:(this.controls[sel]=new Element(sel));
    }
    querySelectorAll(sel){assert.equal(sel,'.briefLine');return this.rows}
    append(...items){this.children.push(...items)}
    insertBefore(child){roots[child.id]=child;this.append(child)}
    replaceChildren(){this.children=[]}
    setAttribute(k,v){this[k]=v}
    addEventListener(k,fn){this.listeners[k]=fn}
    focus(){focus=this}
    click(){this.listeners.click({target:this})}
    contains(el){return el===this||this.children.some(c=>c.contains(el))}
  }
  for(const key of ['taxiDock','hFold','tabs','wakeTop','sub','panesTop'])roots[key]=new Element(key);
  const listen = (k,fn)=>(events[k]??=[]).push(fn);
  const emit = (k,value)=>(events[k]||[]).forEach(fn=>fn(value));
  const ctx=vm.createContext({
    Date:class extends Date {static now(){return now}},URL,
    window:null,document:{body:new Element('body'),getElementById:key=>roots[key],
      createElement:tag=>new Element(tag),querySelector:()=>recordsPage?{}:null,addEventListener:listen},
    Event:class{constructor(type){this.type=type}},
    addEventListener:listen,dispatchEvent:e=>emit(e.type),setInterval:()=>0,setTimeout:()=>0,clearTimeout(){},
    MutationObserver:class{constructor(fn){listen('paint',fn)}observe(){}},
    warnNow:[{name:'強風注意報',rank:2,at:now-3600000},{name:'強風注意報',rank:2,at:now-7200000},
      {name:'大雪警報',rank:3,at:now-86400001},{name:'雷注意報',rank:2,at:now+1}],
    bnWxState:'ready',bnWx:{observedAt:now,source:'大阪市の推定気温',code:1,temp:0,rain3:12,rainHours:[{p:12,h:'13'}]},
    esc:s=>s,wcIcon:()=>({e:'☀'}),bnRainLine_:()=> '直近の予報では降水確率30%未満',
    refreshBannerWeather:()=>++refreshes
  });
  ctx.window=ctx;
  vm.runInContext(extract('function recentWeather(', 'async function fetchPublicData(')+
    extract('function bannerWeatherHTML()', 'function refreshBannerWeather()'),ctx);
  vm.runInContext(read('road51.js'),ctx);
  vm.runInContext(read('dock51.js'),ctx);
  const bar=roots.tnBrief51, sheet=roots.tnNotice51;
  return {bar,sheet,ctx,roots,emit,now,focus:()=>focus,
    showTab(records){recordsPage=records;emit('paint')},
    text:()=>bar.rows.filter(x=>!x.hidden).map(x=>x.allText).join(' '),
    weather:sheet.querySelector('.briefWeather'),warnings:sheet.querySelector('.briefWarnings'),
    roads:sheet.querySelector('.briefRoads'),toggle:bar.querySelector('button')};
}
test('JST warning times, expired entries, dated public schedules and upcoming work',()=>{
  const f=fixture();
  assert.match(f.text(),/強風注意報 12\/27 11:30/);
  assert.match(f.text(),/規制予定 端建蔵橋 通行止め/);
  assert.equal(f.warnings.allText.match(/強風注意報/g).length,1);
  assert.doesNotMatch(f.warnings.allText,/大雪警報|雷注意報/);
  assert.match(f.roads.allText,/12\/28 22:00 〜 12\/29 06:00/);
  assert.match(f.roads.allText,/48時間以内/);
  assert.match(f.roads.allText,/2030年9月下旬/);
  assert.match(f.roads.allText,/阪神高速 交通情報/);
  f.ctx.warnNow=[];f.emit('paint');
  assert.doesNotMatch(f.text(),/強風注意報|降水確率/);
  assert.match(f.text(),/2022\/09\/15 22:00 〜 2030\/03\/31/);
  f.ctx.TNRoad51={active:()=>[],upcoming:()=>[{title:'翌日の規制',start:'12/28',end:'12/29',url:'javascript:alert(1)'}]};
  f.emit('tn-road51');
  assert.match(f.text(),/近日予定 翌日の規制/);
  assert.doesNotMatch(f.roads.allText,/規制の詳細を見る/);
});
test('tab switches, zero degrees, original forecast clicks and failed-weather retry',()=>{
  const f=fixture();
  assert.match(f.weather.markup,/data-rain/);
  f.ctx.warnNow=[];f.showTab(false);
  assert.match(f.text(),/0℃ 降水確率 30%未満/);
  f.ctx.bnWxState='error';f.ctx.bnWx=null;
  assert.equal(f.ctx.refreshBannerWeather(),1);
  assert.match(f.weather.markup,/data-wx-retry/);
  assert.match(f.text(),/気温を取得できません/);
  f.showTab(true);
  assert.doesNotMatch(f.text(),/気温を取得できません/);
  assert.equal(f.ctx.refreshBannerWeather(),2);
});
test('the signal, fold button and close controls stay operable without a floating overlay',()=>{
  const f=fixture();
  assert(f.sheet.hidden);
  assert(f.bar.contains(f.roots.hFold));
  assert(f.sheet.querySelector('.briefBody').contains(f.roots.wakeTop));
  f.roots.wakeTop.dataset.state='stale';f.emit('paint');
  assert(f.toggle.classes.has('hasSignal'));
  f.toggle.click();assert.equal(f.toggle['aria-expanded'],'true');
  assert.equal(f.focus(),f.sheet.querySelector('button'));
  f.emit('keydown',{key:'Escape',preventDefault(){}});
  assert(f.sheet.hidden);assert.equal(f.focus(),f.toggle);
  f.toggle.click();f.sheet.querySelector('button').click();assert(f.sheet.hidden);
  f.toggle.click();f.emit('pointerdown',{target:f.roots.tabs});assert(f.sheet.hidden);
});
