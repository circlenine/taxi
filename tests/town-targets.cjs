'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const names=['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'];
const nop=()=>{};
function setup(){
 const boxes=[],text=[],ctx={save:nop,restore:nop,drawImage:nop,translate:nop,scale:nop,
   fillRect(x,y,w,h){boxes.push({x,y,w,h,color:this.fillStyle})},
   fillText(name,x,y){text.push({name,x,y})}};
 const w={TNTown:{names},TNLocals:{draw:nop},
   TNTownArt:{draw(c,o){o.behind(c,o.now/1000)}},
   document:{createElement:()=>({getContext:()=>({fillRect:nop})})}};
 for(const file of ['town-map','town-street'])
   vm.runInNewContext(fs.readFileSync(__dirname+'/../web/'+file+'.js','utf8'),{window:w});
 const s={people:names.map((name,i)=>({x:32+i*61,y:i%2?192:170})),selected:5,area:'home',auto:false,street:{seed:6}};
 const {draw,pick,gates}=w.TNTownMap;
 const frame=(now=4070,behind=nop,wipe=0)=>{
   text.length=boxes.length=0;
   const tags=draw(ctx,s,now,20,null,wipe,behind);
   return {tags,at:(x,y)=>pick(tags,x,y)}
 };
 return {s,boxes,text,frame,pick,gates,w,ctx}
}
test('Plaza signs have a full touch row. Speech, skyline and scene transitions cannot trigger travel',()=>{
 const {frame,gates,pick,text}=setup(),{at}=frame(1100);
 for(const [id,x] of Object.entries(gates))for(const y of [39,61,82])for(const dx of [-35,0,35]){
   const hit=at(x+dx,y);
   assert.equal(hit.kind,'gate');assert.equal(hit.id,id)
 }
 const bubble=text.find(o=>o.y>84&&o.y<108);
 assert.ok(bubble);
 assert.equal(at(bubble.x,bubble.y).kind,'none');
 for(const x of Object.values(gates))for(const y of [0,27,38])assert.equal(at(x,y).kind,'none');
 for(const [x,y] of [[-1,51],[384,60],[50,216],[NaN,55],[0,Infinity]])assert.equal(at(x,y).kind,'none');
 assert.equal(pick([],43,61).kind,'none');
 assert.equal(frame(0,nop,.35).at(43,61).kind,'none')
});
test('Read back visible names and positions even when a person moves after a frame',()=>{
 const {frame,s}=setup(),{tags,at}=frame();
 for(const a of tags){
   const p=s.people[a.i];
   assert.equal(at(a.x+1,a.y+1).i,a.i);
   assert.equal(at(a.x+a.w-1,a.y+a.h-1).i,a.i);
   assert.equal(at(p.x+15,p.y-12).i,a.i)
 }
 s.people[0].x=80;
 assert.equal(at(32,162).i,0);
 assert.equal(frame().at(80,162).i,0);
 assert.equal(at(150,201).kind,'ground')
});
test('Visitor taps target the foreground art rather than the first resident whose padded circle overlaps it',()=>{
 const {frame,s}=setup();
 const guests=[{id:15,x:110,y:192,open:true},{id:18,x:301,y:198,open:false}];
 const {at}=frame(4000,()=>guests);
 assert.equal(at(108,176).kind,'local');
 assert.equal(at(108,176).id,15);
 assert.equal(at(93,176).i,1);
 assert.equal(at(301,182).kind,'none');
 guests[0].x=s.people[1].x;
 assert.equal(frame(4000,()=>guests).at(93,176).i,1);
 s.people[0].below=true;
 assert.equal(frame().at(32,160).kind,'ground')
});
test('Street rotation rejects an expired conversation and the same person cannot be used twice',()=>{
 const {frame,w,s,ctx}=setup();let opens=0;
 const ui={free:()=>true,alive:()=>true,text:t=>t,button:()=>({}),row:nop,modal:()=>opens++,
   picture:()=>({getContext:()=>ctx})};
 const street=w.TNStreet.create(s,ui,{});
 const first=frame(4000,street.draw).at(62,189);
 assert.equal(first.id,0);assert.equal(first.kind,'local');
 for(let j=0;j<181;j++)street.advance(.1);
 assert.equal(street.talk(first.id),false);assert.equal(opens,0);
 assert.equal(street.talk(3),true);assert.equal(opens,1);
 s.street.used=1;
 assert.equal(street.talk(3),false);
 assert.equal(opens,1)
});
test('Touching the foreground paint cannot activate obscured people or gates. Clear areas remain interactive',()=>{
 const {frame,s}=setup();
 s.mess=12;const {at}=frame();
 assert.equal(at(23,21).kind,'paint');
 assert.equal(at(370,203).kind,'paint');
 assert.equal(at(138,58).id,'hall');
 assert.equal(at(93,175).i,1);
 s.mess=120;assert.equal(frame().at(190,105).kind,'paint');
 s.mess=0;assert.equal(frame().at(190,105).kind,'none')
});
test('An active walking destination shows a pulsing marker; idle wandering has no misleading marker',()=>{
 const {s,frame,boxes}=setup();
 const hero=s.people[s.selected];hero.goal={x:140,y:186};
 const marks=()=>boxes.filter(b=>b.color==='#ffd574'&&b.y>=180&&b.y<=198&&b.w===3).map(b=>b.x);
 frame();assert.equal(marks().length,0);
 hero.destination='step';
 const before=JSON.stringify(s);
 frame(4000);const start=marks();
 frame(4400);const end=marks();
 assert.ok(start.length&&end.length);assert.notDeepEqual(start,end);
 assert.equal(JSON.stringify(s),before)
});
