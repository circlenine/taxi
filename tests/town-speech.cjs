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
test('Plaza plates identify only crew, without a speech bubble, in crowds, on vehicles and at both edges',()=>{
 w.TNTown={names:['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ']};
 const labels=[],paints=[];
 const c={save(){},restore(){},fillText(name,x,y,width){labels.push({name,x,y,width})},
   fillRect(){paints.push(this.fillStyle)}};
 let visitors=0;
 w.TNInteriors={draw(){}};w.TNTownArt={driver(){},draw(c,{people,behind}){
   assert.ok(people.every(p=>!p||p.labelled));behind?.(c,1)
 }};
 const s=make();s.selected=5;s.people[0].x=19;s.people[5].x=365;
 s.people[0].need='water';s.people[1].need='food';s.people[2].need='toilet';
 s.remote={3:{area:'home',x:209,y:181,level:12},4:{area:'home',x:240,y:181,level:14}};
 const before=JSON.stringify(s);
 for(const crowd of [false,true]){
   if(crowd)Object.assign(s.people[1],{x:22,y:172});
   labels.length=paints.length=0;
   const tags=map.draw(c,s,4199,20,null,0,()=>visitors++);
   if(!crowd)assert.equal(JSON.stringify(s),before);
   assert.equal(tags.length,6);assert.equal(tags[0].i,5);
   assert.ok(paints.includes('#ffe073'));
   for(const t of tags){
     assert.ok(t.x>0&&t.x+t.w<384&&t.y>=83&&t.y+t.h<216);
     const [label]=labels.filter(l=>l.name===w.TNTown.names[t.i]);
     assert.ok(label.x>=t.x&&label.x<t.x+t.w&&label.y>=t.y&&label.y<t.y+t.h);
     for(const o of tags)if(t.i!==o.i)assert.ok(t.x+t.w<=o.x||t.x>=o.x+o.w||t.y+t.h<=o.y||t.y>=o.y+o.h)
   }
   for(const name of [...w.TNTown.names,'水','飯','WC','Lv.12','Lv.14'])
     assert.equal(labels.filter(l=>l.name===name).length,1,name);
 }
 assert.equal(visitors,2);
 s.people[2].below=true;s.remote[4].area='hall';
 assert.equal(map.draw(c,s,4199,20,null,0).length,4);
 s.area='room';
 assert.equal(map.draw(c,s,4199,20,null,0).length,1)
});
