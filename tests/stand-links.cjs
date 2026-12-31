'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const read = name => fs.readFileSync(__dirname + '/../web/' + name,'utf8');
const app = read('app.js'), stands = read('stands.js');
const fn = name => {
  const i=app.indexOf('function '+name+'('), j=app.indexOf('\n}',i);
  assert.ok(i>=0 && j>i, name);
  return app.slice(i,j+2);
};
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function make(){
  const x = vm.createContext({placeFix:Object.create(null),esc});
  vm.runInContext(['pkey','mapUrl','hotMap','ledgerMap_','placeLink'].map(fn).join('\n'),x);
  return x;
}
test('A confirmed stand wins over a name search without merging numbered stands',()=>{
  const x=make();
  const target = name => new URL(x.mapUrl(name)).searchParams.get('query');
  x.placeFix[x.pkey('仮のりば３')]={lat:34.68,lon:135.51};
  assert.equal(target('仮のりば 3'),'34.68,135.51');
  assert.equal(target('仮のりば4'),'大阪 仮のりば4');
  assert.equal(x.hotMap('仮のりば３'),x.mapUrl('仮のりば３'));
  for(const [lat,lon] of [[0,0],[91,135],[34,181],[NaN,0],['34',135]]){
    x.placeFix[x.pkey('仮のりば３')]={lat,lon};
    assert.equal(target('仮のりば３'),'大阪 仮のりば３');
  }
});
test('One named map target, a separate breakdown, no markup injection or empty links',()=>{
  const x=make(), name='港 "3" & <東> #1', html=x.placeLink(name);
  assert.equal((html.match(/📍/g)||[]).length,1);
  assert.ok(html.includes('📍</span><span>'+esc(name)+'</span></a><button'));
  assert.ok(html.includes('data-midp="'+esc(name)+'"'));
  assert.doesNotMatch(html,/\<東\>|>地図<|<button[^>]*>.*<a /);
  assert.equal(new URL(html.match(/href="([^"]+)"/)[1].replaceAll('&amp;','&')).searchParams.get('query'),'大阪 '+name);
  for(const empty of ['',null,'  ','不明','—','乗り場未入力'])assert.doesNotMatch(x.ledgerMap_(empty),/📍|href=/);
});
test('Record, graph and unpinned lists leave details and registration independently usable',()=>{
  const x=make();
  Object.assign(x,{groups:{},expanded:{},previewSize:3,pinStats_:()=>({wait:'—',fare:'—'}),
    mapGroups:()=>({hit:[],miss:{'テスト港':[{}]}})});
  const start=stands.indexOf('function standSummary'),end=stands.indexOf('  if (typeof recordsView',start);
  assert.ok(start>0&&end>start);
  vm.runInContext(stands.slice(start,end),x);
  for(const page of ['in','g','map']){
    const html=x.standSummary([{place:'テスト港'},{}],'乗り場',page);
    assert.equal((html.match(/📍/g)||[]).length,1);
    assert.match(html,/<td><a class="tnPin"[^>]+><span[^>]+>📍<\/span><span>テスト港<\/span><\/a>/);
    assert.equal((html.match(/data-tn-place-detail/g)||[]).length,2);
    assert.equal(html.includes('data-pinset="テスト港"'),page==='map');
    assert.doesNotMatch(html,/data-pinset="乗り場未入力"|>地図<|📍地図/);
  }
});
test('The default dock has no standalone map tab. The moved index still focuses the selected stand',()=>{
  const html=read('index.html');
  assert.doesNotMatch(html.match(/<nav id="tabs"[\s\S]*?<\/nav>/)[0],/data-t="map"/);
  assert.match(html.match(/<nav id="more"[\s\S]*?<\/nav>/)[0],/data-t="map".*<b>乗り場一覧<\/b>/);
  assert.match(app,/a\[data-stand\][\s\S]{1,320}focus\(o\)/);
  assert.doesNotMatch(app+stands+read('analytics.js'),/📍\s*地図<\/|>地図<\/(?:button|a|th)>/);
});
