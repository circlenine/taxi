'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const names=Array.from({length:18},(_,i)=>'街の仲間その'+String(i).padStart(2,'0'));
const w={TNTown:{names}};
w.window=w;vm.createContext(w);
for(const file of ['art','map','salon','wild','fishing','casino']){
 const filename='town-'+file+'.js';
 vm.runInContext(fs.readFileSync(__dirname+'/../web/'+filename,'utf8'),w,{filename})
}
function pen(trace=false){
 const records=[],labels=[],gradient=()=>({addColorStop(){}}),noop=()=>{};
 return {
  labels,records,depth:0,count:0,save(){this.depth++},restore(){this.depth--},
  createRadialGradient:gradient,createLinearGradient:gradient,translate:noop,scale:noop,rotate:noop,
  clip:noop,beginPath:noop,rect:noop,
  fillRect(x,y,width,height){
    if(!Number.isFinite(x+y+width+height)||!this.fillStyle)throw Error('invalid sprite');
    if(trace)records.push([this.fillStyle,x,y,width,height]);this.count++
  },
  fillText(label,x,y,width){
    assert.ok(this.fillStyle&&label!==undefined&&Number.isFinite(x+y));
    labels.push({label,x,y,width})
  }
 }
}
const people=()=>names.map((_,i)=>({x:19+20*i,y:165+(i%2)*34,dir:1}));
test('members 6–17 use the six silhouettes for the map, portraits and salon without inheriting equipment',()=>{
 const styled={x:135,y:172,walking:true,style:[1,4,3,5,2,1],zombie:true,injury:2};
 for(let member=6;member<18;member++){
   for(const draw of [
     (c,id)=>w.TNTownArt.driver(c,styled,id,2,true),
     (c,id)=>w.TNTownArt.icon(c,id,0,0,1),
     (c,id)=>w.TNSalon.preview(c,id,styled.style,styled)
   ]){
     const view=pen(true),base=pen(true);
     draw(view,member);draw(base,member%6);
     assert.equal(view.depth,0);assert.ok(view.count>50);
     assert.deepEqual(view.records,base.records)
   }
 }
});
test('visitor and local ids sharing art remain independent, with no impersonated speech',()=>{
 const s={people:people(),area:'home',selected:17,style:[3],remote:{
  5:{area:'home',x:60,y:185,level:25,style:[2]},11:{area:'grass',x:39,y:178,level:7}
 }};
 const crowd=w.TNTownMap.residents(s);
 assert.equal(crowd[5].online,true);assert.equal(crowd[5].style[0],2);
 assert.equal(crowd[11],null);assert.equal(crowd[17].style[0],3);
 const speakers=Array.from({length:15},(_,i)=>w.TNTownMap.speaker(crowd,s,i*4800+100).index);
 assert.equal(new Set(speakers).size,15);
 for(const id of [5,11,17])assert.ok(!speakers.includes(id));
 const c=pen();w.TNTownMap.draw(c,s,100,12,null,0);
 assert.equal(c.depth,0);assert.ok(c.labels.some(t=>t.label==='Lv.25'))
});
test('all 18 voices rotate, prioritize care and stay on screen with 8-character names at either edge',()=>{
 const s={people:people(),selected:17,area:'home',auto:true},map=w.TNTownMap;
 const voices=names.map(()=>new Set());
 for(let j=0;j<108;j++){
   const talk=map.speaker(s.people,s,4800*j+100);
   voices[talk.index].add(talk.line)
 }
 assert.ok(voices.every(lines=>lines.size===6));
 for(const p of s.people)p.need='toilet';
 for(let j=0;j<18;j++){
   const t=j*4800+50,talk=map.speaker(s.people,s,t);
   assert.match(talk.line,/トイレ/);
   s.people[talk.index].x=talk.index%2?365:19;
   const c=pen();map.draw(c,s,t,21,null,0);
   const tag=c.labels.find(v=>v.label===names[talk.index]),msg=c.labels.find(v=>v.label===talk.line);
   for(const {x,y,width} of [tag,msg])assert.ok(x-width/2>0&&x+width/2<384&&y>80&&y<145)
 }
});
test('fishing, wild encounters and all three games show the correct added member names',()=>{
 for(const hero of [6,11,12,17]){
   const other=hero%6;
   for(const game of [w.TNFishing.create({hero,random:()=>.3}),w.TNWild.encounter({hero,random:()=>.6})]){
     const c=pen();game.draw(c,400);
     assert.ok(c.labels.some(x=>x.label===names[hero]));assert.equal(c.depth,0)
   }
   for(const id of [0,1,2]){
     const game=w.TNCasino.create({id,hero,opponent:{hero:other,first:true}});
     const c=pen();game.draw(c,400);
     assert.ok(c.labels.some(x=>x.label===names[hero]));
     assert.ok(c.labels.some(x=>x.label===names[other]));assert.equal(c.depth,0)
   }
 }
});
test('all follower sprites use finite rectangle dimensions and valid colors, including gem highlights',()=>{
 for(let id=0;id<w.TNWild.roster.length;id++)for(const rare of [false,true]){
   const c=pen();w.TNWild.sprite(c,{id,rare},180,134,1,260,-1);
   assert.ok(c.count>50);assert.equal(c.depth,0)
 }
});
