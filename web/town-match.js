// Two-seat free play on the town's existing authenticated presence channel.
// A seat comes from the host's peer index, never a claimed id in a packet.
// No balances, private player data, bets, winners, or saved hands are sent.
(function(w){
 'use strict';
 const history=15,roomLimit=120000,handshakeLimit=24000,disconnectGrace=4000;
 const validHero=i=>Number.isInteger(i)&&i>=0&&i<18;
 const validTable=i=>Number.isInteger(i)&&i>=0&&i<3;
 const now=()=>w.performance?.now?.()??Date.now();
 const fresh=()=>({table:-1,ticket:'',target:-1,reply:'',moves:[]});
 let count=0;
 function ticket(){
   // Public, single-use correlation ids. They grant no access.
   const words=new Uint32Array(2);
   if(w.crypto?.getRandomValues)w.crypto.getRandomValues(words);
   else{words[0]=Math.random()*4294967296;words[1]=Date.now()+Math.random()*4294967296}
   words[1]^=++count;
   return Array.from(words,n=>n.toString(16).padStart(8,'0')).join('')
 }
 function deal(first,second,id){
   // Both peers build the same shuffled deck. The dealer does not send cards.
   let seed=id+1;
   for(const ch of first+second)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
   return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function parseMove(id,m){
   if(!m||typeof m!=='object'||Array.isArray(m)||!Number.isSafeInteger(m.n)||m.n<0||m.n>10000)return null;
   const keys=id===0?['n','from','to']:id===1?['n','discard']:['n','cards'];
   if(!keys.every(k=>Object.hasOwn(m,k))||Object.keys(m).length!==keys.length)return null;
   const {n,from,to,discard,cards}=m;
   if(id===0)return [from,to].every(i=>Number.isInteger(i)&&i>=0&&i<36)&&from!==to?{n,from,to}:null;
   if(id===1)return Number.isInteger(discard)&&discard>=-1&&discard<18?{n,discard}:null;
   if(typeof cards!=='string'||cards.length>11)return null;
   if(cards){
     if(!/^(?:[0-9]|[1-4][0-9]|5[01])(?:,(?:[0-9]|[1-4][0-9]|5[01])){0,3}$/.test(cards))return null;
     const a=cards.split(',').map(Number);
     if(a.some((v,i)=>i&&v<=a[i-1]))return null
   }
   return {n,cards}
 }
 function header(p,id){
   if(!p||typeof p!=='object'||p.table!==id||typeof p.ticket!=='string'||p.ticket.length!==16||
       !/^[0-9a-f]+$/.test(p.ticket)||typeof p.reply!=='string'||!Array.isArray(p.moves)||p.moves.length>history)return false;
   if(p.target===-1)return !p.reply&&!p.moves.length;
   return validHero(p.target)&&p.reply.length===17&&/^[jype][0-9a-f]+$/.test(p.reply)&&
     (!p.moves.length||'pe'.includes(p.reply[0]))
 }
 const label=i=>w.TNTown?.names?.[i]||('住人'+(i+1));
 function create({hero,ui,peers,start,stop}){
   let phase='idle',packet=fresh(),opponentTicket='',game=null,until=0,loss=null,received=[],serial=0;
   let lastIncoming='',remoteReady=false,terminal=false;
   const online=()=>validHero(hero)&&!!ui.liveReady();
   const playing=()=>phase==='playing';
   function frame(){
     if(phase==='ended'&&now()>=until)reset();
     return {...packet,moves:packet.moves.map(m=>({...m}))}
   }
   function reset(){
     game?.setSender?.(null);
     phase='idle';game=null;opponentTicket='';packet=fresh();
     until=0;loss=null;received=[];lastIncoming='';remoteReady=false;terminal=false
   }
   function cancel(){
     serial++;
     if(['open','request','accept'].includes(phase))reset()
   }
   function leave(){
     serial++;
     if(phase==='ended')return;
     // Retain the final move for one presence expiry. The sender can already
     // be back in town when a slow peer receives the checkmating turn.
     if(playing()&&terminal){
       game.setSender(null);game=null;phase='ended';packet.reply='e'+opponentTicket;
       until=now()+20000
     }else reset()
   }
   function interrupted(message){
     reset();serial++;stop(message)
   }
   function peerAt(all,i){
     return validHero(i)&&i!==hero&&all&&Object.hasOwn(all,i)?all[i]:null
   }
   function button(key,title,fn){
     const version=serial;
     return ui.button(key,title,()=>{if(serial===version)fn()})
   }
   function waiting(text){
     serial++;
     ui.modal(w.TNCasino.games[packet.table],ui.text(text),ui.text('この画面のままお待ちください。'),
       button('cancel','募集・参加を取り消す',()=>{cancel();ui.close()}))
   }
   function ask(id,i,hostTicket){
     if(!online())return open(id,'通信状態を確認してください。');
     const p=peerAt(peers(),i);
     if(!header(p,id)||p.target!==-1||p.ticket!==hostTicket)return open(id,'その卓はすでに閉じています。');
     reset();phase='request';opponentTicket=p.ticket;until=now()+handshakeLimit;
     packet={table:id,ticket:ticket(),reply:'j'+p.ticket,target:i,moves:[]};
     waiting(label(i)+'の卓に参加中…')
   }
   function open(id,message=''){
     if(!validTable(id)||playing())return false;
     cancel();
     const ready=online(),all=ready?peers():{},items=[];
     if(message)items.push(ui.text(message));
     items.push(button('cpu','ひとりで遊ぶ　／　CPU戦',()=>{
       serial++;start({id,opponent:null,random:Math.random})
     }));
     if(ready){
       items.push(ui.text('友達と対戦　２人専用・コインの増減なし'));
       items.push(button('create','対戦卓をつくる',()=>{
         if(!online())return open(id,'通信を確認中です。');
         reset();phase='open';packet={...fresh(),table:id,ticket:ticket()};until=now()+roomLimit;
         waiting('先着１人と対戦します。募集は２分間です。')
       }));
       let found=0;
       for(let i=0;i<18;i++){
         const p=peerAt(all,i);
         if(header(p,id)&&p.target===-1){
           const code=p.ticket;found++;
           items.push(button('join'+i,label(i)+'の卓に参加',()=>ask(id,i,code)))
         }
       }
       if(!found)items.push(ui.text('募集中の卓はありません。友達が卓を作ったら更新してください。'))
     }else items.push(ui.text('現在はCPU戦のみ。街の通信がつながると友達と対戦できます。'));
     items.push(button('refresh','対戦卓を更新',()=>open(id)));
     ui.modal(w.TNCasino.games[id],...items);
     return true
   }
   function begin(first){
     const id=packet.table;
     const rng=first?deal(packet.ticket,opponentTicket,id):deal(opponentTicket,packet.ticket,id);
     // Set phase before start: closing the host dialog may call cancel().
     phase='playing';packet.reply='p'+opponentTicket;serial++;loss=null;remoteReady=first;
     const session=packet.ticket;
     game=start({id,opponent:{hero:packet.target,first},random:rng});
     if(!game||!['setSender','remote','state'].every(k=>typeof game[k]==='function'))return interrupted('対局を開始できませんでした。');
     game.setSender(m=>{
       if(!playing()||packet.ticket!==session)return;
       const move=parseMove(id,m);
       if(!move)return interrupted('手の送信を確認できず、対局を終了しました。');
       terminal=game.state().winner!==null;
       packet.moves.push(move);
       if(packet.moves.length>history)packet.moves.shift()
     })
   }
   function ingest(raw){
     const invalid=()=>interrupted('対局の手順が一致しないため終了しました。コインの増減はありません。');
     // Parse bounded, flat values only. Presence may repeat or reorder frames.
     const moves=[];
     for(const item of raw){
       const m=parseMove(packet.table,item);
       if(!m||(moves.length&&moves[moves.length-1].n>=m.n))return invalid();
       moves.push(m)
     }
     const key=JSON.stringify(moves);
     if(key===lastIncoming)return;
     lastIncoming=key;
     let state=game.state();
     for(const m of moves){
       if(m.n<state.n){
         const was=received.find(x=>x.n===m.n);
         if(was?JSON.stringify(was)!==JSON.stringify(m):packet.moves.some(x=>x.n===m.n))return invalid();
         continue
       }
       if(m.n!==state.n||!game.remote(m))return invalid();
       state=game.state();terminal=state.winner!==null;
       received.push(m);if(received.length>history)received.shift()
     }
   }
   function lost(){
     const time=now();
     if(loss===null)loss=time;
     if(time-loss>=disconnectGrace){
       if(playing())interrupted('対戦相手と切断されました。コインの増減はありません。');
       else open(packet.table,'接続を確認できませんでした。もう一度卓を選んでください。')
     }
   }
   function tick(){
     if(phase==='idle')return;
     if(phase==='ended'){if(now()>=until)reset();return}
     // A state() snapshot calculates every legal move. Only sample it on
     // turns, never once per animation frame while waiting for the peer.
     if(playing()&&terminal)return;
     if(!playing()&&now()>=until)return open(packet.table,'募集・参加の時間が過ぎました。');
     if(!online())return lost();
     const all=peers(),id=packet.table;
     if(phase==='open'){
       loss=null;
       for(let i=0;i<18;i++){
         const p=peerAt(all,i);
         if(!header(p,id)||p.target!==hero||p.reply!=='j'+packet.ticket)continue;
         phase='accept';opponentTicket=p.ticket;
         packet.target=i;packet.reply='y'+p.ticket;until=now()+handshakeLimit;
         waiting(label(i)+'と接続中…');
         break
       }
       return
     }
     const p=peerAt(all,packet.target);
     if(!header(p,id)||p.ticket!==opponentTicket)return lost();
     if(phase==='request'&&p.target===-1){loss=null;return}
     if(p.target!==hero||p.reply.slice(1)!==packet.ticket){
       if(phase==='request')return open(id,'別の人が先に参加しました。');
       return lost()
     }
     if(phase==='request'&&p.reply[0]==='y')return begin(false);
     if(phase==='accept'&&p.reply[0]==='j'){loss=null;return}
     if(phase==='accept'&&p.reply[0]==='p')return begin(true);
     if(!playing())return lost();
     if(!remoteReady&&p.reply[0]==='y'){
       if(now()>=until)return interrupted('対戦の開始を確認できませんでした。');
       loss=null;return
     }
     if(!'pe'.includes(p.reply[0]))return lost();
     loss=null;remoteReady=true;
     ingest(p.moves);
     if(playing()&&p.reply[0]==='e'&&!terminal)interrupted('対戦相手が退出しました。')
   }
   return {open,tick,frame,leave,cancel,playing}
 }
 w.TNMatch=Object.freeze({create})
})(window);
