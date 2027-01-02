// Private screenings use the same in-memory, verified clips as the bulletin.
// The cast index is local to this feature. No profile or ride information is used.
(function(w){
'use strict';
const names={call:'無線連絡',fight:'アクション',odd:'変なポーズ',pose:'決めポーズ',play:'珍ポーズ'};
const stories=[
 {name:'深夜の決闘',cuts:['call','fight','fight','odd'],
  lines:['勝負の時間や。','先手、もらった！','こっちもいくで！','参りました。']},
 {name:'笑ったら負け',cuts:['odd','call','odd','odd'],
  lines:['笑ったら負けな。','その顔、反則やろ。','まだ奥の手がある。','あかん、もう無理！']},
 {name:'必殺技の特訓',cuts:['fight','odd','call','fight'],
  lines:['まずは見本や！','こうですか、師匠？','いや、拳を前に！','できた！']}
];
const replies=[
 ['空車拳、いくで！','まだ手ぇ残ってるで。','一発で決めたる！'],
 ['先に動いたら勝ちや！','ほな、次これな。','これで合ってる？'],
 ['ネクタイは狙うなよ。','真顔のほうが得意や。','襟まで決まった。'],
 ['受けて立つやに！','笑顔はタダやに。','手加減なしやに！'],
 ['帽子、飛ばすなよ。','もう一回やるけぇ。','これが必殺じゃ！'],
 ['長野仕込みやでっせ。','顔の筋肉、限界ずら。','夢にまで見た技ずら！'],
 ['眼鏡は外しません。','両目、全開です。','ピント合いました！']
];
function plan(lead,partner,suit,type){
 const all=w.TNAirStage.members;
 if(!all[lead]||!all[partner]||lead===partner||!['duty','casual'].includes(suit))return [];
 const story=stories[type];
 const cues=story?story.cuts:[type];
 if(!cues.every(c=>w.TNAirStage.cues.includes(c)))return [];
 return cues.map((cue,i)=>{
   const who=all[i%2?partner:lead];
   const accent=type===0?1:type===1?2:3;
   return {key:[who.key,suit,cue].join('-'),name:who.name,
     text:story?(accent===i?replies[who.id][type]:story.lines[i]):names[cue]}
 })
}
function create(dialog,film,allowed){
 const api=w.TNAirStage,open=dialog.querySelector('.air-films');
 if(!film||!api?.members?.length||!['call','fight','odd'].every(k=>api.cues.includes(k)))return null;
 const pane=document.createElement('div'),detail=dialog.querySelector('.air-detail');
 pane.className='air-theatre';pane.hidden=true;
 pane.innerHTML=`
   <div class="air-theatre-head"><b>7人の映像</b><button type="button" class="air-done">閉じる</button></div>
   <div class="air-frame"><div aria-hidden="true"></div><span role="status"></span>
     <button type="button" class="air-again" hidden>動画を再生</button></div>
   <div class="air-caption"><b></b> <span></span></div>
   <label>主役<select class="air-lead"></select></label>
   <label>衣装<select class="air-suit"><option value="duty">乗務服</option><option value="casual">私服</option></select></label>
   <label>場面<select class="air-script"></select></label>
   <label>相手<select class="air-partner"></select></label>
   <button type="button" class="air-back">通知の詳細へ</button>
   <button type="button" class="air-shuffle">次の掛け合い ›</button>`;
 dialog.appendChild(pane);
 const $=q=>pane.querySelector(q),lead=$('.air-lead'),partner=$('.air-partner'),suit=$('.air-suit'),type=$('.air-script');
 const again=$('.air-again'),info=$('.air-frame span');
 const frame=$('.air-frame'),screen=$('.air-frame div');
 for(const m of api.members)lead.add(new Option(m.name,m.id));
 stories.forEach((s,i)=>type.add(new Option(s.name,i)));
 for(const k of api.cues)if(names[k])type.add(new Option(names[k],k));
 function resetPartner(id){
   partner.replaceChildren();
   for(const m of api.members)if(m.id!==+lead.value)partner.add(new Option(m.name,m.id));
   if(+lead.value!==id&&api.members[id])partner.value=String(id)
 }
 let list=[],deck=[],previous='',suspended=false;
 const active=()=>!pane.hidden&&dialog.open&&allowed();
 const stage=api.create(screen,(on,tag,reason,outfit,n)=>{
   frame.toggleAttribute('data-running',!!on);
   again.hidden=!['tap','failed','retry'].includes(reason);
   info.hidden=!!on||!again.hidden;
   info.textContent=({denied:'閲覧権限を確認できません',unsupported:'この端末では再生できません',unavailable:'動画がありません'})[reason]||'読み込み中…';
   if(!on)return;
   const shot=list[n%list.length];
   $('.air-caption b').textContent=shot.name;
   $('.air-caption span').textContent=shot.text
 },film,active);
 function start(){
   if(!active())return;
   suspended=false;
   stage.stop();
   const kind=/^\d+$/.test(type.value)?Number(type.value):type.value;
   partner.disabled=typeof kind!=='number';
   partner.parentElement.hidden=partner.disabled;
   list=plan(+lead.value,+partner.value,suit.value,kind);
   previous=[lead.value,partner.value,suit.value,type.value].join('/');
   $('.air-caption b').textContent=$('.air-caption span').textContent='';
   stage.play(api.members[+lead.value],list.map(s=>s.key))
 }
 function shuffle(){
   if(!deck.length){
     for(const a of api.members)for(const b of api.members)if(a!==b)
       for(const o of ['duty','casual'])stories.forEach((_,i)=>deck.push([a.id,b.id,o,i]));
     for(let i=deck.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]
     }
   }
   if(deck.length>1&&deck.at(-1).join('/')===previous)deck.unshift(deck.pop());
   const [a,b,o,i]=deck.pop();
   lead.value=a;resetPartner(b);suit.value=o;type.value=i;start()
 }
 function close(){
   if(pane.hidden)return;
   stage.stop();pane.hidden=true;detail.hidden=false;dialog.scrollTop=0
 }
 for(const x of [lead,partner,suit,type])x.onchange=()=>{
   if(x===lead)resetPartner(+partner.value);
   start()
 };
 again.onclick=()=>{if(active())stage.retry()};
 $('.air-shuffle').onclick=shuffle;
 $('.air-done').onclick=()=>dialog.close();
 $('.air-back').onclick=()=>{close();open.focus()};
 open.hidden=false;
 return {show(id){
   if(!dialog.open||!allowed()||!api.members[id])return;
   lead.value=id;resetPartner((id+1)%api.members.length);
   detail.hidden=true;pane.hidden=false;dialog.scrollTop=0;start()
 },close,refresh:stage.refresh,update(){
   if(pane.hidden)return;
   if(!active()){suspended=true;stage.stop()}else if(suspended)start()
 },get visible(){return !pane.hidden}}
}
w.TNAirReel=Object.freeze({create,plan});
})(window);
