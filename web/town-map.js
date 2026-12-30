// Walking districts, signs and the town-wide mess. All graphics are procedural.
(function(w){
 'use strict';
 const places={home:'みんなの街',grass:'草むら',hall:'遊技場',garage:'ドライブ',pier:'釣り場',room:'マイルーム',casino:'カジノ'};
 const gates={grass:43,hall:138,garage:241,pier:342};
 const ink='#16192e',cream='#fff4d1',gold='#ffd574';
 function box(c,x,y,a,b,color){
   c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),a,b)
 }
 const icons={
   home:['....w....','...wwh...','..rrwhr..','.rrrrrrr.','rrhhhhhrr','.yywbwyy.','.yhwbwhy.','.yywbwyy.','.hhhhhhh.'],
   grass:['.......g.','...l..gg.','g..ll.gg.','gg.lggl.g','gggglg.gg','.gdglggg.','..ddggd..','..dhhdd..'],
   hall:['.rrrrrrr.','.ryyyyyr.','.bbbbbbb.','.wwwwwwbR','.wrwrwwwR','.bbbbbbby','.yyyyyyy.','.rbbbbbr.','.rrrrrrr.'],
   garage:['...yyy...','..yyryy..','.bbbbbbb.','.wssbssw.','.ssbbbbw.','byyyyyyyb','wwyyyyyww','bbbyyybbb','.b.....b.'],
   pier:['.......s.','..hl...s.','.gggggss.','lgsbwgggg','lgswwwwww','.gsssws..','..ss.....','s...s..ss','.sss.ss..'],
   casino:['..ryyry..','.ywwwwwy.','rwrrwrrwr','ywrwwwrwy','rwwwrwwwr','ywwrrrwwy','rywwwwwyr','.ywrrrwy.','..yryry..'],
   room:['....y....','...yyy...','..yyyyy..','.rrhhhrR.','rrwwwwwrr','.hooyyoh.','.hwwyywh.','.hooyyoh.','.hhhhhhh.'],
   auto:['..ggggg..','.g.....g.','g..w....g','g..ww...g','g..www..g','g..ww...g','g..w....g','.g.....g.','..ggggg..'],
   salon:['.w.....w.','.ww...ww.','..ww.ww..','...www...','....y....','..rr.rr..','.r..r..r.','.r..r..r.','..rr.rr..'],
   broom:['.......y.','......y..','.....y...','...hry...','..hhrr...','.hhyyyr..','.yhyyr...','yyyy.....','yy.......'],
   book:['.hhhhhh..','ryyyyyyr.','ryrhhryr.','ryyyyyyr.','ryooooyr.','ryyyyyyr.','rwwwwwwr.','.rrrrrr..'],
   radio:['..g...g..','.g..gl.g.','g..ggl..g','g.yyyl..g','g.yyyl..g','.g..gl.g.','..g...g..','...y.....','...hy....']
 };
 function icon(c,id,x=0,y=0,k=2){
   const colors={w:cream,y:gold,r:'#e86651',R:'#ffac8e',g:'#4abc84',l:'#adfa89',h:'#fc933d',s:'#78d3f4',b:'#384769',o:'#bd6142',d:'#237060'};
   (icons[id]||[]).forEach((row,j)=>[...row].forEach((ch,i)=>{
     if(colors[ch])box(c,x+i*k,y+j*k,k,k,colors[ch])
   }))
 }
 function sign(c,x,y,label,kind){
   c.save();
   const width=kind?label.length*13+32:label.length*13+14,a=Math.round(x-width/2);
   for(const [i,col] of [ink,kind?'#dac19a':'#ffe087','#172439'].entries()){
     box(c,a+2+i,y+i,width-4-i*2,24-2*i,col);box(c,a+i,y+2+i,width-2*i,20-2*i,col)
   }
   if(kind)icon(c,kind,a+5,y+3,2);
   c.font='bold 13px system-ui,"Noto Sans CJK JP",sans-serif';c.textAlign='center';
   c.textBaseline='middle';c.fillStyle=kind?cream:gold;c.fillText(label,x+(kind?10:0),y+12,width-(kind?25:7));
   for(let i=0;i<4;i++)box(c,x-3+i,y+24+i,7-2*i,1,ink);
   for(let i=0;i<3;i++)box(c,x-2+i,y+24+i,5-2*i,1,gold);
   c.restore()
 }
 const pile=['.......#......','......#y#.....','.....#wyy#....','....#yyyyd#...','...#yhhddd#...','...#dddddd#...','..#wyyyyyyy#..','.#wyyhhhhddd#.','.#yhhddddddd#.','..#dddddddd#..','.#wyyyyyyyyy#.','#wyyhhhhhhddd#','#yhhddddddddd#','.############.'];
 let stain;
 function dirty(c,n,t){
   if(!n)return;
   if(!stain){
     const node=w.document?.createElement('canvas');
     if(!node)return;
     node.width=28;node.height=28;
     const pen=node.getContext('2d');
     const colors={'#':'#402035',w:'#ffe09b',h:'#bc6534',y:'#de8842',d:'#85412d'};
     pile.forEach((row,j)=>[...row].forEach((ch,i)=>{if(colors[ch])box(pen,i*2,j*2,2,2,colors[ch])}));
     stain=node
   }
   c.save();c.imageSmoothingEnabled=false;
   for(let i=0;i<Math.floor(n);i++){
     const k=i*53%120,x=(k%15)*26-2,y=Math.floor(k/15)*27-1;
     c.drawImage(stain,x+Math.round(2*Math.cos(k*42)),y+Math.round(1.5*Math.sin(t/380+k)));
     if(i%4===1){
       box(c,x+10,y-(t/170+k)%7,2,4,'#ffe999');box(c,x+14,y-(t/170+k)%7-1,2,3,'#f7da6f')
     }
   }
   c.restore()
 }
 // Match a visitor to their member index, never to the sprite they share.
 // Never project a hidden resident's needs or speech onto their remote player.
 function residents(s){
   return s.people.map((p,i)=>{
     if(i===s.selected)return !p||p.below?null:{...p,style:s.style||p.style,vehicle:s.vehicle||0};
     const r=s.remote?.[i];
     if(!r)return s.area==='home'&&p&&!p.below?p:null;
     if(r.below||r.area!==s.area||!Number.isFinite(r.x)||!Number.isFinite(r.y))return null;
     return {x:Math.max(19,Math.min(365,r.x)),y:Math.max(118,Math.min(202,r.y)),
       dir:r.dir===-1?-1:1,walking:!!r.walking,vehicle:r.vehicle,online:true,level:r.level,
       style:r.style,zombie:!!r.zombie,injury:r.injury}
   })
 }
 const voices=[
   ['一発、決めたろか！','あの橋、抜け道やで','焼きたてが一番や！','ええ風、吹いとるな','次は俺が先頭や！','今日は歩いて帰るわ'],
   ['琵琶湖が恋しいなあ','今、魚跳ねへんかった？','水面、きれいやなぁ','一本早い船に乗ろか','橋の下、涼しいで','あと一投だけ、な？'],
   ['ネクタイ、曲がってへん？','今日も時間ぴったりや','一手先、読んどこか','靴、磨いといて正解や','この道、任せとき！','忘れ物あらへんか？'],
   ['伊勢うどん食べたいな','ちょっと一息つこに','ええ匂いしとるやん','おやつ半分あげよか？','お伊勢さんも行こに','えらい賑やかやなぁ'],
   ['帽子、飛びそうじゃ！','こっちの景色もええのう','ええ店見つけたけえ','お好み焼きはそば入りよ','その一手、待っとった！','あの雲、鯉みたいじゃ'],
   ['これが大阪でんがな？','なんでやねん、だよ！','信州そばもあるんやろ？','えーと、まいどですわ！','たこ焼き、丸いじゃん！','ほな、行くでござる！']
 ];
 const needs={
   food:['腹ぺこや！ ごはん頼む！','おにぎり、残ってる？','先にごはんにしよか','お腹すいたに〜','飯にしようや！','ごはん、くれへんかね？'],
   water:['水、ひと口くれへん？','水筒、空っぽや…','お水、お願いできる？','お水が飲みたいなぁ','喉カラカラじゃ！','水分補給でんがな！'],
   toilet:['あかん！ トイレや！','トイレ、どっちやった？','急ぎでトイレ頼むわ！','トイレ行きたいに…','トイレが先じゃけえ！','トイレ、マジ急ぎやで！']
 };
 // Keep the voice shuffle independent of the games' draw sequences.
 const seed=Date.now()&65535;
 const deck=voices.map((pool,i)=>{
   let n=seed+(i+1)*257;
   const lines=pool.slice();
   for(let j=lines.length-1;j>0;j--){
     n=(Math.imul(n,1664525)+1013904223)>>>0;
     const k=Math.floor(n*(j+1)/4294967296);
     [lines[j],lines[k]]=[lines[k],lines[j]]
   }
   return lines
 });
 const accents=['#77d9ff','#7eeab5','#ff94bd','#ffac60','#cbadff','#ecebff'];
 const newcomer=[
   ['橋から船が見えるよ','今度、対戦しよう！','あっ、虹が出そう','ここ、風が気持ちいいね','橋の向こうまで歩こう','川辺でひと休みしよう'],
   ['あの草むら、動いた！','大物が釣れそうだね','今日も賑やかだね','夜店、もう開いたかな？','どこに出かけようかな','みんなで走ってみたいな']
 ];
 // One speaker at a time. Cycle through all eligible residents before
 // repeating a name, changing each resident's line on every lap.
 function speaker(people,s,now){
   const slot=Math.floor(now/4800),at=now%4800;
   if(at>=3680)return null;
   const ids=[];
   people.forEach((p,i)=>{if(p&&!p.online&&(i!==s.selected||s.auto))ids.push(i)});
   if(!ids.length)return null;
   const index=ids[(slot+seed)%ids.length],p=people[index],pool=deck[index]||newcomer[index%2];
   const offset=deck[index]?3*index:Math.floor(index/2);
   const lap=Math.floor(slot/ids.length);
   const line=p.zombie?['うぅ…ここはどこや？','ぼんやりする…','誰か…助けて…'][lap%3]:
     p.action?'ありがとう！':needs[p.need]?.[index%voices.length]||pool[(lap*5+seed+offset)%pool.length];
   return {index,p,line,at}
 }
 function speech(c,{index,p,line,at},people,home){
   c.save();
   const name=w.TNTown?.names?.[index]||['ダイスケ','シュン','カイト','アナル','ジンキチ','ポンコツ'][index]||'街の仲間';
   const tag=13*Math.min(8,[...name].length)+10,width=Math.min(376,tag+line.length*13+19);
   const x=Math.round(Math.max(3,Math.min(381-width,p.x-width/2)));
   const a=Math.round(Math.max(x+9,Math.min(x+width-10,p.x)));
   let y=Math.round(p.y-(p.need?79:71)-(p.vehicle?3:0)-Math.min(4,at/40)+Math.sin(at*.004));
   // Leave a gap for the nearby players' needs and visitor markers.
   for(const q of people)if(q&&q.x>=x-18&&q.x<=x+width+18){
     y=Math.min(y,Math.round(q.y-(q.online||q.need?74:61)-(q.vehicle?3:0)))
   }
   if(home)y=Math.max(84,y);
   const shade=p.zombie?'#d2e892':p.need?'#ffe3aa':'#fff7df',accent=accents[index%accents.length];
   const edge=(u,v,l,h,k)=>{
     box(c,u+3,v,l-6,h,k);box(c,u+1,v+1,l-2,h-2,k);box(c,u,v+3,l,h-6,k)
   };
   edge(x+1,y+2,width,25,'#19173096');edge(x,y,width,25,ink);
   edge(x+2,y+2,width-4,21,shade);
   for(let j=0;j<7;j++)box(c,a-6+j,y+25+j,13-j*2,1,ink);
   for(let j=0;j<6;j++)box(c,a-5+j,y+23+j,11-j*2,1,shade);
   edge(x+4,y+4,tag,17,ink);
   c.font='bold 12px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=accent;c.fillText(name,x+4+tag/2,y+13,tag-3);
   c.fillStyle=ink;c.font='bold 13px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
   c.fillText(line,x+tag+9+(width-tag-15)/2,y+13,width-tag-15);
   c.restore()
 }
 function draw(c,s,now,hour,tail,wipe){
   const {area,selected}=s,people=residents(s),t=now/1000;
   const talk=speaker(people,s,now);
   if(talk)people[talk.index]={...talk.p,talking:true};
   c.save();c.imageSmoothingEnabled=false;
   if(area==='home'){
     w.TNTownArt.draw(c,{people,now,hour,selected});
     for(const [key,x] of Object.entries(gates))sign(c,x,54+Math.round(1.5*Math.sin(t*2+x)),places[key],key)
   }else{
     if(area==='room'||area==='casino'){
       w.TNInteriors.draw(c,{area,now,hour,room:s.room,vehicle:s.vehicle})
     }else{
       w.TNAreas.draw(c,{area,now,hour});
       if(area==='grass')sign(c,192,60,'草むらを探す');
       else sign(c,192,28,area==='garage'?'コイン走行':'スロット台')
     }
     people.map((p,i)=>({p,i})).filter(({p})=>p).sort((a,b)=>a.p.y-b.p.y)
       .forEach(({p,i})=>w.TNTownArt.driver(c,p,i,t,i===selected))
   }
   if(s.buddy&&people[selected]&&tail){
     const x=Math.round(tail.x),y=Math.round(tail.y);
     box(c,x-9,y-1,18,3,'#1d173577');
     w.TNWild.sprite(c,s.buddy,x,y+Math.round(1.5*Math.sin(7*t)),1,now,tail.dir)
   }
   if(talk)speech(c,talk,people,area==='home');
   if(area!=='home')sign(c,34,181,'← 広場');
   dirty(c,s.mess,now);
   if(wipe>0){
     for(let x=0;x<384;x+=12)box(c,x,0,Math.ceil(12*wipe),216,ink)
   }
   c.restore()
 }
 w.TNTownMap=Object.freeze({draw,dirty,icon,gates,places,residents,speaker})
})(window);
