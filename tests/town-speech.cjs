'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/town-map.js','utf8'),{window:w});
const map=w.TNTownMap;
const make=()=>({people:Array.from({length:6},(_,i)=>({x:21+i*60,y:172,dir:-1})),area:'home',vehicle:1,selected:0,auto:false});
test('Remote players replace the matching NPC, never the local player or an unrelated resident',()=>{
 const s=make();
 s.remote={0:{area:'room',x:54,y:187},1:{area:'home',x:157,y:183,level:22,dir:1,vehicle:3,walking:true},
   3:{area:'casino',x:221,y:173},5:{area:'grass',x:90,y:145}};
 s.people[1].need='water';
 const original=JSON.stringify(s);
 const home=map.residents(s);
 assert.equal(home[0].x,21);assert.equal(home[0].vehicle,1);assert.equal(home[1].x,157);
 assert.equal(home[1].online,true);assert.equal(home[1].need,undefined);assert.equal(home[1].level,22);assert.equal(home[1].vehicle,3);
 assert.equal(home[3],null);assert.equal(home[5],null);
 const casino=map.residents({...s,area:'casino'});
 assert.equal(casino.filter(Boolean).length,2);assert.equal(casino[3].x,221);
 assert.equal(map.residents({...s,area:'room'}).filter(Boolean).length,1);
 assert.equal(JSON.stringify(s),original)
});
test('Visible local NPCs all get turns, never real visitors; automatic mode adds the controlled resident',()=>{
 const s=make();s.remote={1:{area:'home',x:95,y:161},5:{area:'grass',x:227,y:149}};
 const p=map.residents(s),ids=n=>Array.from({length:n},(_,j)=>map.speaker(p,s,j*4800+500).index).sort();
 assert.deepEqual(ids(3),[2,3,4]);assert.equal(map.speaker(p,s,4390),null);
 s.auto=true;assert.deepEqual(ids(4),[0,2,3,4]);
 const solo={...s,area:'room',auto:false};
 assert.equal(map.speaker(map.residents(solo),solo,0),null)
});
test('Distinct personal lines rotate through six moods; requests for care take priority',()=>{
 const s=make();s.auto=true;
 const p=map.residents(s),voices=Array.from({length:6},()=>new Set());
 for(let j=0;j<36;j++){
   const {index,line}=map.speaker(p,s,j*4800+20);voices[index].add(line)
 }
 assert.ok(voices.every(lines=>lines.size===6));
 for(const q of p)q.need='toilet';
 for(let j=0;j<6;j++)assert.match(map.speaker(p,s,j*4800+10).line,/トイレ/)
});
test('Room and casino have distinct scenery and icons without replacing promenade signs',()=>{
 assert.deepEqual(Object.keys(map.gates),['grass','hall','garage','pier']);
 const c={save(){},restore(){},fillText(){},fillRect(){this.count++}};
 const scenes=[],drivers=[];
 w.TNInteriors={draw(c,args){scenes.push(args)}};
 w.TNTownArt={driver(c,p,i){drivers.push(i)}};
 const s=make();s.room=4;s.vehicle=3;
 for(const area of ['room','casino']){
   s.area=area;map.draw(c,s,2300,21,null,0)
 }
 assert.deepEqual(scenes.map(a=>a.area),['room','casino']);assert.deepEqual(drivers,[0,0]);
 assert.equal(scenes[0].room,4);assert.equal(scenes[0].vehicle,3);
 for(const id of ['room','casino','auto']){
   c.count=0;map.icon(c,id);assert.ok(c.count>=14)
 }
});
