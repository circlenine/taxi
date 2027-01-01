'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), crypto = require('node:crypto');
const read = file => fs.readFileSync(__dirname + '/../web/' + file, 'utf8');
const html = read('index.html'), tour = read('tour-map.js'), app = read('app.js');
const names = Array.from(html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css))\?v=([^"]+)"/g));
const files = names.map(m => m[1]);

test('Production entry point loads the tested notification, GPS, outlook and duty modules exactly once, in order', () => {
  let prev = -1;
  for (const file of ['shift.css','air.css','next-hot.css','app.js','shift.js','normal-days.js','next-hot.js',
    'tour-map.js','air-desk.js','air-stage.js','air.js','track.js','duty.js']) {
    const i = files.indexOf(file);
    assert.ok(i > prev && i === files.lastIndexOf(file),file);
    prev = i;
    if (['app.js','track.js'].includes(file)) continue;
    const body=read(file);
    const hash=crypto.createHash('sha1').update('blob '+Buffer.byteLength(body)+'\0').update(body).digest('hex');
    assert.equal(names[i][2],hash.slice(0,12),file+' needs a fresh cache URL');
  }
  assert.match(html,/data-town="main"/);
  assert.doesNotMatch([html, read('air.js'),read('air-stage.js'),read('air.css'),read('air-desk.js')].join('\n'),
    /air-(?:night|day|intro)\.|img\/air-|helmet|マスク姿/i);
});

test('Old custom dock and more-menu layouts cannot reinsert removed entries. Other order survives', () => {
  const get = id => {
    const nav = html.split('<nav id="'+id+'"')[1].split('</nav>')[0];
    return Array.from(nav.matchAll(/<button [^>]*data-t="([^"]+)"/g),
      m => ({dataset:{t:m[1]},querySelector:()=>null}));
  };
  const old={top:['map','ratio','tro','in','recommend','g','nippo'],more:['set','ev','news','fb','sys']};
  const ctx={
    document:{querySelectorAll:s=>get(s.startsWith('#tabs')?'tabs':'more')},
    localStorage:{getItem:()=>JSON.stringify(old)}
  };
  const code = app.slice(app.indexOf('const NAV_ORD_KEY'),app.indexOf('function navOrdSet_'));
  const result = JSON.parse(vm.runInNewContext(code+'\nJSON.stringify(navOrd_())',ctx));
  assert.deepEqual(result,{top:['ratio','in','g','nippo'],more:['set','ev','news','fb','sys']});
  assert.doesNotMatch(tour.slice(tour.indexOf('const chapters ='),tour.indexOf('let current = null')),
    /\['(?:map|tro|recommend)'|乗り場一覧|乗り場候補|トロフィー|ガレージ/);
  assert.match(tour,/\.bncrew/);
  assert.match(tour,/#shiftOutlook \.tnHot/);
});
test('Restored links to removed menu entries start at the record page without adding browser history',()=>{
  for (const saved of ['recommend','map','tro','in','ev','nippo']) {
    const calls=[];
    const c={tab:'in',tabLoad(){c.tab=saved},tabSave:r=>calls.push(r)};
    c.window=c;
    vm.runInNewContext(tour,c);
    c.tabLoad();
    const old=['recommend','map','tro'].includes(saved);
    assert.equal(c.tab,old?'in':saved);
    assert.deepEqual(calls,old?[true]:[]);
  }
});
test('First non-urgent bulletin uses the same dated window as the record page, including after midnight',()=>{
  const now=Date.parse('2027-01-02T04:17:00+09:00');
  const slot={label:'1/2(土) 07:00〜08:00',special:true,current:false,
    rows:[{nights:3,fn:4,p:'東口',wn:4,wmed:9},{nights:4,fn:10,p:'西口'}]};
  const ctx={Date,rideLoadFailed:false,lastRideLoad:now,records:[],warnNow:[],
    TNNextHot:{first:d=>{assert.equal(+d,now);return slot}}};
  ctx.window=ctx;
  vm.runInNewContext(read('air-desk.js'),ctx);
  const x=ctx.TNAirDesk.director()(now);
  assert.equal(x.kind,'hot');
  assert.equal(x.meta,slot.label);
  assert.equal(x.title,'東口');
  assert.match(x.label,/次の狙い目/);
  assert.match(x.detail,/特別日/);
  ctx.rideLoadFailed=true;
  assert.notEqual(ctx.TNAirDesk.director()(now).kind,'hot');
});
test('On a cold start the first usable snapshot promotes the next slot immediately, without preempting a warning',()=>{
  const now=Date.parse('2027-01-02T04:17:00+09:00');
  const slot={label:'1/2(土) 07:00〜08:00',rows:[{nights:2,fn:3,p:'東口'}]};
  for(const warning of [true,false]){
    const c={Date,rideLoadFailed:false,lastRideLoad:0,records:[],warnNow:warning?[{at:now,name:'強風注意報',rank:1}]:[],
      bnWx:{temp:10,observedAt:now},recentWeather:()=>true,TNNextHot:{first:()=>slot}};
    c.window=c;
    vm.runInNewContext(read('air-desk.js'),c);
    const tick=c.TNAirDesk.director();
    assert.equal(tick(now).kind,warning?'warn':'weather');
    c.lastRideLoad=now+300;
    const next=tick(now+1000);
    if(warning){
      assert.equal(next,null);
      assert.equal(tick(now+14000).kind,'hot');
    }else{
      assert.equal(next.kind,'hot');
      assert.equal(next.meta,slot.label);
    }
    assert.equal(tick(now+(warning?14500:1500)),null);
  }
});
