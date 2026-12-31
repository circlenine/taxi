// Visitors belong to one player's plaza. Only compact game state is saved.
// No identity, real balances, posts, or other players' progress is used.
(function(w){
 'use strict';
 const names={punch:'けんか屋',sick:'千鳥足の客',cop:'おまわりさん',lady:'夜の街のお姉さん',
   grandpa:'困ったおじいさん',grandma:'困ったおばあさん',cat:'路地裏の猫',chef:'屋台の大将',
   mage:'旅の魔法使い',courier:'自転車の配達員',musician:'橋の上の歌手',angler:'川辺の釣り人'};
 const rare=k=>['lady','grandpa','grandma'].includes(k);
 const enemy=k=>k==='punch'||k==='sick';
 const clamp=(n,max,init=0)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):init;
 const period=18,neutral=['cat','mage','angler','chef','courier','musician'];
 function clean(raw){
   const x=raw||{};
   return {hp:clamp(x.hp,100,100),mp:clamp(x.mp,100,100),jail:clamp(x.jail,3),seed:clamp(x.seed,0x7fffffff),
     age:Number.isFinite(x.age)&&x.age>=0&&x.age<1e8?x.age:0,used:clamp(x.used,7),hit:clamp(x.hit,7)}
 }
 // One independent rotation, three companions at a time. Advancing time in
 // other areas, in menus or while the app is hidden cannot inflict damage.
 function roster(seed,id){
   if(id<3)return neutral[(seed+id)%neutral.length];
   const n=id-3,block=Math.floor(n/3);
   if(n%3===0)return ['punch','sick','cop'][(block+seed)%3];
   if(n%3===2&&(block+seed)%3===0)return ['grandpa','lady','grandma'][(Math.floor((block+seed)/3)+seed)%3];
   let x=Math.imul(seed+block+17,0x9e3779b1)>>>0;
   x=(x^(x>>>16))>>>0;
   return neutral[(x%6+n%3)%6]
 }
 function create(s,ui,shadow){
   const q=s.street=clean(s.street);
   if(!q.seed)q.seed=1+(Date.now()%2147483646);
   const visitors=[],hero=()=>s.people[s.selected],has=(v,key)=>!!(q[key]&(1<<v.slot));
   let portrait=null,serial=0,flair=null;
   const locked=()=>q.jail>0;
   function spendMP(){
     if(q.mp<15||locked())return false;
     q.mp-=15;return true
   }
   const stats={get hp(){return q.hp},get mp(){return q.mp},cast(){
     if(!spendMP())return false;
     ui.persist();return true
   }};
   const line=()=> 'HP '+q.hp+'　MP '+q.mp;
   function heal(kind){
     const k=kind==='food'?'hp':kind==='water'?'mp':null;
     if(!k)return '';
     const gain=Math.min(100-q[k],40);
     q[k]+=gain;
     return gain?k.toUpperCase()+' ＋'+gain:''
   }
   function visitorsAt(){
     const first=Math.floor(q.age/period);
     for(let slot=0;slot<3;slot++){
       const id=first+(slot-first%3+3)%3;
       if(visitors[slot]?.id===id)continue;
       const kind=roster(q.seed,id),x=[62,184,306][slot];
       visitors[slot]={slot,id,kind,x,y:203,dir:1,walk:false,phase:'idle',home:x}
     }
   }
   visitorsAt();
   const waiting=v=>visitors[v.slot]===v&&!has(v,'used');
   function consume(v){q.used|=1<<v.slot}
   function cancel(){serial++;portrait=null}
   function button(id,label,fn){
     const owner=serial;
     return ui.button(id,label,()=>{if(owner===serial&&ui.alive())fn()})
   }
   function modal(title,...items){
     ui.modal(title,...items.filter(Boolean))
   }
   function done(msg){
     cancel();ui.close();ui.persist(msg)
   }
   function banner(kind,phase='idle'){
     const canvas=ui.picture(288,84,()=>{});
     const c=canvas.getContext('2d');
     const draw=t=>{
       if(kind==='heart'||kind==='jail')return w.TNLocals.scene(c,kind,t,kind==='jail'?Math.max(0,q.jail-1):0);
       c.fillStyle='#142138';c.fillRect(0,0,288,84);
       for(let i=0;i<18;i++){
         c.fillStyle=i%2?'#445174':'#2b4564';const height=16+(i*73%24);
         c.fillRect(i*16,66-height,15,height);
         c.fillStyle='#ffc56a';c.fillRect(i*16+3,69-height,3,3)
       }
       c.fillStyle='#20304b';c.fillRect(0,66,288,18);
       c.save();c.translate(144,74);c.scale(2,2);
       w.TNLocals.draw(c,{kind,phase,x:0,y:0,walk:false,dir:1},t);c.restore()
     };
     draw(0);portrait=draw;
     return canvas
   }
   function jail(hint=''){
     if(!locked())return;
     cancel();
     const n=q.jail,stage=['落とし物の整理','食堂のお手伝い','仲直りの手紙'][n-1];
     const count=3+(q.seed%5),plus=2+(q.seed%3);
     const choices=n===1?['財布','忘れた傘','落とした鍵']:n===2?[count+plus-1,count+plus,count+plus+2].map(x=>x+'食'):['ごめんね','知らないよ','人のせいだ'];
     const answer=[2,1,0][n-1];
     const prompt=n===1?'３つの中から、扉を開ける道具を届けよう。':n===2?'先に'+count+'人、あとから'+plus+'人。１人１食ずつ、全部で何食用意する？':'迷惑をかけた仲間に、自分から謝ろう。どの言葉を送る？';
     const low=shadow.lowest();
     const option=i=>button('jail'+i,choices[i],()=>{
       if(i!==answer)return jail('惜しい！　もう一度考えよう。');
       if(n<3){q.jail++;ui.persist();return jail('クリア！　次の課題に挑戦しよう。')}
       shadow.fixBonds();q.jail=0;
       done('出所！　マイナスの仲良し度を０に戻しました')
     });
     const start=(q.seed+n)%3;
     modal('刑務所　帰還クエスト '+n+' / 3',banner('jail'),
       ui.text(hint||'検問で'+(w.TNTown.names[low.i]||'仲間')+'との仲良し度が '+low.bond+'。３つの課題で地上に戻ろう！'),
       ui.text(stage+'　'+prompt),ui.row(...[0,1,2].map(i=>option((i+start)%3))))
   }
   function inspect(v){
     if(!waiting(v))return;
     consume(v);
     if(shadow.lowest().bond<0){
       q.jail=1;ui.persist();jail()
     }else done('検問クリア！　みんなとの仲良し度は０以上です')
   }
   function cast(v){
     if(!waiting(v)||!enemy(v.kind)||!spendMP())return;
     consume(v);v.phase='hurt';v.anim=1;
     flair={v,span:1};s.coins+=6;
     done('雷撃で撃退！　MP −15　街コイン ＋6')
   }
   function interact(v){
     if(locked())return jail();
     if(!waiting(v))return;
     const k=v.kind;
     cancel();
     if(k==='cop')return inspect(v);
     const title=(rare(k)?'★ レア　':'')+names[k];
     const reply=(prompt,yes,no='いいえ')=>modal(title,banner(k),ui.text(prompt),
       ui.row(button('no',no,()=>done('またね！')),button('yes','はい',()=>{if(waiting(v))yes()})));
     if(k==='lady')return reply('「パフパフする？」　HP・MPが全快して、トイレもすっきり！',()=>{
       consume(v);q.hp=q.mp=100;hero().toilet=0;
       cancel();ui.persist();
       modal('★　パフパフ！',banner('heart'),ui.text('HP 100　MP 100　便意 0％'),
         button('happy','広場へ戻る',()=>done('すっきり全回復！')))
     });
     if(k==='grandpa'||k==='grandma')return reply((k==='grandpa'?'「駅までの道が分からんのじゃ…」':'「荷物が重くてねえ…」')+'　助けますか？',()=>{
       consume(v);shadow.boost(35);v.phase='happy';v.anim=2;
       done('ありがとう！　みんなとの仲良し度 ＋35（上限100）')
     });
     if(enemy(k)){
       const desc=k==='punch'?'突然のパンチでHPが減る。ごはんで回復！':'急に吐かれるとMPが減る。お水で回復！';
       const fire=button('lightning','雷撃　15 MP',()=>cast(v));fire.disabled=q.mp<15;
       return modal(title,banner(k,'warn'),ui.text((has(v,'hit')?'反撃のチャンス！　':'先手を取ろう！　')+desc),
         ui.text(line()+(fire.disabled?'　お水でMPを補給しよう。':'')),
         ui.row(button('dodge','離れる',()=>{consume(v);done('うまく離れた！')}),fire))
     }
     const offers={
       cat:['猫と遊ぶ',()=>{shadow.boost(3);return 'みんなと仲良し ＋3'}],
       chef:['おにぎりをもらう',()=>{hero().food=100;q.hp=100;return 'お腹いっぱい！　HP全回復'}],
       mage:['魔力をもらう',()=>{q.mp=100;return 'MP全回復！　草むらでも雷撃を使えるよ'}],
       courier:['荷物を仕分ける',()=>{s.coins+=8;return 'お礼に街コイン ＋8'}],
       musician:['一曲聴く',()=>{q.hp=Math.min(100,q.hp+15);q.mp=Math.min(100,q.mp+15);return '音楽で元気に！　HP・MPが回復'}],
       angler:['釣りを教わる',()=>{s.lures=Math.min(3,s.lures+1);return '釣りエサをもらった！　現在 '+s.lures+' / 3'}]
     };
     const [label,reward]=offers[k];
     modal(title,banner(k),ui.text(line()),button('chat',label,()=>{if(!waiting(v))return;consume(v);done(reward())}))
   }
   function list(){
     if(locked())return jail();
     cancel();
     modal('広場の人たち',ui.text(w.TNTown.names[s.selected]+'　'+line()),
       ui.text('ごはんでHP、お水でMPが40回復。雷撃は１回15 MP。検問では全員との仲良し度を０以上に保とう。'),
       ...visitors.map(v=>{
         const b=button('local'+v.slot,(rare(v.kind)?'★ ':'')+names[v.kind]+(waiting(v)?'　話しかける':'　また今度'),()=>interact(v));
         b.disabled=!waiting(v);return b
       }))
   }
   // Passers-by keep to the gaps between the crew. A small preference for
   // the previous lane avoids jitter as two people pass one another.
   function lane(v){
     const goal=v.home+Math.sin(q.age*.38+v.id)*32;
     let best=Infinity,x=v.home;
     const crowd=s.people.map((p,i)=>s.remote?.[i]||p);
     for(let a=Math.max(15,v.home-52);a<=Math.min(369,v.home+52);a+=2){
       let score=Math.abs(a-goal)+Math.min(9,Math.abs(a-v.x)*.55);
       for(const p of crowd)if(p&&!p.below&&(!p.area||p.area==='home'))
         score+=Math.max(0,25-Math.abs(a-p.x))*5;
       if(score<best){best=score;x=a}
     }
     return x
   }
   function advance(dt){
     if(locked()||s.area!=='home'||!ui.free())return;
     const before=Math.floor(q.age/period);q.age+=dt;
     if(before!==Math.floor(q.age/period)){
       const bit=1<<(before%3);q.used&=~bit;q.hit&=~bit;visitorsAt()
     }
     const p=hero();
     if(flair&&(flair.span-=dt)<=0)flair=null;
     for(const v of visitors){
       const elapsed=q.age-(v.id-2)*period;
       const armed=waiting(v)&&(enemy(v.kind)||v.kind==='cop')&&!has(v,'hit');
       const aim=armed&&elapsed>2;
       v.anim=Math.max(0,(v.anim||0)-dt);
       if(v.route===undefined||q.age>=v.route){
         v.route=q.age+.25;v.lane=lane(v)
       }
       const tx=aim?Math.max(16,Math.min(368,p.x+(p.x<194?27:-27))):v.lane;
       const ty=aim?p.y-4:202+Math.cos(q.age*.5+v.id)*3;
       const dx=tx-v.x,dy=ty-v.y,d=Math.hypot(dx,dy),f=d?Math.min(1,(aim?103:21)*dt/d):0;
       if(Math.abs(dx)>.1)v.dir=Math.sign(dx);
       v.walk=d>.6;v.x+=dx*f;v.y+=dy*f;
       if(aim&&d<3)v.dir=p.x<v.x?-1:1;
       if(!v.anim)v.phase=aim?'warn':'idle';
       if(!aim||elapsed<6||Math.hypot(v.x-p.x,v.y-p.y)>42||s.arrived||p.service||p.action||p.destination)continue;
       if(v.kind==='cop'){inspect(v);return}
       q.hit|=1<<v.slot;v.anim=1.5;
       if(v.kind==='punch'){q.hp=Math.max(0,q.hp-25);v.phase='hit';ui.persist('パンチ！　HP −25　ごはんで回復！')}
       else{q.mp=Math.max(0,q.mp-20);v.phase='vomit';ui.persist('吐かれた！　MP −20　お水で回復！')}
     }
   }
   function thunder(c,target,age){
     const x=Math.round(target.x),y=Math.round(target.y)-16;
     const flash=Math.min(1,age*6),edge=Math.round(y*flash);
     c.save();
     const line=(a,b,u,v,width,color)=>{
       c.fillStyle=color;
       const d=Math.max(1,Math.abs(u-a),Math.abs(v-b));
       for(let n=0;n<=d;n+=2){
         const h=b+(v-b)*n/d;
         if(h<=edge)c.fillRect(Math.round(a+(u-a)*n/d)-width,Math.round(h)-width,2*width+1,2*width+1)
       }
     };
     const shift=Math.round(Math.sin(age*30)*6);
     if(age<.68){
       c.globalAlpha=Math.min(1,(.68-age)*4);
       for(const [r,color] of [[5,'#7476fc6a'],[3,'#6160ef'],[2,'#75dfff'],[1,'#ffffed']]){
         const path=[[10,-4],[-18+shift,y*.38],[4+shift,y*.35],[-17+shift,y*.7],[5,y*.64],[0,y]];
         for(let i=1;i<path.length;i++){
           const [a,b]=path[i-1],[u,v]=path[i];
           line(x+a,b,x+u,v,r,color)
         }
         line(x-8,y*.55,x-27+shift,y*.58,Math.max(1,r-2),color);
         line(x-27+shift,y*.58,x-31,y*.76,Math.max(1,r-2),color)
       }
     }
     c.globalAlpha=Math.min(1,(1-age)*3);
     if(flash===1)for(let j=0;j<12;j++){
       const a=j*Math.PI/6,d=8+age*(j%2?24:41),u=Math.cos(a),v=Math.sin(a);
       line(x+d*u,y+Math.min(13,d*v),x+(d+6)*u,y+Math.min(15,(d+6)*v),1,j%2?'#93f7ff':'#ffe46e')
     }
     c.restore()
   }
   function draw(c,t){
     const markers=[];
     for(const v of visitors){
       w.TNLocals.draw(c,v,t);
       const open=waiting(v);
       markers.push({id:v.id,x:Math.round(v.x),y:Math.round(v.y),open});
       if(!open)continue;
       const x=Math.round(v.x),y=Math.round(v.y)-39;
       const rareOne=rare(v.kind),warn=(enemy(v.kind)||v.kind==='cop')&&!has(v,'hit');
       c.fillStyle='#181d32';c.fillRect(x-6,y-5,13,10);c.fillRect(x-4,y+5,3,2);
       c.fillStyle=rareOne?'#ffe279':warn?'#ff965e':'#c2cdc9';
       if(warn){c.fillRect(x-1,y-4,3,5);c.fillRect(x-1,y+2,3,2)}
       else if(rareOne){c.fillRect(x-1,y-4,3,9);c.fillRect(x-4,y-1,9,3);c.fillRect(x-2,y-2,5,5)}
       else for(let i=-1;i<=1;i++)c.fillRect(x-1+i*4,y-1,2,2)
     }
     if(flair)thunder(c,flair.v,1-flair.span);
     return markers
   }
   // The resident shown on the tapped frame can change while a finger
   // is down. Never start a conversation with a replacement sharing a slot.
   function talk(id){
     const v=visitors.find(v=>v.id===id);
     if(!v||!waiting(v)||!ui.free()||locked())return false;
     interact(v);return true
   }
   function tap(x,y){
     const v=visitors.find(v=>waiting(v)&&Math.abs(v.x-x)<=14&&y>=v.y-45&&y<=v.y+3);
     return !!v&&talk(v.id)
   }
   return {stats,locked,jail,advance,tap,talk,draw,cancel,list,heal,line,paint:t=>portrait?.(t)}
 }
 w.TNStreet=Object.freeze({create,clean,roster})
})(window);
