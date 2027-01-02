'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const now = label => Date.parse(label + ':00+09:00');
const window = {};
const document = {createElement:() => ({setAttribute(){}})};
vm.runInNewContext(readFileSync(join(__dirname,'..','web','road-guide.js'),'utf8'),{window,document});
const guide = window.TNRoadGuide;
const at = label => guide.card(now(label));

test('New Year plan expires by the JST calendar, not the taxi shift or device timezone', () => {
  assert.equal(at('2026-12-30T23:59'),null);
  assert.equal(at('2026-12-31T00:00').urgent,false);
  assert.equal(at('2026-12-31T22:59').urgent,false);
  assert.equal(at('2026-12-31T23:00').area,'wide');
  assert.equal(at('2026-12-31T23:00').urgent,true);
  assert.equal(at('2027-01-01T18:59').urgent,true);
  assert.equal(at('2027-01-01T19:00').urgent,false);
  assert.match(at('2027-01-01T19:00').meta,/1\/2 10時/);
  assert.equal(at('2027-01-04T00:00'),null);
  assert.equal(at('2028-01-02T11:30'),null);
  assert.equal(guide.card(NaN),null);
});

test('Separate daily windows on January 2 and 3, with no assurance that the road has reopened', () => {
  for(const d of ['2027-01-02','2027-01-03']){
    assert.equal(at(d+'T09:59').urgent,false);
    for(const h of ['10:00','18:59']){
      const c = at(d+'T'+h);
      assert.equal(c.kind,'road');
      assert.equal(c.urgent,true);
      assert.equal(c.area,'shrine');
      assert.match(c.meta,/10時〜19時頃/);
      assert.match(c.detail,/居住者用・事業所用/);
      assert.match(c.speech,/10時から19時ごろまで/);
      assert.doesNotMatch(c.speech,/〜|\d:\d|https:|undefined|NaN/);
    }
    assert.equal(at(d+'T19:00').urgent,false);
  }
  const parking = at('2027-01-03T19:00');
  assert.equal(parking.area,'parking');
  assert.match(parking.note,/解除は未確認/);
  assert.match(parking.meta,/駐車場閉鎖/);
  assert.equal(at('2027-01-03T23:59').area,'parking');
});

test('The map expands via the existing detail button, updates in place and leaves with its card', () => {
  let preview, opened=0;
  const root={querySelector(selector){
    if (selector==='.air-panel') return {after(x){preview=x;x.remove=()=>{preview=null}}};
    if (selector==='.air-more') return {click(){opened++}};
    if (selector==='.rg-preview') return preview;
    throw Error(selector);
  }};
  guide.mount(root,at('2027-01-02T14:00'));
  const first = preview;
  assert.match(preview.innerHTML,/rg-caption.*住吉大社.*1\/2 10時〜19時頃 規制予定/);
  assert.match(preview.innerHTML,/住吉東駅/);
  assert.match(preview.innerHTML,/住吉大社駅/);
  assert.match(preview.innerHTML,/規制範囲の目安/);
  assert.doesNotMatch(preview.innerHTML,/<img|<iframe/);
  preview.onclick();
  assert.equal(opened,1);
  guide.mount(root,at('2027-01-02T19:00'));
  assert.equal(preview,first);
  assert.match(preview.innerHTML,/1\/3 10時〜19時頃 規制予定/);
  guide.mount(root,at('2027-01-03T23:00'));
  assert.equal(preview,first);
  assert.match(preview.innerHTML,/1\/3まで駐車場閉鎖/);
  assert.doesNotMatch(preview.innerHTML,/規制範囲|#ff9856/);
  guide.mount(root,{kind:'road',title:'別の規制'});
  assert.equal(preview,null);
});

test('Navigator prioritizes the map once, then offers other closures and retires the plan', () => {
  const feed = {
    active:() => [
      {title:'住吉大社 駐車場閉鎖',start:'12/31',end:'01/03',detail:'駐車場の閉鎖。'},
      {title:'別の規制',start:'2026/12/01',end:'2027/03/31',detail:'橋の通行止め。'}
    ],
    upcoming:() => [],asOf:'2026/12/31'
  };
  const app = {TNRoadGuide:guide,TNRoad51:feed};
  vm.runInNewContext(readFileSync(join(__dirname,'..','web','air-desk.js'),'utf8'),{window:app});
  const next = app.TNAirDesk.director(), t = now('2027-01-02T17:10');
  assert.equal(next(t).guide,'sumiyoshi');
  assert.equal(next(t+1),null);
  assert.equal(next(t+2,true).title,'別の規制');
  assert.equal(next(t+3,true).guide,'sumiyoshi');
  feed.active=()=>[];
  assert.equal(next(now('2027-01-04T00:00'),false,true).kind,'status');
});
