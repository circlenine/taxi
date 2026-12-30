'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),crypto=require('node:crypto');
const read=n=>fs.readFileSync(__dirname+'/../web/'+n,'utf8');
function load(){
 const w={}; w.window=w;
 vm.createContext(w);
 vm.runInContext('let seed=701;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)',w);
 for(const f of ['slot-meter.js','town-art.js','town.js'])vm.runInContext(read(f),w,{filename:f});
 return w
}
const schedule=(list,at='2026-12-30 08:08')=>({at,days:[{d:'2026-12-30',list}]});
const jt=t=>Date.parse('2026-12-30T'+t+'+09:00');
test('Only verified schedule fields cross the frame and times are strict JST, sorted, unique and within thirty minutes',()=>{
 const next=load().TNEventMeter.upcoming,one={v:'港ホール',s:'18:10',e:'18:30',t:'音楽会',g:true,sk:'開場',ek:'終演',u:'internal'};
 const feed=schedule([one,one,{v:'水辺',s:'18:31',t:'遠い'},{v:'駅',k:'hanyu',s:'18:10'},{v:'湾岸',s:'17:59',e:'18:99'}]);
 const rows=next(feed,jt('18:00:00'));
 assert.equal(rows.length,2);assert.equal(rows[0].what,'開場');assert.equal(rows[1].what,'終演予定');
 assert.equal(rows[1].at,jt('18:30:00'));assert.equal(rows[0].u,undefined);
 assert.equal(next(feed,jt('18:10:00'))[0].time,'18:30');
 assert.equal(next(schedule([one]),jt('18:30:00')).length,0)
});
test('After midnight 00:15 and 24:15 refer to the same Osaka event night, not yesterday afternoon',()=>{
 const next=load().TNEventMeter.upcoming;
 const feed=schedule(['0:15','24:15','31:70'].map(e=>({v:'梅田',e})));
 const rows=next(feed,jt('23:55:30'));
 assert.equal(rows.length,1);assert.equal(rows[0].time,'00:15');
 assert.equal(rows[0].at,Date.parse('2026-12-31T00:15:00+09:00'))
});
test('An unavailable, stale, preview or incomplete feed cannot produce an alert',()=>{
 const w=load(),next=w.TNEventMeter.upcoming,list=[{v:'会場',e:'18:07'}];
 for(const f of [null,[],{...schedule(list),snapshot:true},schedule(list,'2026-12-27 12:00'),schedule(list,'bad'),schedule(list,'2026-12-31 07:00')]){
   assert.equal(next(f,jt('18:00:00')).length,0)
 }
 w.Date=class extends Date{static now(){return jt('18:00:00')}};w.evData=schedule(list);
 assert.equal(w.TNEventMeter.current().length,1);w.evReadFailed=true;
 assert.equal(w.TNEventMeter.current().length,0)
});
test('Serialized meter uses the local costume, updates minutes, yields to gameplay and hides on expiry',()=>{
 const w=load(),els={},held=[],painted=[];
 let clock=jt('18:00:59'),frame;
 const c={clearRect(){},save(){},restore(){},fillRect(){}};
 function node(){return {style:{},append(){},addEventListener(){},getContext:()=>c,
   querySelector:k=>els[k]??=node(),setAttribute(k,v){this[k]=v}}}
 const scene=node();scene.parentElement=node();scene.getBoundingClientRect=()=>({width:350,height:172,left:0,top:0});
 w.document={createElement:node,getElementById:()=>scene,head:node(),body:{append(n){w.box=n}},querySelector:()=>null};
 Object.assign(w,{Date:class extends Date{static now(){return clock}},addEventListener(){},requestAnimationFrame(f){frame=f;return 1},cancelAnimationFrame(){},
   Avatar33:{draw(ctx,look){painted.push(look.hat)}},Movie33:{find:()=>({hat:7})},Closet33:{}});
 const d={challenge:{hold(b){held.push(b)}}},install=vm.runInContext('('+w.TNEventMeter.install.toString()+')',w);
 const tick=install(d),events=w.TNEventMeter.upcoming(schedule([{v:'港',e:'18:03'}]),clock);
 tick(events);frame(130);assert.equal(w.box.hidden,false);
 assert.equal(painted[0],7);assert.match(els['.em-dial']['aria-label'],/あと3分/);
 clock+=1500;tick(events);assert.match(els['.em-dial']['aria-label'],/あと2分/);
 d.menuOpen=true;tick(events);assert.equal(w.box.hidden,true);
 assert.equal(d.meterOpen,false);assert.deepEqual(held,[true,true]);
 d.menuOpen=false;clock+=92000;tick(events);assert.equal(w.box.hidden,false);
 clock=jt('18:03:00');tick([]);assert.equal(w.box.hidden,true);assert.equal(held.at(-1),false)
});
test('The six residents have distinct positions, stay on the walkway and are restored without offline decay',()=>{
 const t=load().TNTown,p=t.create();
 assert.equal(p.length,6);assert.equal(new Set(p.map(a=>a.x)).size,6);
 const first=p.map(a=>a.x);
 for(let n=0;n<500;n++)t.step(p,.1);
 for(const [i,a] of p.entries()){
   assert.ok(a.x>=19&&a.x<=365&&a.y>=161&&a.y<=200);
   assert.notEqual(a.x,first[i])
 }
 const s=t.snapshot(p);
 assert.deepEqual(t.snapshot(t.create(s)),s);
 assert.equal(t.clock(Date.parse('2026-12-30T15:03:00Z')).text,'深夜 00:03');
 assert.equal(t.clock(jt('17:34:00')).text,'夕方 17:34')
});
test('Thirst and hunger stop a walker where they stand. Bringing both supplies restores walking',()=>{
 const t=load().TNTown,p=t.create(),a=p[2];
 a.food=a.water=.01;const original=a.x;t.step(p,.25);
 assert.equal(a.weak,true);assert.equal(a.walking,false);assert.equal(a.x,original);
 assert.ok(t.help(a,'food'));assert.equal(t.help(a,'clean'),false);
 for(let i=0;i<25;i++)t.step(p,.1);
 assert.ok(a.weak&&a.food>99);assert.ok(t.help(a,'water'));
 for(let i=0;i<35;i++)t.step(p,.1);
 assert.equal(a.weak,false);assert.notEqual(a.x,original)
});
test('WC escort avoids an accident. An unattended accident covers the whole scene, never the person',()=>{
 const t=load().TNTown,p=t.create(),a=p[4],b=p[5];
 const s={area:'home',people:p,mess:0};
 a.toilet=b.toilet=99.99;t.help(a,'toilet');
 for(let i=0;i<55;i++)t.advance(s,.1);
 assert.ok(a.toilet<1);assert.ok(s.mess>=12&&s.mess<24);
 for(let i=0;i<700;i++)t.advance(s,.1);
 assert.equal(s.mess,120);assert.ok(!p.some(character=>'dirty' in character));
 assert.equal(t.help(b,'clean'),false);
 assert.equal(t.restore({people:p.map(x=>({...x,dirty:true}))},Date.now()).mess,12)
});
test('Six residents start staggered and have about half the previous WC accidents per active hour',()=>{
 const t=load().TNTown,people=t.create(),old=Array.from(people,p=>p.toilet);
 assert.deepEqual(old,[14,39,65,26,52,5]);
 let previous=0,actual=0,first=0;
 for(let n=1;n<=36000;n++){
   const before=people.map(p=>p.toilet);
   t.step(people,.1);
   for(const [i,p] of people.entries()){
     old[i]+=.1*(.173+.008*i);
     if(old[i]>=100){old[i]=0;previous++}
     if(p.toilet<before[i]){actual++;first||=n/10}
   }
 }
 assert.ok(first>360&&first<420);
 assert.ok(actual>=previous*.4&&actual<=previous*.55);
 t.names.push(...Array(12).fill('住人'));
 const full=t.create(),starts=new Set(full.map(p=>p.toilet));
 assert.equal(starts.size,18);assert.ok(full.every(p=>!t.required(p,'toilet')));
 full.forEach(p=>p.toilet=0);t.step(full,1);
 assert.ok(Math.abs(full.reduce((n,p)=>n+p.toilet,0)-.537)<1e-6)
});
test('Each need has its own threshold. Replenishing food or water adds only the portion consumed',()=>{
 const t=load().TNTown,p=t.create()[0];
 Object.assign(p,{food:25,water:25,toilet:77});
 for(const k of ['food','water','toilet'])assert.ok(t.required(p,k));
 Object.assign(p,{food:25.01,water:25.01,toilet:76.99});
 for(const k of ['food','water','toilet','unknown'])assert.ok(!t.required(p,k));
 for(const [k,limit] of [['food',4],['water',5]]){
   for(const [amount,at] of [[0,0],[50,0],[100,0],[0,98],[0,99.98]]){
     const a=t.create()[0];
     Object.assign(a,{[k]:amount,toilet:at});
     t.help(a,k);a.x=a.goal.x;a.y=a.goal.y;t.step([a],0);
     assert.equal(a[k],100);
     assert.equal(a.toilet,Math.max(at,Math.min(99,at+limit*(1-amount/100))))
   }
 }
});
test('Sweeping protects the whole town for three active minutes, including across a saved game',()=>{
 const t=load().TNTown,now=jt('18:00:00'),s=t.restore({},now);
 assert.equal(t.sweep(s),false);assert.equal(s.cleanTime,0);
 s.mess=120;s.people.forEach(p=>p.toilet=99.99);
 assert.equal(t.sweep(s),true);assert.equal(s.mess,0);assert.equal(s.cleanTime,180);
 for(let i=0;i<632;i++)t.advance(s,.1);
 assert.equal(t.sweep(s),false);
 const back=t.restore(t.serialize(s),now+86400000);
 assert.ok(Math.abs(back.cleanTime-116.8)<1e-6);
 assert.ok(back.people.every(p=>t.required(p,'toilet')));
 t.help(back.people[0],'toilet');
 for(let i=0;i<1168;i++)t.advance(back,.1);
 assert.equal(back.mess,0);assert.ok(back.people[0].toilet<11);
 assert.ok(back.people.slice(1).every(p=>p.toilet===99.99));
 t.advance(back,.3);assert.ok(back.mess>0);assert.equal(back.cleanTime,0);
 assert.equal(t.restore({cleanTime:-100},now).cleanTime,0);
 assert.equal(t.restore({cleanTime:500},now).cleanTime,180)
});
test('Production loads every new dependency before its caller and pins the exact contents',()=>{
 const html=read('index.html');
 assert.match(read('town.css'),/:is\(\.tnrx\.tn-slot-host,\.tnrx,\.tn-cast-select\)\{\s*height:calc\(100% - var\(--town-tabs\)\)/);
 for(const file of ['illustrated-fit.js','slot-program.js','slot-meter.js','town.css','town.js','town-art.js','town-areas.js','town-drive.js','town-fishing.js','town-wild.js','town-link.js','town-shadow.js','town-locals.js','town-street.js','town-play.js','town-map.js','town-radio.js','slot-data.js','slot.js','cab-games.js','slot-controls.js','race.js']){
   const pin=crypto.createHash('sha256').update(read(file)).digest('hex').slice(0,12);
   assert.ok(html.includes('"'+file+'?v='+pin+'"'),file)
 }
 for(const file of ['illustrated-fit.js','slot-program.js','slot-meter.js'])assert.ok(html.indexOf(file+'?')<html.indexOf('slot-data.js?'));
 assert.ok(html.indexOf('town-locals.js?')<html.indexOf('town-street.js?')&&html.indexOf('town-street.js?')<html.indexOf('town-play.js?'));
 assert.ok(html.indexOf('town-art.js?')<html.indexOf('town.js?')&&html.indexOf('town.js?')<html.indexOf('race.js?'))
});

test('Public-address countdown is live, limited to 30, 15, 5 and 1 minutes and cleared upon cancellation',()=>{
 const w=load();vm.runInContext(read('town-radio.js'),w);
 const announce=w.TNTownRadio.station(),at=jt('18:30:00');
 const items=w.TNEventMeter.upcoming(schedule([{v:'港ホール',s:'18:30',t:'音楽会',sk:'開場'}]),jt('18:00:00'));
 assert.equal(announce(items,at-1800001),null);
 for(const n of [30,15,5,1]){
  const now=at-n*60000,cue=announce(items,now);
  assert.match(cue.title,/館内放送です.*18:30/);assert.match(cue.detail,/港ホール.*音楽会/);
  assert.equal(cue.left,'あと'+n+'分！');assert.equal(announce(items,now+12000),null);
  assert.equal(announce(items,now+28000),null)
 }
 assert.equal(announce(items,at),null);
 const live=w.TNTownRadio.station();assert.ok(live(items,at-61000));assert.equal(live(items,at-59999).left,'あと1分！');
 assert.equal(live([],at-58000),null)
});
