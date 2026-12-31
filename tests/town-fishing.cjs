'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={window:{}};
for(const file of ['town-areas','town-fishing'])vm.runInNewContext(fs.readFileSync(__dirname+'/../web/'+file+'.js','utf8'),w);
const {TNFishing:f,TNAreas:areas}=w.window;
function until(g,next){
 for(let i=0;i<130&&g.state!==next;i++)g.step(.05);
 assert.equal(g.state,next)
}
function game(n=0,opts={}){
 const log=[];
 const g=f.create({random:()=>n,landed:fish=>log.push(fish),done:()=>log.push('done'),...opts});
 return {g,log}
}
function fight(g){
 for(let i=0;i<600&&g.state==='fight';i++){
   if(i%4===0)g.tap(100,100);
   g.step(.07)
 }
 assert.equal(g.state,'catch')
}
test('Fishing waits for a proper strike, supports retry and prevents double payment or exit',()=>{
 const {g,log}=game();
 assert.equal(g.choices()[0].id,'cast');
 g.choose('cast');until(g,'wait');g.choose('strike');assert.equal(g.state,'miss');
 g.choose('again');g.tap();until(g,'bite');until(g,'miss');
 assert.equal(log.length,0);
 g.choose('again');g.step(.9);g.choose('cast');until(g,'bite');g.choose('strike');fight(g);
 assert.equal(log.length,1);assert.ok(log[0].coins>0);
 g.tap();g.choose('strike');g.step(25);g.choose('exit');g.choose('exit');
 assert.equal(log.length,2);assert.equal(log[1],'done')
});
test('Line breaks on a reckless reel; a new angler can win manually by making slack during surges',()=>{
 const {g,log}=game(.4);
 g.tap();until(g,'bite');g.tap();
 for(let i=0;i<100&&g.state==='fight';i++){g.choose('reel');g.step(.08)}
 assert.equal(g.state,'miss');assert.equal(log.length,0);
 g.choose('again');g.tap();until(g,'bite');g.tap();
 for(let i=0;i<180&&g.state==='fight';i++){
   if(i%3===0)g.choose(i%38<20?'reel':'relax');
   g.step(.1)
 }
 assert.equal(g.state,'catch');assert.equal(log.length,1)
});
test('All ten species attainable including rare gold catch across distances, time and gear tiers',()=>{
 const seen=new Set();
 assert.equal(f.species.length,10);
 for(let n=0;n<=100;n++){
   const {g,log}=game(n/101,{lures:n%4,hour:n%2?19:9});
   g.step([0,.6,1.2][n%3]);g.tap();until(g,'bite');g.tap();fight(g);
   assert.equal(log.length,1);const {id,cm,coins}=log[0];
   assert.ok(f.species[id]&&cm>=7&&cm<=138&&coins>=5&&coins<=40);
   seen.add(id)
 }
 assert.equal(seen.size,f.species.length)
});
test('Pier, fish and town backdrops paint within valid pixel coordinates without external resources',()=>{
 const c={save(){},restore(){},scale(){},translate(){},fillText(){},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return this.createLinearGradient()},
  fillRect(x,y,w,h){if(![x,y,w,h].every(Number.isFinite))throw Error('bad coordinate')}};
 const {g}=game(.99);
 for(let id=0;id<f.species.length;id++)f.sprite(c,id,144,83,1,455);
 for(const phase of ['ready','cast','wait','bite','fight','catch']){
   if(phase==='cast'||phase==='fight')g.tap();else if(phase==='catch')fight(g);else until(g,phase);
   g.draw(c,6000)
 }
 for(const area of ['hall','garage','grass'])for(const hour of [0,6,12,18])areas.draw(c,{area,hour,now:3456})
});

test('Landing rings and touch strips target the same distance; stray taps in flight and while waiting are safe',()=>{
 for(const [i,tag] of ['手前','中ほど','沖'].entries()){
   for(const [x,y] of [[64+128*i,199],[195+(i+.5)*140/3,160-(i+.5)*65/3]]){
     const {g}=game(.2);
     g.tap(-1,154);g.tap(NaN,144);g.tap(120,216);assert.equal(g.state,'ready');
     g.tap(x,y);assert.equal(g.state,'cast');
     assert.equal(g.choices()[0].disabled,true);assert.equal(g.choices()[1].id,'exit');
     until(g,'wait');g.tap(x,y);assert.equal(g.state,'wait');assert.ok(g.choices()[0].disabled);
     const labels=[];
     g.draw({save(){},restore(){},fillRect(){},fillText(s){labels.push(s)},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return this.createLinearGradient()}},810);
     assert.ok(labels.some(s=>s.startsWith(tag+'　')));
     until(g,'bite');assert.ok(g.choices()[0].hint&&!g.choices()[0].disabled);
     g.tap(180,120);const hints=new Set();
     for(let j=0;g.state==='fight'&&j<200;j++){
       const actions=g.choices().filter(x=>x.hint);
       assert.equal(actions.length,1);hints.add(actions[0].id);
       g.tap(178,123);g.step(.1)
     }
     assert.equal(g.state,'catch');assert.equal(hints.size,2)
   }
 }
});
