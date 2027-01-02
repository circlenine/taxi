'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const at = t => Date.parse(t + ':00+09:00');
const script = name => readFileSync(join(__dirname,'..','web',name+'.js'),'utf8');
function setup() {
  const createElement = tag => ({
    tag,children:[],setAttribute(k,v){this[k]=v},append(...xs){this.children.push(...xs)},
    addEventListener(k,fn){this['on'+k]=fn},
    querySelector(q){return this.children.find(n=>'.'+n.className===q)},
    toggleAttribute(k){return this[k]=!this[k]}
  });
  const document = {createElement};
  const row = (id,from,until,title,extra={}) => ({
    id,title,from:at(from),until:at(until),special:true,detail:'指定区間は通行禁止。時間は目安です。',
    start:from.slice(5).replace('-','/').replace('T',' '),end:until.slice(5).replace('-','/').replace('T',' '),
    url:'https://example.org/'+id,original:'https://example.org/'+id+'.pdf',image:'roads/'+id+'.jpg',
    publisher:'主催者',hint:'原図の緑の部分',...extra
  });
  const rows = [
    row('sumiyoshi-2027-newyear','2026-12-31T23:00','2027-01-01T19:00','住吉大社'),
    ...['02','03'].map(d=>row('sumiyoshi-2027-days','2027-01-'+d+'T10:00','2027-01-'+d+'T19:00','住吉大社')),
    row('other','2027-01-03T09:00','2027-01-03T17:00','別の神社',{image:undefined}),
    row('night','2027-01-03T22:00','2027-01-04T06:00','夜間規制'),
    row('bridge','2026-12-28T00:00','2030-01-01T00:00','長期工事',{special:false})
  ];
  const source = {
    active:n=>rows.filter(r=>r.from<=n&&r.until>n),
    upcoming:n=>rows.filter(r=>r.from>n && r.from-n<=48*3600000).sort((a,b)=>a.from-b.from),
    today:n=>rows.filter(r=>r.from<Math.floor((n+9*3600000)/86400000)*86400000+15*3600000&&n<r.until)
  };
  const window = {TNRoad51:source};
  class Clock extends Date {static now(){return at('2027-01-03T13:30')}}
  for (const name of ['road-guide','air-desk'])vm.runInNewContext(script(name),{window,document,Date:Clock});
  const guide = window.TNRoadGuide;
  return {guide, rows, cards:t=>guide.cards(at(t)), next:window.TNAirDesk.director()};
}

test('Only the printed JST window is marked active, including after midnight and before 16:00',()=>{
  const {cards,guide} = setup();
  assert.equal(cards('2026-12-31T22:59')[0].urgent,false);
  assert.equal(cards('2026-12-31T23:00')[0].urgent,true);
  assert.equal(cards('2027-01-01T18:59')[0].urgent,true);
  assert.equal(cards('2027-01-01T19:00')[0].label,'次の規制予定');
  assert.equal(cards('2027-01-02T09:59')[0].label,'本日の規制予定');
  const c=cards('2027-01-02T10:00')[0];
  assert.equal(c.urgent,true);
  assert.equal(c.meta,'01/02 10:00〜19:00');
  assert.match(c.speech,/1月2日10時から1月2日19時/);
  assert.doesNotMatch(c.speech,/https:|undefined|NaN|解除済/);
  assert.equal(cards('2027-01-02T19:00')[0].title,'別の神社');
  assert.equal(cards('2027-01-04T05:59')[0].meta,'01/03 22:00〜01/04 06:00');
  assert.equal(cards('2027-01-04T06:00').length,0);
  assert.equal(cards('2028-01-03T13:30').length,0);
  assert.equal(guide.cards(NaN).length,0);
});
test('Simultaneous plans can be read in full and are not repeated as generic road cards',()=>{
  const {cards,next}=setup(), t=at('2027-01-03T13:30');
  const list=cards('2027-01-03T13:30');
  assert.deepEqual(Array.from(list,x=>x.guide),['other','sumiyoshi-2027-days','night']);
  assert.equal(next(t).guide,'other');
  assert.equal(next(t+1000),null);
  assert.equal(next(t+25000,false,true),null);
  assert.equal(next(t+25001).guide,'sumiyoshi-2027-days');
  assert.equal(next(t+25002,true).guide,'night');
  assert.equal(next(t+25003,true).title,'長期工事');
  assert.equal(next(t+25004,true).guide,'other');
  assert.equal(next(at('2027-01-04T07:00'),false,true).title,'長期工事');
});
test('Board and detail keep the selected source intact. PDF-only plans never reuse another map',()=>{
  const {cards,guide}=setup(), list=cards('2027-01-03T13:30');
  let board,opened;
  const root={querySelector:q=>q==='.air-panel'?{after(b){board=b;b.remove=()=>{board=null}}}:board};
  const render=i=>guide.mount(root,list,list[i],c=>{opened=c});
  render(1);
  const [button]=board.children;
  assert.equal(board.children.length,1);
  assert.match(button.children[0].textContent,/3件/);
  assert.equal(button.children[1].src,list[1].image);
  button.onclick();assert.equal(opened,list[1]);
  render(0);
  assert.equal(board.children[0].children.length,1);
  const show=c=>{const blocks=[];guide.detail({append:b=>blocks.push(b)},c);return blocks};
  const [block,others,...more]=show(list[0]);
  assert.equal(block.children.at(-1).href,list[0].original);
  assert.equal(block.children.some(x=>x.className==='rg-view'),false);
  assert.match(others.textContent,/2件/);
  assert.equal(more.length,2);
  more.forEach((section,i)=>{
    assert.equal(section.children[0].textContent,list[i+1].title);
    assert.equal(section.querySelector('.rg-expanded'),undefined);
    section.open=true;section.ontoggle();section.ontoggle();
    assert.equal(section.children.length,3);
    const original=section.querySelector('.rg-expanded');
    assert.equal(original.children.at(-1).href,list[i+1].original);
    const view=original.children[1],zoom=original.children[0].children[1];
    assert.equal(view.children[0].src,list[i+1].image);
    zoom.onclick();assert.equal(view['data-zoom'],true);
    zoom.onclick();assert.equal(view['data-zoom'],false);
  });
  assert.equal(show(list[1])[0].children[1].children[0].src,list[1].image);
  guide.mount(root,[]);
  assert.equal(board,null);
  guide.mount(root,[],null,c=>{opened=c},true);
  const [error]=board.children;
  assert.equal(error.className,'rg-preview');
  assert.match(error['aria-label'],/取得できません/);
  error.onclick();
  assert.match(opened.detail,/詳しく/);
  assert.equal(opened.original,undefined);
  assert.match(opened.speech,/取得できません/);
});
