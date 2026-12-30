'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=file=>require('node:fs').readFileSync(__dirname+'/../web/'+file,'utf8');
const cast=[...'dskajp'];
function player(){
 const window={},draws=[],old=[],covers=[],moves=[];
 vm.runInNewContext(source('regulars.js'),{window});
 // Recreate the isolated player's source-only factory with no outside state.
 const six=vm.runInNewContext('('+window.TNRegulars.toString()+')()');
 const c={save(){},restore(){},translate(...args){moves.push(args)},fillRect(...args){covers.push(args)},
   beginPath(){},rect(){},clip(){},scale(){}};
 const film={registeredCast:true,portrait(ctx,...args){assert.equal(ctx,c);draws.push(args);return true}};
 const root={TNSix:six,TNCut66:film,Gold37:{art:{back(){},actor(ctx,id){old.push(id)}}}};
 function patch(name,code){
   return vm.runInNewContext(six.prepare(code,name),{root,c,old})
 }
 const sheet=patch('sheets.js',`({
   row(actor,w=160,h=90,t=1){const castRows={};const row=castRows[actor];old.push(actor);return false},
   preview(id,w=80,h=92,pose=2){
     const request=key=>old.push(key),preview=id=>id;
     const img=request(preview(id));return false
   }
 })`);
 const movie=patch('movie33.js',`(id=>{
   const x=607,y=0,w=593,h=390,t=.75,talking=true,power=0,find=()=>null,driverLook=null;
   const look=find(id)||(id==='k'&&driverLook);old.push(id);return false
 })`);
 const venue=patch('venue27.js',`(id=>{
   const h=385,t=2,key=true,owner=id;
   if(key){
    const star=owner;old.push(star)}
 })`);
 return {root,c,six,film,draws,old,covers,moves,sheet,movie,venue}
}
test('all six choice cards and split-screen shots use the selected film and their own coordinates',()=>{
 const {sheet,movie,draws,old,moves}=player();
 for(const id of cast){
   assert.equal(sheet.row(id),true);
   assert.equal(movie(id),true)
 }
 assert.deepEqual(draws,cast.flatMap(id=>[[id,160,90,1],[id,593,390,.75]]));
 assert.deepEqual(moves,cast.map(()=>[607,0]));
 assert.deepEqual(old,[])
});
test('named actor previews share film faces without changing unrelated props or guest shots',()=>{
 const {sheet,venue,draws,old}=player();
 const cards={P5:'p',70:'k',71:'k',72:'k',d0:'d',f0:'d',c0:'s',c1:'s',h0:'s',
   a0:'a',a1:'a',e0:'a',e1:'a',b0:'j',b1:'j',g1:'j'};
 for(const key of Object.keys(cards))assert.equal(sheet.preview(key),true);
 venue('p');
 sheet.row('x');sheet.preview('91');sheet.preview('D0');sheet.preview('p1');venue('x');
 assert.deepEqual(draws,[...Object.values(cards).map(id=>[id,80,92,.8]),['p',1200,385,2]]);
 assert.deepEqual(old,['x','91','D0','p1','x'])
});
test('a missing frame during pairing, decode failure or retry cannot expose the old cast',()=>{
 const {root,film,sheet,movie,venue,covers,old,draws}=player();
 for(const state of [{faceKey:'waiting'},{pendingMotion:true},{motionFailed:true},{registeredCast:true}]){
   root.TNCut66={...state,portrait(){return false}};
   for(const id of cast)assert.equal(sheet.row(id),true);
   assert.equal(sheet.preview('P5'),true);
   assert.equal(movie('a'),true);venue('p')
 }
 assert.equal(covers.length,36);
 assert.deepEqual(old,[]);
 root.TNCut66=film;
 assert.equal(sheet.preview('P5'),true);
 assert.deepEqual(draws,[['p',80,92,.8]])
});
test('players without a film retain their own fallback artwork',()=>{
 const {root,sheet,movie,venue,old,covers}=player();
 delete root.TNCut66;
 sheet.row('d');sheet.preview('70');sheet.row('p');movie('s');venue('p');
 assert.deepEqual(old,['d','70','p','s','p']);
 assert.deepEqual(covers,[])
});
