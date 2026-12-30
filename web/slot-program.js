// Serialized into the verified illustrated player by slot-data.js. Install
// against its in-memory sources only. Leave signed bytes and saves intact.
window.TNSlotProgram=async function slotProgram(files){
 'use strict';
 // Draw without replacement. Two identical shows cannot meet across bags.
 function bag(list){
   let left=[],last;
   return ()=>{
     if(!left.length){
       left=list.slice();
       for(let i=left.length-1;i>0;i--){
         const k=Math.floor(Math.random()*(i+1));
         [left[k],left[i]]=[left[i],left[k]];
       }
       const i=left.length-1;
       if(left[i]===last)[left[i],left[0]]=[left[0],left[i]];
     }
     return last=left.pop()
   }
 }
 // Run inside the film's own closure, alongside the original clock. Shows
 // borrow an unopened draw, never a preview, a guaranteed bonus or a verdict.
 function programme(bag){
   const group=bag(['cast','taxi','battle','stand','guest','mirror']),
     solo=bag(['taxi','battle','stand','guest','mirror']),
     pickup=bag([0,1,2,3,4,5]),challenge=bag([1,2,3]);
   const six=window.TNSix.create(window,record);
   const mirror=draw=>Mirror36.plan(draw,C33.look(wallet.get(),'k'),{quote:nextVerse36()});
   function next(draw){
     if(draw.cab74||rescue().again||rescue().left)return null;
     if(cooldown34>0){cooldown34--;return null}
     if(mainHero&&heroStep%2)return null;
     cooldown34=1+Math.floor(Math.random()*2);
     const kind=mainHero?solo():group();
     if(kind==='battle'){
       const p=A.build(board24(),draw),card=manual?wallet.get().equipped:-1;
       if(card>=0&&card===p.i&&p.role!=='miss'){p.card24=card;CelBank.thumb(card)}
       return p
     }
     if(kind==='taxi'){
       // The old stand-alone duel expects a preselected star. A dispatch
       // needs both destinations and chooses its lead after the decision.
       const id=pickup(),p=Dispatch32.plan(id,draw),shot=Osaka.story[p.ep];
       p.program32={id:'t'+id,kind:'taxi',at:0,count:1,title:shot.name,label:'夜間配車',hint:shot.location};
       return p
     }
     if(kind==='mirror')return mirror(draw);
     // The long fare supports only a win or a miss, never a bell/replay.
     if(kind==='stand'&&chosen33()!=='p'&&['miss','eye','seven'].includes(draw.role))return cast34(draw);
     if(kind==='cast')return six.next(draw,(id,take,roll)=>take==='mirror'?mirror(roll):
       Gold37.plan(roll,take,C33.look(wallet.get(),id)));
     return special37(draw)
   }
   let previous,remain=1+Math.floor(Math.random()*3);
   function interlude(m){
     const d=window.GameDevice44,panel=d.panel74;
     if(!run||previous===run||!m.result||!m.canNext||run.practice||roundBusy||
        !panel||d.menuOpen||d.town||paused||!d.challenge.ready()||d.challenge.afterBonus()||
        m.plan.cab74||m.plan.lesson25)return false;
     previous=run;
     if(--remain>0)return false;
     remain=2+Math.floor(Math.random()*3);
     return panel.launch(challenge())
   }
   return {next,interlude,six}
 }
 function modePicker(){
   if(roundBusy||manual&&active()&&!run?.practice)return toast('回転が終わってから主役を切り替えられます');
   const list=Leads.cast.map(h=>{
     const on=mainHero===h;
     return '<div class="leadRow" style="--tint:'+h.color+'"><button class="leadPick" data-act="'+h.id+'" aria-pressed="'+on+'">'+
       art(24+h.start,h.id)+'<span><strong>'+h.name+'モード</strong><b>'+h.title+'</b><small>'+h.bio+'</small></span>'+
       (on?svg('check'):'<i aria-hidden="true"></i>')+'</button></div>'
   }).join('');
   dialog('主役を選ぶ','<div class="leadMenu"><p>本編の合間に、配車・対決・特別編・乗務チャレンジがランダムで登場します。</p>'+
     '<button class="leadPick" data-act="all" aria-pressed="'+!mainHero+'"><strong>全員モード</strong>'+
     (!mainHero?svg('check'):'')+'</button>'+list+'</div>',key=>{
     const h=key==='all'?null:Leads.byId(key);
     if((!h&&key!=='all')||h===mainHero)return close();
     playHero(h)
   })
 }
 const file=files.get('game.js');
 if(!file)return false;
 let src=await file.text();
 if(src.includes('const unified040='))return true;
 if(!src.includes('function resume040()')||!src.includes('const road74='))return false;
 function change(from,to){
   const before=src;
   src=src.replace(from,()=>to);
   if(before===src)throw Error('イラスト版の演出切替を確認できません')
 }
 change(/function insert34\(draw\)\{[\s\S]*?\n\}/,
   'const unified040=('+programme.toString()+')('+bag.toString()+');\nfunction insert34(draw){return unified040.next(draw)}');
 change('device.challenge={','device.challenge={unified:true,demo:()=>!manual,');
 // Keep the horn reach cue. Its old invitation button is no longer needed.
 change(/if\(!m.result\|\|seen===run\)return;[\s\S]*?(?=\n     \}\n     return \{draw,pending,stage,update\})/,
   'if(m.result&&run.horn74){panel.clearOffer();run.horn74=false}');
 change('if(!manual&&m.canNext&&m.plan.lesson25','if(unified040.interlude(m))return;\n if(!manual&&m.canNext&&m.plan.lesson25');
 change('if(isFinishing(m))return;', 'if(isFinishing(m)||unified040.interlude(m))return;');
 change('function foreground(){return ', 'function foreground(){return !window.GameDevice44.town&&');
 change('mix32?.choose(p,value);','if(p.cast56)unified040.six.choose(p,value);else mix32?.choose(p,value);');
 change('if(p.program32)mix32?.finish(p);','if(p.cast56)unified040.six.finish(p);else if(p.program32)mix32?.finish(p);');
 change(/function modePicker\(\)\{[\s\S]*?\n\}/,modePicker.toString());
 change("h?h.name+'モード':'主役切替'", "h?h.name+'モード':'全員モード'");
 change('mix32=null;mainHero=h||null;cab23=false;', 'mix32=null;mainHero=h||null;cab23=false;cooldown34=1;');
 change('selectHero(h);seq=0;paused=false;', 'selectHero(h);if(!h)resume040();else if(!part)resumeLead040(h);paused=false;');
 change("bannerAction=restart32;return", "bannerAction=modePicker;return");
 change("restartIcon32+'初めから", "restartIcon32+'主役切替");
 change("$('book25').hidden=!narrative&&!variety;", "$('book25').hidden=!narrative;");
 // Explicit lead choices persist, independent of costume ownership.
 change('if(saved&&C33.active(wallet.get())&&Leads.byId(saved))','if(saved&&Leads.byId(saved))');
 change('function boot32(){',`function resumeLead040(h){
 const n=Number(record('next33.'+h.id));
 if(!Number.isInteger(n)||n<1||n>=Leads.episodes)return;
 const state=played(h.id,n-1);
 if(state){heroStep=n;routeMemory=state;tour=Leads.endIndex(state)}
}
function boot32(){`);
 change('clear();resetPath();manual=hand;', 'clear();resetPath();if(mainHero)resumeLead040(mainHero);manual=hand;');
 change("if(C33.active(wallet.get()))record('next33.'+mainHero.id,heroStep);", '');
 change('if(p.serial25){seq=', "if(p.hero&&!p.program32&&mainHero?.id===p.hero){record('visit.'+p.hero+'.'+p.part,JSON.stringify(routeMemory));record('next33.'+p.hero,heroStep)}\n   if(p.serial25){seq=");
 src=src.replace('着せ替えとドライブ</h3><p>画面を左右にスワイプするか、上のタブを押して切り替えます。','着せ替え</h3><p>メニューの「着せ替え」からガチャや装備を選べます。')
   .replace('ドライブ中はスロットを休みます。','')
   .replace('「通常」ではリール','対決ではリール')
   .replace('手動では1ゲームで1話進みます。','合間に配車や対決が入ります。')
   .replace(/主役・自動・手動を切り替えると[^<]+/,'全員モードと各主役の物語は、直前に完了した話の続きから再開します。')
   .replace(/「本編」または「演出一覧」で[^<]+/,'特別編は本編の合間にランダムで登場します。')
   .replace(/「本編」でおまかせと初めからを[^<]+/,'')
   .replace(/<h3>演出一覧<\/h3><p>[^<]+/,'<h3>乗務チャレンジ</h3><p>3種類のチャレンジがランダムで登場します。自動では5秒後に実演を開始。手動では「挑戦開始」で参加し、7秒間操作がなければスキップします。');
 const html=files.get('game.html'),garage=files.get('garage33.js');
 const style='<style>#cab23,#regular,#scene,#modes33 [data-action="page-4"],#rooms33 [data-action="cruise"]{display:none!important}#modes33{grid-template-columns:repeat(4,1fr)}.saveLine33{grid-template-columns:1fr 2fr}.leadMenu>[data-act="all"]{width:100%;padding:12px;color:#ffe5a9;background:#42282b;border-radius:10px;margin-bottom:8px}</style>';
 if(html)files.set('game.html',new Blob([(await html.text()).replace('</head>',style+'</head>')],{type:html.type}));
 if(garage)files.set('garage33.js',new Blob([(await garage.text())
   .replace('if(page===n||locked','if(n===4||root.GameDevice44?.menuOpen||root.GameDevice44?.town||page===n||locked')
   .replace('if(host.dialog()||root.Prologue32.active','if(!page||host.dialog()||root.Prologue32.active')],{type:garage.type}));
 files.set('game.js',new Blob([src],{type:file.type}));
 return true
};
