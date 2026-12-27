const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/pon-access.js'),'utf8'),{window});
// The player receives the function alone inside an isolated frame.
const adapt=vm.runInNewContext('('+window.TNPonAccess.toString()+')');
const run=(file,source,scope={})=>vm.runInNewContext(adapt(source,file),scope);

test('P is a valid saved choice and the other drivers keep their own settings',()=>{
 const active=run('closet33.js',`const heroOK=id=>'dskajp'.split('').includes(id);
  id=>id!=='p'&&heroOK(id)?id:null`);
 for(const id of 'dskajp')assert.equal(active(id),id);
 for(const id of [null,undefined,'','x'])assert.equal(active(id),null);
 assert.equal(adapt('sample','engine.js'),'sample');
});

test('the P outfit uses his own six poses and keeps the adjusted K fit',()=>{
 const eyes=run('cast39.js','const eyes={k:[[12,27,0]]}; eyes');
 assert.equal(eyes.p.length,6);
 for(const pose of eyes.p)assert(pose.length===3&&pose.every(Number.isFinite));
 assert.equal(eyes.k[0][1],27);
 const {skin,tailoring,sheet}=run('avatar33.js',`const skin={k:[1,2,3]};
  const tailoring={k:[.86,-3]};
  function sheet(hero){return hero}
  ({skin,tailoring,sheet})`);
 assert.equal(skin.p.length,3);
 assert(tailoring.p[0]>0);
 assert.equal(tailoring.k[1],-3);
 assert.equal(sheet('p'),undefined);
 assert.equal(sheet('j'),'j');
});

test('wardrobe and studio use the same local P badge without replacing K',()=>{
 const html=adapt('<head></head>','game.html');
 assert.match(html,/#crew33 i\.pon33,#people35 i\.pon33/);
 assert.match(html,/@@cast39\/p\.webp@@/);
 assert.doesNotMatch(html,/https?:/);
 const badge=run('garage33.js',`h=>'<i style="background-position:0%"></i>'+h.name`);
 const studio=run('studio35.js',`const group=['d','s','k','a','j'];
  const badge=(id,idx)=>{const photo=idx<0?'guest':'head';return photo};
  ({badge,group})`);
 assert.equal(studio.group.join(''),'dskajp');
 assert.equal(studio.badge('k',3),'head');
 assert.equal(studio.badge('gb',-1),'guest');
 assert.match(studio.badge('p',-1),/pon33/);
 assert.equal(badge({id:'p',name:'P'}),studio.badge('p',-1)+'P');
 assert.doesNotMatch(badge({id:'k',name:'K'}),/pon33/);
});

test('studio and drive use recorded P lines, excluding silent cues and guest lines',()=>{
 const root={};
 root.Speakers35=run('speakers35.js',`const actor=key=>key?.slice(-1);
  function demo(who){return {key:who}}
  Object.freeze({actor,demo})`,{root});
 const shot=(...dub)=>({hero:'p',units:[{dub}]});
 const take=(key,caption)=>({who:'p',key,caption,d:2});
 root.Osaka={cast:{p:'P'},story:[
  shot(take(null,'silent'),take('one_p','first'),take('one_p','first'),take('guest_k','guest')),
  {...shot(),final:true,make:()=>shot(take('two_p','last'))}
 ]};
 assert.equal(root.Speakers35.demo('p').text,'first');
 assert.equal(root.Speakers35.demo('k').key,'k');
 const drive=run('drive33.js',`const utterances={k:['k']},lines={};
  const thought={};
  ({utterances,lines})`,{root});
 assert.deepEqual([...drive.utterances.p],['one_p','two_p']);
 assert.equal(drive.utterances.k[0],'k');
 assert.equal(drive.lines.two_p.line,'last');
 assert.equal(drive.lines.two_p.d,2);
});
