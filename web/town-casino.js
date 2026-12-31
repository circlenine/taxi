// みんなの街 · 遊技場の奥のテーブル。The only synchronized values are
// the deal seed (provided by the host) and one legal move per turn.
(function(w){
 'use strict';
 const games=Object.freeze(['６×６チェス','８枚マージャン','ふたり大富豪']);
 const {round,floor,min,max,abs,sin}=Math;
 const eq=(a,b)=>a-b,rank=i=>floor(i/4),rows=n=>Array.from({length:n},(_,i)=>i);
 function shuffled(n,rng){
   const a=rows(n);
   for(let i=n-1;i>0;i--){
     const j=min(i,max(0,floor(rng()*(i+1))));
     [a[i],a[j]]=[a[j],a[i]]
   }
   return a
 }
 function counts(hand,n){
   const a=Array(n).fill(0);
   for(const t of hand)a[t]++;
   return a
 }
 const FACE=['','歩兵','ナイト','ビショップ','ルーク','クイーン','キング'];
 const VALUE=[0,100,305,320,490,870,0];
 const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]];
 const directions=orth.concat(diag),jump=[[2,1],[-2,1],[2,-1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]];
 const seatOf=p=>p>0?0:p<0?1:null;
 const file=p=>p%6,row=p=>floor(p/6),square=p=>'ABCDEF'[file(p)]+(6-row(p));
 const inside=(x,y)=>x>=0&&x<6&&y>=0&&y<6;
 function checked(board,who){
   const sign=who?-1:1,at=board.indexOf(6*sign);
   const x=file(at),y=row(at);
   for(const [dx,dy] of jump){
     if(inside(x+dx,y+dy)&&board[(y+dy)*6+x+dx]===-2*sign)return true
   }
   for(const [dx,dy] of directions){
     let i=0,a=x,b=y;
     while(inside(a+=dx,b+=dy)){
       i++;
       const target=-board[b*6+a]*sign;
       if(!target)continue;
       if(target===5||target===(dx&&dy?3:4)||i===1&&(target===6||target===1&&dx&&dy===-sign))return true;
       break
     }
   }
   return false
 }
 function moved(board,{from,to}){
   const b=board.slice(),piece=b[from];
   b[to]=abs(piece)===1&&(to<6||to>=30)?piece*5:piece;
   b[from]=0;
   return b
 }
 // Single-step pawns, auto-queen, no castling. A king is never a capture target.
 function moves(b,who){
   const result=[];
   for(let from=0;from<36;from++){
     const k=abs(b[from]);
     if(seatOf(b[from])!==who)continue;
     const x=file(from),y=row(from);
     function offer(a,z){
       if(!inside(a,z))return false;
       const to=z*6+a,p=b[to];
       if(seatOf(p)===who||abs(p)===6)return false;
       if(k===1&&!!p===(x===a))return false;
       const m={from,to};
       if(!checked(moved(b,m),who))result.push(m);
       return !p
     }
     if(k===1){
       for(let u=-1;u<=1;u++)offer(x+u,y+(who?1:-1))
     }else{
       const dirs=k===2?jump:k===3?diag:k===4?orth:directions;
       for(const [dx,dy] of dirs){
         let a=x,z=y;
         while(offer(a+=dx,z+=dy)&&k!==2&&k!==6){}
       }
     }
   }
   return result
 }
 function score(b,who){
   let n=0;
   for(let i=0;i<36;i++){
     if(!b[i])continue;
     const p=abs(b[i]),side=seatOf(b[i]),center=5-abs(file(i)-2.5)-abs(row(i)-2.5);
     const extra=p===1?(side?row(i):5-row(i))*11:p===6?-4*center:4*center;
     n+=(side===who?1:-1)*(VALUE[p]+extra)
   }
   return n
 }
 function bestMove(b,who,legal){
   let best=-Infinity,choice=legal[0];
   for(const move of legal){
     const next=moved(b,move),reply=moves(next,1-who),threat=checked(next,1-who);
     let worst=reply.length?Infinity:threat?100000:0;
     for(const second of reply){
       worst=min(worst,score(moved(next,second),who)+(threat?14:0));
       if(worst<=best)break
     }
     if(worst>best){choice=move;best=worst}
   }
   return choice
 }
 function chess(){
   let board=[-4,-2,-3,-6,-5,-4,...Array(6).fill(-1),...Array(12).fill(0),...Array(6).fill(1),4,2,3,6,5,4];
   let legal=moves(board,0),check=false,last=null,quiet=0;
   const visited=new Map([['0/'+board,1]]);
   return {
     rules:['駒 → 光るマスをタップして移動','相手のキングを逃げられなくすると勝ち','歩兵は１マス前へ。取る時だけ斜め前','最奥でクイーンに昇格。特殊移動なし','同じ局面３回か、進展なく５０手で引分'],
     valid:m=>legal.some(p=>p.from===m.from&&p.to===m.to),
     apply(m,turn){
       const next=1-turn,at=board[m.from],capture=!!board[m.to];
       quiet=abs(at)===1||capture?0:quiet+1;
       board=moved(board,m);last={from:m.from,to:m.to};
       legal=moves(board,next);check=checked(board,next);
       if(!legal.length)return [check?turn:-1,check?'チェックメイト':'ステイルメイト'];
       const key=next+'/'+board,seen=1+(visited.get(key)||0);
       visited.set(key,seen);
       if(seen>=3||quiet>=50||board.filter(Boolean).length===2)return [-1,'引き分け'];
       return [null,'']
     },
     suggest:who=>bestMove(board,who,legal),
     list:()=>legal.map(m=>({...m})),
     view:()=>({board:board.slice(),check,last:last&&{...last}})
   }
 }
 // Two suits. Exhaustively test the possible pair, then the two remaining melds.
 function complete(hand){
   if(hand.length!==8)return false;
   const c=counts(hand,18);
   function groups(){
     const i=c.findIndex(n=>n>0);
     if(i<0)return true;
     if(c[i]>=3){
       c[i]-=3;
       const ok=groups();c[i]+=3;if(ok)return true
     }
     if(i%9<7&&c[i+1]&&c[i+2]){
       c[i]--;c[i+1]--;c[i+2]--;
       const ok=groups();c[i]++;c[i+1]++;c[i+2]++;
       return ok
     }
     return false
   }
   for(let i=0;i<18;i++)if(c[i]>=2){
     c[i]-=2;const ok=groups();c[i]+=2;if(ok)return true
   }
   return false
 }
 function waits(hand){
   const result=[];
   for(let i=0;i<18;i++)if(complete(hand.concat(i)))result.push(i);
   return result
 }
 const without=(hand,t)=>{const rest=hand.slice();rest.splice(hand.indexOf(t),1);return rest};
 function mahjong(rng){
   const deck=shuffled(72,rng).map(rank);
   const hands=[deck.splice(-7),deck.splice(-7)],river=[[],[]];
   const nextDraw=who=>{hands[who].push(deck.pop());hands[who].sort(eq)};
   hands[1].sort(eq);nextDraw(0);
   let draw=0,last=null;
   function suggest(who){
     const hand=hands[who];
     if(complete(hand))return {discard:-1};
     let best=-Infinity,discard;
     // Count live waits and connected tiles from public discards only.
     const known=counts(hand.concat(...river),18);
     for(const t of new Set(hand)){
       const rest=without(hand,t),c=counts(rest,18);
       let score=waits(rest).reduce((n,i)=>n+100*(4-known[i]),0);
       for(let i=0;i<c.length;i++)if(c[i]){
         score+=c[i]>=3?18:c[i]>=2?11:0;
         if(i%9!==8&&c[i+1])score+=6;
         if(i%9<7&&c[i+2])score+=c[i+1]?6:3
       }
       if(score>best){best=score;discard=t}
     }
     return {discard}
   }
   return {
     rules:['７枚 ＋ ツモ１枚。タップで選び「捨てる」','同じ色の３連番か同じ牌３枚を２組','さらに同じ牌２枚で あがり！','赤と青の１〜９が各４枚。鳴きなし','ツモ・ロンは自動。山が尽きたら流局'],
     valid:(m,who)=>m.discard===-1?complete(hands[who]):hands[who].includes(m.discard),
     apply(m,who){
       const t=m.discard,other=1-who;
       if(t===-1)return [who,'ツモ'];
       last=t;river[who].push(t);hands[who]=without(hands[who],t);
       if(complete(hands[other].concat(t))){
         hands[other].push(t);hands[other].sort(eq);return [other,'ロン']
       }
       if(!deck.length)return [-1,'流局'];
       draw=deck.at(-1);nextDraw(other);
       if(complete(hands[other]))return [other,'ツモ'];
       return [null,'']
     },
     suggest,
     list:who=>Array.from(new Set(hands[who]),discard=>({discard})).concat(complete(hands[who])?[{discard:-1}]:[]),
     view:(seat,turn,reveal)=>({
       hand:hands[seat].slice(),other:reveal?hands[1-seat].slice():null,
       river:river.map(r=>r.slice()),wall:deck.length,draw:seat===turn&&last!==null?draw:null,
       ready:seat===turn&&complete(hands[seat])
     })
   }
 }
 const rankName='3 4 5 6 7 8 9 10 J Q K A 2'.split(' ');
 function cards(rng){
   const deck=shuffled(52,rng),hands=[deck.splice(-13).sort(eq),deck.splice(-13).sort(eq)];
   let pile=[],reverse=false,notice='';
   const stronger=r=>!pile.length||(reverse?r<rank(pile[0]):r>rank(pile[0]));
   function list(who){
     const sets=[];
     for(const key of new Set(hands[who].map(rank))){
       if(!stronger(key))continue;
       const group=hands[who].filter(c=>rank(c)===key);
       for(let mask=1;mask<1<<group.length;mask++){
         const a=group.filter((_,j)=>mask>>j&1);
         if(!pile.length||a.length===pile.length)sets.push({cards:a.join(',')})
       }
     }
     if(pile.length)sets.push({cards:''});
     return sets
   }
   function suggest(who){
     const possible=list(who),ranks=counts(hands[who].map(rank),13);
     let best=-Infinity,choice=possible[0];
     for(const m of possible){
       if(!m.cards)continue;
       const a=m.cards.split(',').map(Number),r=rank(a[0]);
       const score=(a.length===hands[who].length?1000:0)+a.length*22+(reverse?r:-r)+
         (r===5?6:0)-(a.length<ranks[r]?12:0);
       if(score>best){best=score;choice=m}
     }
     return choice
   }
   return {
     rules:['手札を先になくすと勝ち。各１３枚','同じ数字を１〜４枚選び「出す」','場と同じ枚数で、より強い札を出す','パスで場が流れる。８切りで再び自分の番','３が最弱、２が最強。４枚で革命、強さ逆転'],
     valid:(m,who)=>typeof m.cards==='string'&&m.cards.length<=11&&list(who).some(p=>p.cards===m.cards),
     apply(m,who){
       notice='';
       if(!m.cards){pile=[];notice='パスで場が流れた';return [null,'']}
       pile=m.cards.split(',').map(Number);hands[who]=hands[who].filter(c=>!pile.includes(c));
       if(!hands[who].length)return [who,'あがり！'];
       if(pile.length===4){reverse=!reverse;notice=reverse?'革命！ 強さが逆転':'革命返し！'}
       if(rank(pile[0])===5){pile=[];notice='８切り！ もう一度';return [null,'',who]}
       return [null,'']
     },
     list,suggest,
     view:(seat,turn,reveal)=>({
       hand:hands[seat].slice(),other:reveal?hands[1-seat].slice():null,
       count:hands[1-seat].length,pile:pile.slice(),reverse,notice
     })
   }
 }
 // A move's shape, actor, serial and legality must all agree before mutating.
 // Never accept a remote deal, hand, turn number correction, winner or reward.
 function create({id=0,hero=0,embedded=false,opponent=null,random=Math.random,done=()=>{}}={}){
   if(!Number.isInteger(id)||!games[id])throw Error('ゲームがありません');
   const game=[chess,mahjong,cards][id](random),online=!!opponent,seat=online&&!opponent.first?1:0;
   const reward=online?0:[35,18,15][id],fields=[['from','to'],['discard'],['cards']][id];
   const actors=[hero,online?opponent.hero:(hero+3)%6];
   let n=0,turn=0,winner=null,reason='',quit=false,send=null,age=0,page='',hint='',selected=[],target=null;
   // The picker and the physical copy of a duplicate tile are local UI
   // state only. The protocol still sends exactly one legal move.
   let enlarged=false,chosen=-1;
   function resetSelection(){chosen=-1;selected=[];target=null;hint=''}
   const playing=()=>!quit&&winner===null,mine=()=>playing()&&turn===seat;
   function snapshot(){
     return {turn,seat,n,winner,reason,online,...game.view(seat,turn,winner!==null),
       legal:mine()?game.list(seat):[],selected:selected.slice()}
   }
   function submit(input,remote=false){
     if(!playing()||remote===mine()||!input||typeof input!=='object'||Array.isArray(input)||
       remote&&(!online||input.n!==n)||!remote&&online&&!send)return false;
     if(remote&&(Object.keys(input).length!==fields.length+1||!Object.hasOwn(input,'n')))return false;
     const m={n};
     for(const k of fields){
       if(!Object.hasOwn(input,k))return false;
       const v=input[k];
       if(k==='cards'?typeof v!=='string':!Number.isSafeInteger(v))return false;
       m[k]=v
     }
     if(!game.valid(m,turn))return false;
     commit(m);
     if(!remote&&online)send(m);
     return true
   }
   function commit(m){
     const result=game.apply(m,turn);
     [winner,reason]=result;turn=result[2]??(1-turn);n++;age=0;
     resetSelection();enlarged=false;page=''
   }
   function finish(){
     if(quit)return;
     quit=true;
     const won=winner===seat;
     done({won,coins:won?reward:0})
   }
   function step(dt){
     if(!playing()||!Number.isFinite(dt)||dt<=0)return;
     age+=dt;
     if(!online&&turn!==seat&&age>=.8&&!page)submitCPU()
   }
   function submitCPU(){
     // The computer and a peer share the same legal move generator. A CPU
     // acts only on its own turn, once per tick (including repeated 8 cuts).
     const m=game.suggest(turn);
     if(!m||!game.valid(m,turn))return;
     commit(m)
   }
   function choices(){
     if(quit)return [];
     let options=[];
     if(winner!==null)options=[['exit','カジノに戻る']];
     else if(page==='help')options=[['back','対局に戻る']];
     else if(page==='quit')options=[['back','続ける'],['exit','対局をやめる']];
     else if(page==='pass')options=[['back','選び直す'],['confirmPass','パスする']];
     else{
       // Keep the same button grid on the opponent's turn so that a
       // second tap cannot land on the quit control.
       if(id===0){
         options.push(['hint','ヒント',!mine()],['clear','選択を解除',!selected.length])
       }else if(id===1){
         const ready=mine()&&game.view(seat,turn,false).ready;
         if(ready)options.push(['win','ツモ！']);
         else options.push(['discard',selected.length?tileName(selected[0])+'を捨てる':'牌を選択',!selected.length]);
         options.push(selected.length?['clear','選択を解除']:['hint','ヒント',!mine()||ready])
       }else{
         const pile=game.view(seat,turn,false).pile;
         const missing=pile.length-selected.length;
         const action=selected.length?missing>0?'あと'+missing+'枚選択':rankName[rank(selected[0])]+'を'+selected.length+'枚出す':'手札を選択';
         options.push(['play',action,!selected.length||missing>0]);
         if(pile.length)options.push(['pass','パス',!mine()]);
         else options.push(selected.length?['clear','選択を解除']:['hint','ヒント',!mine()])
       }
       // The town shell already provides help and a guarded exit above
       // the pad. Keep the same hand toggle position on either player's turn.
       if(embedded){
         if(id)options.push(['zoomHand',enlarged?'卓に戻る':id===1?'手牌を拡大':'手札を拡大',
           !mine()||id===1&&!!game.view(seat,turn,false).ready])
       }else{
         options.push(['help','遊び方']);
         if(!online)options.push(['quit','やめる'])
       }
     }
     return options.map(([id,label,disabled])=>disabled?{id,label,disabled:true}:{id,label})
   }
   function choose(key){
     if(!choices().some(x=>x.id===key&&!x.disabled))return false;
     switch(key){
       case 'exit':finish();return true;
       case 'zoomHand':enlarged=!enlarged;return true;
       case 'help':case 'quit':page=key;return true;
       case 'back':page='';return true;
       case 'clear':resetSelection();return true;
       case 'pass':if(selected.length){page='pass';return true}
         return submit({cards:''});
       case 'confirmPass':return submit({cards:''});
       case 'win':return submit({discard:-1});
       case 'play':
         if(selected.length&&submit({cards:selected.join(',')}))return true;
         hint=selected.length?'場と同じ枚数でもっと強い数字を！':'出したい手札を選ぼう';return false;
       case 'discard':
         if(!selected.length){hint='捨てる牌をタップしよう';return false}
         return submit({discard:selected[0]});
       case 'hint':{
         const m=game.suggest(seat);
         if(id===0){target=m.to;selected=[m.from];hint=square(m.from)+' → '+square(m.to)}
         else if(id===1){const {hand}=game.view(seat,turn,false);selectTile(hand,hand.lastIndexOf(m.discard))}
         else if(m.cards){selected=m.cards.split(',').map(Number);hint='この組み合わせはどう？'}
         return true
       }
     }
   }
   function selectTile(hand,index){
     resetSelection();
     if(index<0)return;
     chosen=index;
     const t=hand[index],list=waits(without(hand,t));
     selected=[t];
     hint=list.length?'待ち　'+list.map(tileName).join('・'):tileName(t)+' を選択中　もう一度タップで解除'
   }
   function tap(x,y){
     if(!mine()||page||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=384||y<0||y>=216)return false;
     const s=game.view(seat,turn,false);
     if(id===0){
       const a=floor((x-9)/33),b=floor((y-9)/33);
       if(!inside(a,b))return false;
       const at=seat?35-a-b*6:a+b*6;
       if(seatOf(s.board[at])===seat){
         if(!game.list(seat).some(m=>m.from===at)){
           hint='その駒は動けません';return false
         }
         const reset=selected[0]===at;
         resetSelection();
         if(!reset)selected=[at];
         return true
       }
       if(selected.length&&submit({from:selected[0],to:at}))return true;
       hint=selected.length?'光るマスを選ぼう':'自分の駒を選ぼう';return false
     }
     if(s.ready)return false;
     if(!enlarged&&x>=110&&x<274&&y<41){enlarged=true;return true}
     let i=-1;
     if(enlarged){
       if(y<51){
         if(x>=280){enlarged=false;return true}
         if(x<94&&selected.length){resetSelection();return true}
         return false
       }
       i=s.hand.findIndex((_,at)=>{
         const a=cell(s.hand.length,at);
         return x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+78
       })
     }else{
       if(y<135)return false;
       if(id===1)i=floor((x-(384-s.hand.length*46)/2)/46);
       else{
         const {left,gap}=spread(s.hand.length);
         if(x<left-4||x>=left+(s.hand.length-1)*gap+42)return false;
         i=min(s.hand.length-1,max(0,floor((x-left)/gap)))
       }
     }
     if(i<0||i>=s.hand.length)return false;
     if(id===1)selectTile(s.hand,chosen===i?-1:i);
     else{
       const t=s.hand[i];
       if(!canPlay(s,t)){hint='暗い札は出せません';return false}
       hint='';
       if(selected.includes(t))selected=selected.filter(a=>a!==t);
       else if(!selected.length||rank(selected[0])!==rank(t))selected=[t];
       else if(s.pile.length&&selected.length===s.pile.length)selected=[...selected.slice(1),t].sort(eq);
       else selected=selected.concat(t).sort(eq)
     }
     return true
   }
   function draw(c,t=0){
     const s=game.view(seat,turn,winner!==null);
     const state={...s,seat,actors,online,turn,n,selected,chosen,target,hint,mine:mine(),t,age,finished:winner!==null,
       legal:id===0&&mine()?game.list(seat):[]};
     c.save();
     const p=paint(c);
     felt(p,t,id);
     if(enlarged)picker(p,state,id);
     else if(id===0)chessTable(c,p,state);
     else if(id===1)mahjongTable(c,p,state);
     else cardTable(c,p,state);
     if(winner!==null){
       const draw=winner===-1,won=winner===seat;
       const sub=online?'フレンド対戦　おつかれさま！':won?'街コイン　＋'+reward+' 枚':'また挑戦しよう';
       const x=id===0?295:192,y=id===0?65:41;
       const result=draw?'引き分け':won?'あなたの勝ち！':'相手の勝ち';
       p.frame(x-(id===0?79:156),y,id===0?158:312,91,won?gold:mint);
       if(id===0||draw){
         p.text(result,x,y+22,18,won?gold:paper);
         if(!draw)p.text(reason,x,y+46,14,mint);
         else p.diamond(x,y+46,5,mint);
         p.text(sub,x,y+70,13,paper,id===0?146:260)
       }else{
         p.text(reason+'　'+result,x,y+17,16,won?gold:paper);
         if(id===1){
           const hand=won?s.hand:s.other;
           hand.forEach((value,i)=>tile(p,x-hand.length*14+28*i+2,y+30,value,24))
         }else{
           const show=s.pile.map(v=>rankName[rank(v)]+suits[v%4]).join('　');
           p.text(show,x,y+44,20,mint)
         }
         p.text(sub,x,y+72,14,paper)
       }
     }else if(page){
       const help=page==='help',pass=page==='pass';
       p.box(0,0,384,216,'#080918a6');p.frame(14,help?10:51,356,help?196:114,gold);
       p.text(help?games[id]:pass?'パスしますか？':'対局をやめますか？',192,help?31:90,18,gold);
       if(help)game.rules.forEach((line,i)=>p.text(line,192,64+i*29,15,paper,326));
       else p.text(pass?'選んだ札は出さず、相手の番になります':'今回の勝敗はつきません',192,126,14,paper)
     }
     c.restore()
   }
   function tip(){
     if(winner!==null)return '対局終了。カジノに戻ろう';
     if(page==='help')return '対局に戻るとプレイを続けられます';
     if(page)return '次の操作を選んでください';
     if(!mine())return '相手の番です';
     if(!id)return selected.length?'光っている移動先をタップ':'動かす駒を選んでください';
     if(enlarged)return '選択を確認してから決定';
     return id===1?'「自分の番」で手牌を拡大':'「自分の番」で手札を拡大'
   }
   return {tap,draw,step,choices,choose,tip,rules:game.rules.slice(),remote:m=>submit(m,true),setSender(fn){send=typeof fn==='function'?fn:null},state:snapshot}
 }
 const paper='#fff3d7',mint='#87ffe1',gold='#ffd577',ink='#151930',rose='#ff9f93',ice='#9dd9ff';
 const tileName=t=>(t%9+1)+(t<9?'萬':'筒');
 function spread(n){
   const gap=min(42,floor(326/max(1,n-1)));
   return {left:round((384-(n-1)*gap-38)/2),gap}
 }
 function paint(c){
   const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),a,b)};
   function slab(x,y,a,b,col){
     box(x+2,y,a-4,b,col);box(x,y+2,a,b-4,col);box(x+1,y+1,a-2,b-2,col)
   }
   function frame(x,y,a,b,col=gold,fill=ink){
     slab(x,y+2,a,b,'#07091b8e');slab(x,y,a,b,col);slab(x+1,y+1,a-2,b-2,fill)
   }
   function text(s,x,y,size,color=paper,width=378,align='center'){
     c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
     c.font='bold '+size+'px system-ui, "Noto Sans CJK JP", sans-serif';c.fillText(s,x,y,width)
   }
   function diamond(x,y,r,color){
     for(let i=-r;i<=r;i++){
       const n=r-abs(i);box(x-n,y+i,1+2*n,1,color)
     }
   }
   return {box,slab,frame,text,diamond}
 }
 function felt({box,slab,diamond},t,id){
   box(0,0,384,216,ink);
   slab(2,2,380,212,'#886049');slab(3,3,378,210,'#dc9954');slab(4,4,376,208,'#392335');
   slab(5,5,374,206,['#473745','#143e4a','#18483e'][id]);
   slab(7,7,370,202,['#604152','#195662','#136351'][id]);
   for(let j=0;j<9;j++)for(let i=0;i<16;i++){
     const x=11+i*24+(j%2?11:0),y=12+j*23;
     diamond(x,y,3,'#fff3c909');diamond(x,y,1,'#0b193622')
   }
   for(let i=0;i<26;i++){
     const x=10+i*14;
     box(x,2,4,2,(floor(t/500)+i)%7===0?'#fff3b3':'#e7b965')
   }
 }
 function marker(c,p,x,y,i){
   if(w.TNTownArt?.icon)w.TNTownArt.icon(c,i,x,y);
   else{p.diamond(x+11,y+11,9,gold);p.text(i+1,x+11,y+11,12,ink)}
 }
 function nameAt(i){return w.TNTown?.names?.[i]||['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'][i]}
 function player(c,p,s,x,y,us,width=128){
   const i=us?0:1,active=!s.finished&&us===s.mine,id=s.actors[i];
   p.frame(x,y,width,29,active?mint:'#907860',active?'#144344':ink);
   marker(c,p,x+3,y+3,id);
   const label=us?nameAt(id)||'あなた':s.online?nameAt(id)||'相手':'CPU';
   p.text(label,x+29,y+14,13,active?paper:'#cad1d8',width-47,'left');
   if(active)p.diamond(x+width-11,y+14,round(3+sin(s.t*.007)),mint)
 }
 const masks=[null,
   ['....###....','...#####...','...#####...','....###....','...#####...','....###....','...#####...','...#####...','..#######..','.#########.'],
   ['...#..##...','..######...','.########..','#####.###..','###..####..','....######.','...#######.','..########.','..#######..','.#########.'],
   ['.....#.....','....###....','...###.#...','..###.###..','..##.####..','...#####...','....###....','...#####...','..#######..','.#########.'],
   ['.##.###.##.','.#########.','.#########.','..#######..','...#####...','...#####...','...#####...','..#######..','..#######..','.#########.'],
   ['.#...#...#.','.#..###..#.','###.###.###','.#########.','.#########.','..#######..','...#####...','..#######..','..#######..','.#########.'],
   ['.....#.....','...#####...','.....#.....','..#######..','.#########.','.#########.','..#######..','...#####...','..#######..','.#########.']
 ];
 function piece(p,piece,x,y){
   const id=abs(piece),body=piece>0?'#fff8db':'#252a4e',edge=piece>0?'#43253a':'#141329',shade=piece>0?'#e39c54':'#434c7a';
   const ox=x-11,oy=y-11;
   for(let pass=0;pass<2;pass++)masks[id].forEach((line,j)=>{
     for(let i=0;i<11;i++)if(line[i]==='#'){
       const u=ox+i*2,v=oy+j*2;
       if(pass)p.box(u,v,2,2,i>5||j===8?shade:body);
       else p.box(u-1,v-1,4,4,edge)
     }
   });
   if(piece<0)p.box(x-3,y-3,2,3,'#596c9d');
   if(id===2)p.box(x-4,y-7,2,2,piece>0?edge:paper);
   else if(id>=3)p.box(x-5,y+3,10,2,piece>0?'#bf622f':'#90c5df');
   if(id>=5)p.diamond(x,y-2,2,id===5?'#02adad':'#e54343');
   p.box(x-10,y+9,20,2,edge);p.box(x-8,y+8,16,1,piece>0?paper:'#88a5c2')
 }
 function chessTable(c,p,s){
   const {slab,box,diamond,text,frame}=p,from=s.selected[0];
   frame(6,6,204,204,'#ffc882','#20182b');
   const sources=new Set(s.legal.map(m=>m.from));
   const destinations=new Set(s.legal.filter(m=>m.from===from).map(m=>m.to));
   for(let i=0;i<36;i++){
     const at=s.seat?35-i:i,pieceId=s.board[at],x=9+33*file(i),y=9+33*row(i),dark=(file(i)+row(i))%2;
     const previous=s.last&&(at===s.last.from||at===s.last.to),king=pieceId===(s.turn?-6:6)&&s.check;
     box(x,y,33,33,king?'#ed6f59':at===from?'#ffd664':previous?'#b4ce8b':dark?'#70939a':'#f8d9a7');
     box(x,y,33,1,'#fffff034');box(x,y+32,33,1,'#26112733');
     if(pieceId)piece(p,pieceId,x+16,y+16);
     if(from===undefined&&sources.has(at)){
       diamond(x+27,y+5,4,'#135449');diamond(x+27,y+5,2,mint)
     }
     if(destinations.has(at)){
       const col=s.target===at?'#be204b':pieceId?'#af162c':'#105444';
       if(!pieceId){diamond(x+16,y+16,6,col);diamond(x+16,y+16,3,mint)}
       for(const dx of [0,1])for(const dy of [0,1]){
         box(x+dx*25,y+dy*30,8,3,col);box(x+dx*30,y+dy*25,3,8,col)
       }
     }
   }
   player(c,p,s,218,9,false,155);
   text('６×６ チェス',296,57,17,gold);
   frame(220,75,151,68,s.check?rose:'#a28a71');
   text((s.check?'王手　':'')+(s.mine?'あなたの番':'相手の番'),295,91,15,s.check?rose:mint,141);
   text(s.hint||(from!==undefined?FACE[abs(s.board[from])]+'　'+square(from):s.mine?'◆ の駒を選ぶ':'次の手を待っています'),295,112,13,from===undefined&&s.mine&&!s.hint?mint:paper,141);
   text(from!==undefined?'移動先　'+destinations.size+'か所':s.last?'前の手　'+square(s.last.from)+'→'+square(s.last.to):'先に王を詰めよう',295,130,12,gold,138);
   text((s.seat?'黒　後手':'白　先手')+'　／　'+(s.finished?s.n+'手':(s.n+1)+'手目'),295,161,13,paper,154);
   player(c,p,s,218,177,true,155)
 }
 function tile(p,x,y,t,size,selected=false){
   const {slab,box,text}=p,h=size===39?52:23;
   if(selected)slab(x-2,y-2,size+4,h+5,gold);
   slab(x,y+2,size,h,'#0c2836');slab(x,y,size,h,'#91b7ab');slab(x,y,size,h-3,'#fff8dd');
   const col=t<9?'#bd3237':'#155092';
   if(size===39){
     box(x+2,y+1,35,1,'#fff');
     text(t%9+1,x+19,y+14,21,ink);
     text(t<9?'萬':'筒',x+19,y+36,18,col)
   }else text(t%9+1,x+size*.5,y+10,15,col)
 }
 function top(c,p,s){
   player(c,p,s,10,9,true,100);player(c,p,s,274,9,false,100);
   if(!s.mine||s.ready){
     p.text(s.finished?'対局終了':s.mine?'あなたの番':'相手の番',192,23,15,s.mine?mint:paper)
   }else{
     p.frame(115,8,154,31,mint,'#083434');
     p.text('自分の番',152,23,14,mint);
     p.box(188,14,1,18,'#57b99e');
     p.text('＋ 拡大',229,23,14,paper)
   }
 }
 function note(p,msg,y=116){
   p.frame(13,y-13,358,25,'#5a9c90','#142733');p.text(msg,192,y,14,paper,345)
 }
 function mahjongTable(c,p,s){
   top(c,p,s);
   const {text,box}=p;
   if(s.other){
     for(let i=0;i<s.other.length;i++)tile(p,192-s.other.length*13+26*i,47,s.other[i],23);
     text('相手の手牌',192,90,13,gold)
   }else{
     for(let side=0;side<=1;side++){
       const y=44+side*29,pile=s.river[side?s.seat:1-s.seat];
       text(side?'自分':'相手',33,y+11,12,paper);
       const recent=pile.slice(-13);
       for(let j=0;j<recent.length;j++)tile(p,55+j*21,y,recent[j],19,
         (side?!s.mine:s.mine)&&j===recent.length-1)
     }
     box(334,44,1,52,'#75b7ad');text('残り',353,55,12,paper);text(s.wall,353,82,17,gold);
     if(!s.n)text('捨てた牌がここに並びます',191,68,13,'#99d7c9')
   }
   note(p,s.hint||(s.ready?'そろった！「ツモ！」を押そう':s.mine?'捨てる牌を選択　３枚組×２ ＋ ペア':'相手の手番　同じ色の連番か同じ牌を３枚'));
   const left=(384-s.hand.length*46)/2,chosen=s.chosen;
   for(let i=0;i<s.hand.length;i++){
     const x=left+i*46+3,y=150-(i===chosen?13:0);
     tile(p,x,y,s.hand[i],39,i===chosen);
     if(s.draw!==null&&s.hand.lastIndexOf(s.draw)===i&&s.mine)box(x+7,y+48,25,3,'#eb7647')
   }
 }
 const suits=['♠','♥','♣','♦'];
 function card(p,x,y,t,selected=false){
   const {text,slab,box}=p;
   const col=t%2?'#cf3449':'#20294c';
   if(selected)slab(x-2,y-2,42,61,gold);
   slab(x,y+2,38,56,'#152334');slab(x,y,38,56,'#b8c5c2');slab(x,y,38,54,selected?'#fff0b7':'#fff8e3');
   text(rankName[rank(t)],x+12,y+13,16,col,22);
   text(suits[t%4],x+12,y+35,18,col,20);
   if(selected)box(x+4,y+49,18,3,'#e38d1c')
 }
 function canPlay(s,t){
   if(!s.pile.length)return true;
   const r=rank(t),base=rank(s.pile[0]);
   if(s.reverse?r>=base:r<=base)return false;
   return s.hand.filter(a=>rank(a)===r).length>=s.pile.length
 }
 function cardTip(s){
   const k=s.selected.length,n=s.pile.length;
   if(k){
     const left=n-k;
     return rankName[rank(s.selected[0])]+' を '+k+'枚選択　'+(left>0?'同じ数字をあと'+left+'枚':'再タップで解除')
   }
   if(n&&!s.hand.some(t=>canPlay(s,t)))return '出せる札がありません　パスしよう';
   return n?rankName[rank(s.pile[0])]+' より'+(s.reverse?'小さい':'強い')+'札を '+n+'枚、またはパス':'同じ数字を１〜４枚選んで出そう'
 }
 // Larger, non-overlapping hand targets for narrow phones. This is an
 // optional view on the same hand, never a second set of hidden choices.
 function cell(n,i){
   const cols=Math.ceil(n/2),count=i<cols?cols:n-cols,w=min(72,floor(372/cols));
   return {x:floor((384-count*w)/2)+(i%cols)*w,y:i<cols?51:129,w}
 }
 function picker(p,s,id){
   const {frame,text,slab,box}=p;
   frame(9,8,81,38,s.selected.length?gold:'#74878a');
   text('選択解除',49,27,14,s.selected.length?gold:'#9daeb3');
   frame(284,8,91,38,mint,'#144344');
   text('卓に戻る',330,27,14,mint);
   text(id===1?'捨てる牌を選択':s.pile.length?'場　'+rankName[rank(s.pile[0])]+' × '+s.pile.length:'出す札を選択',187,17,14,paper,180);
   const tip=id===1?(s.chosen<0?'タップして１枚選ぶ':tileName(s.hand[s.chosen])+' を選択中'):cardTip(s);
   text(s.hint||tip,187,37,13,gold,182);
   s.hand.forEach((t,i)=>{
     const {x,y,w}=cell(s.hand.length,i);
     const on=id===1?s.chosen===i:s.selected.includes(t);
     const center=x+floor(w/2),a=x+2,b=y+3,size=w-4;
     frame(a,b,size,70,on?gold:'#879b9a',on?'#f7b53b':'#60807a');
     slab(a+2,b+2,size-4,64,on?'#fff0be':'#fff9e4');
     const red=id===1?t<9:t%2;
     text(id===1?t%9+1:rankName[rank(t)],center,b+18,22,ink,size-5);
     text(id===1?t<9?'萬':'筒':suits[t%4],center,b+45,21,red?'#ba3045':id===1?'#155092':ink);
     if(on){box(center-12,b+60,24,4,'#bf6923');p.diamond(a+size-7,b+7,4,'#c16416')}
     if(id===2&&!canPlay(s,t))slab(a,b,size,71,'#102933a4')
   })
 }
 function cardTable(c,p,s){
   top(c,p,s);
   const {text,slab,diamond}=p;
   text('相手　'+s.count+'枚',317,57,13,paper);
   for(let i=0;i<s.count;i++){
     const x=308+i*4-s.count*2,y=70;
     slab(x,y,28,33,'#fff5d1');slab(x+1,y+1,26,31,'#ad4056');
     diamond(x+14,y+16,8,'#f8b25a');diamond(x+14,y+16,5,'#ba4856')
   }
   text(s.reverse?'革命中！':'強さ',61,60,14,s.reverse?gold:paper);
   text(s.reverse?'２ → ３':'３ → ２',61,85,15,gold);
   if(!s.pile.length){
     p.frame(127,48,130,54,'#4f9e86','#165447');
     text('場は空です',192,64,13,mint);text('好きな札から',192,85,13,paper)
   }
   const lift=round(13*max(0,1-s.age*5)**2);
   for(let i=0;i<s.pile.length;i++)card(p,173-(s.pile.length-1)*15+i*30,45+(s.mine?-lift:lift),s.pile[i]);
   const hint=cardTip(s);
   note(p,s.hint||(s.notice&&s.age<2?s.notice:s.mine?hint:'相手が出すのを待っています'),120);
   const {left,gap}=spread(s.hand.length);
   s.hand.forEach((t,i)=>{
     const selected=s.selected.includes(t);
     const x=left+i*gap;
     card(p,x,151-(selected?13:0),t,selected);
     if(s.mine&&!canPlay(s,t))slab(x,151,38,56,'#102933a4')
   })
 }
 w.TNCasino=Object.freeze({games,create})
})(window);
