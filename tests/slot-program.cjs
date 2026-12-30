'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8');
const code=source('slot-program');

// Run the serialized production functions with a tiny film host. No asset
// bundle, road history or user storage is needed to exercise these guards.
function host(){
 const ids=[],input=kind=>(draw)=>({...draw,kind});
 const panel74={launch(i){ids.push(i);return true}};
 const device={panel74,challenge:{ready:()=>true,afterBonus:()=>false}};
 const ctx={window:{GameDevice44:device,TNSix:{create:()=>({next:input('cast')})}},
   record(){},board24(){},rescue:()=>ctx.pool,pool:{},cooldown34:1,run:{},roundBusy:false,paused:false,
   heroStep:0,mainHero:null,manual:false,chosen33:()=>ctx.mainHero?.id,cast34:input('stand'),
   special37:input('guest'),nextVerse36(){},C33:{look(){}},wallet:{get:()=>({equipped:-1})},
   A:{build:(_,draw)=>input('battle')(draw)},Mirror36:{plan:input('mirror')},
   Osaka:{story:[{name:'夜間配車',location:'駅前'}]},
   Dispatch32:{plan:(ride,draw)=>({...draw,ep:0,kind:'taxi',ride})}};
 const fns=code.slice(code.indexOf('function bag('),code.indexOf('function modePicker('));
 return {ctx,device,ids,...vm.runInNewContext(fns+';programme(bag)',ctx)}
}

test('Intermissions run once after settlement only and all three games rotate',()=>{
 const h=host(),c=h.ctx;
 const m={result:true,canNext:true,plan:{}};
 for(const obj of [c,h.device,c.run,m,m.plan]){
   for(const key of obj===c?['paused','roundBusy']:obj===h.device?['menuOpen','town']:obj===c.run?['practice']:
        obj===m?['result','canNext']:['cab74','lesson25']){
     const prior=obj[key];obj[key]=obj!==m;
     for(let i=0;i<8;i++)assert.equal(h.interlude(m),false);
     obj[key]=prior
   }
 }
 for(let n=0;n<180;n++){
   c.run={};h.interlude(m);
   assert.equal(h.interlude(m),false,'duplicate delivery on the same spin')
 }
 assert(h.ids.length>=45);
 for(let i=0;i<h.ids.length-2;i+=3)assert.deepEqual(h.ids.slice(i,i+3).sort(),[1,2,3]);
 assert(h.ids.every((id,i)=>id!==h.ids[i-1]))
});

test('All six show families use an untouched draw and keep lead pairs and rescue windows intact',()=>{
 const h=host(),c=h.ctx;
 const miss=Object.freeze({role:'miss',i:14,live25:true});
 assert.equal(h.next(miss),null);
 for(const reserved of [{again:true},{left:2}]){
   c.pool=reserved;
   assert.equal(h.next(miss),null)
 }
 c.pool={};
 assert.equal(h.next({...miss,cab74:'hot'}),null);
 const shows=[],rides=[];
 for(let i=0;i<160;i++){
   const p=h.next(miss);
   if(!p)continue;
   assert.equal(p.role,miss.role);assert.equal(p.i,miss.i);assert.equal(p.live25,true);
   shows.push(p.kind);
   if(p.kind==='taxi'){rides.push(p.ride);assert.equal(p.program32.hint,'駅前')}
 }
 assert.deepEqual(shows.slice(0,6).sort(),['battle','cast','guest','mirror','stand','taxi']);
 assert.deepEqual(rides.slice(0,6).sort(),[0,1,2,3,4,5]);
 for(const role of ['bell','replay'])for(let i=0;i<100;i++)assert.notEqual(h.next({role})?.kind,'stand');
 for(const id of 'dskajp'){
   c.mainHero={id};c.heroStep=1;
   for(let n=0;n<15;n++)assert.equal(h.next(miss),null);
   c.heroStep=2;
   for(let n=0;n<50;n++){
     const p=h.next(miss);
     assert.notEqual(p?.kind,'cast');
     if(id==='p')assert.notEqual(p?.kind,'stand')
   }
 }
});

test('Only six leads and the full cast are selectable, with no media or photo menu',()=>{
 const cast=[...'dskajp'].map(id=>({id})),calls=[];
 const ctx={Leads:{cast,byId:key=>cast.find(x=>x.id===key)},art(){},svg(){},manual:false,
   roundBusy:false,mainHero:cast[1],close(){},playHero:x=>calls.push(x),
   dialog(t,s,fn){ctx.s=s;ctx.fn=fn}};
 const menu=code.slice(code.indexOf('function modePicker('),code.indexOf('const file='));
 vm.runInNewContext(menu+';modePicker()',ctx);
 const keys=Array.from(ctx.s.matchAll(/data-act="(\w+)"/g),m=>m[1]);
 assert.deepEqual(keys,['all',...'dskajp']);
 ctx.fn('photo');ctx.fn('s');ctx.fn('j');ctx.fn('all');
 assert.deepEqual(calls,[cast[4],null])
});

function game(id,demo){
 const root={TNCabStreet:()=>({}),GameDevice44:{challenge:{unified:true,demo:()=>demo}}};
 vm.runInNewContext(source('cab-games'),{window:root});
 const results=[],g=root.TNCabGames(root,{random:()=>.2,finish:ans=>results.push(ans.result)});
 assert(g.choose(id));
 return {g,results}
}
for(const id of [1,2,3])test('Challenge '+id+' runs hands-free in demo, skips in manual, freezes in town',()=>{
 const {g,results}=game(id,true);
 g.step(4.95);assert.equal(g.read().phase,'intro');
 g.suspendForTown(true);g.suspendForTown(true);g.step(90);
 assert.equal(g.read().phase,'intro');assert.equal(g.start(),false);
 g.suspendForTown(false);g.step(.1);assert.equal(g.read().phase,'approach');
 g.suspendForTown(true);g.step(90);assert.equal(g.read().phase,'approach');
 g.suspendForTown(false);g.step(90);g.close();
 assert.deepEqual(results,[id===2?'hot':'win']);
 const manual=game(id,false);
 manual.g.step(6.9);assert.equal(manual.g.read().phase,'intro');
 manual.g.step(.2);manual.g.close();
 assert.deepEqual(manual.results,['cancel'])
});

test('A player taking over stops demonstration input and can miss the next cue',()=>{
 const {g,results}=game(3,true);
 g.step(7.25);
 assert.equal(g.read().phase,'judge');
 assert(g.input(g.read().dir));g.step(90);
 assert.deepEqual(results,['miss'])
});
