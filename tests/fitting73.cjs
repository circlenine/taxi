'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:fs').readFileSync(__dirname+'/../web/wardrobe66.js','utf8');
function outfit(hero,eyes=0){
 const colors=Object.fromEntries(['hat','eyes','mask','coat','kagune'].map(k=>[k,'#112233']));
 return {hero,eyes,hat:0,mask:0,coat:0,kagune:0,colors}
}
function setup(){
 const drawn=[],saved=outfit('p',1);
 const ctx={save(){},restore(){},rect(){},beginPath(){},clip(){},translate(){},rotate(){},scale(){},
   drawImage(image){drawn.push(image)}};
 const document={createElement:()=>({style:{},getContext:()=>ctx})};
 const root={Movie33:{find:id=>id==='p'?saved:null},Closet33:{look:(_,id)=>outfit(id)},Avatar33:{gear(){}}};
 vm.runInNewContext(source,{window:root,document});
 const wear=root.TNWear=root.TNWardrobe66(root);
 return {root,ctx,drawn,wear,saved}
}
test('試着の色、装備、人物を変えても確定済みの衣装と画像は変わらない',()=>{
 const {ctx,drawn,wear,saved}=setup(),draft=outfit('p',3);
 const draw=(id,previewLook)=>wear.tracked(ctx,id,50,60,45,0,{previewLook});
 const original=wear.look('p');
 assert.equal(draw('p'),true);
 assert.equal(draw('p',draft),true);
 assert.notEqual(drawn[0],drawn[1]);
 assert.equal(draw('p',draft),true);
 assert.equal(drawn[1],drawn[2]);
 draft.colors.eyes='#abcdef';
 assert.equal(draw('p',draft),true);
 assert.notEqual(drawn[2],drawn[3]);
 assert.equal(draw('d',draft),false);
 draft.hero='d';
 assert.equal(draw('d',draft),true);
 assert.notEqual(drawn[3],drawn[4]);
 assert.equal(draw('p',outfit('p')),false);
 assert.equal(wear.look('p'),original);
 assert.equal(draw('p'),true);
 assert.equal(drawn.length,6);
 assert.equal(drawn[0],drawn[5]);
 assert.deepEqual(saved,outfit('p',1))
});
test('動作用素材の読込後に6人の選択ボタンだけを一度更新する',()=>{
 const {root,wear}=setup(),painted=[],buttons=[];
 let ready=false;
 root.TNCut66={fullMotion:()=>ready,portrait(c,id,w,h,t){
   if(ready)painted.push([id,w,h,t]);
   return ready
 }};
 const container={querySelectorAll:()=>[...'dskajpw'].map(id=>({
   dataset:{action:'hero-'+id},querySelector:()=>({style:{},replaceChildren(){buttons.push(id)}})
 }))};
 wear.portraits(container);
 assert.equal(buttons.length,0);
 ready=true;
 wear.refreshPortraits(container);
 wear.refreshPortraits(container);
 assert.deepEqual(buttons,[...'dskajp']);
 assert.deepEqual(painted,buttons.map(id=>[id,156,156,0]))
});
test('鏡だけが試着データを渡し、音声収録と主役選択は確定した姿を描く',()=>{
 const {root,wear,ctx}=setup(),calls=[],draft=outfit('a',3);
 root.TNCut66={portrait(...args){calls.push(args);return true}};
 const run=(code,name)=>vm.runInNewContext(wear.patch(code,name),{root,window:root,$:()=>null,c:ctx,draft,actor:'a',w:320,h:256,t:1});
 run('root.Avatar33.draw(c,draft,1,2,3,t,{power:1});','garage33.js');
 run('const idx=0;if(idx===0)root.Avatar33.draw(c,C.look(state(),actor),1,2,3,t);','studio35.js');
 run("function illustration(c,i,time,w,h,actor){return false} illustration(c,0,t,w,h,actor);illustration(c,0,t,w,h,'other')",'game.js');
 const args=[ctx,'a',320,256,1];
 assert.deepEqual(calls,[[...args,draft],args,args])
});
