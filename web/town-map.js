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
 const gateColors={grass:'#94edac',hall:'#ffacb1',garage:'#ffd17a',pier:'#83e4ff'};
 const gateEntries=Object.entries(gates);
 function gate(c,kind,x,on){
   const accent=gateColors[kind],label=places[kind],width=kind==='garage'?96:80;
   const u=x-width/2,y=on?49:47;
   // Keep the hit area and the text still. The selected button sinks by
   // two pixels while moving and uses a reversed colour scheme.
   const tile=(a,b,l,h,color)=>{
     box(c,a+3,b,l-6,h,color);box(c,a+1,b+1,l-2,h-2,color);box(c,a,b+3,l,h-6,color)
   };
   tile(u,y+2,width,30,'#12162cbb');tile(u,y,width,30,ink);
   tile(u+1,y+1,width-2,27,on?'#fffaea':accent);
   tile(u+2,y+2,width-4,25,on?accent:'#16263d');
   if(!on)box(c,u+4,y+2,width-8,2,'#304662');
   tile(u+4,y+4,21,21,on?ink:'#0b172b');
   icon(c,kind,u+5,y+5,2);
   c.save();c.font='bold 13px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
   c.textBaseline='middle';c.textAlign='center';c.fillStyle=on?ink:'#fffaf2';
   c.fillText(label,x+7,y+15,width-39);
   for(let j=-4;j<=4;j++)box(c,u+width-7-Math.abs(j),y+14+j,3,1,on?ink:accent);
   c.restore()
 }
 function sign(c,x,y,label){
   c.save();
   const width=label.length*13+14,a=Math.round(x-width/2);
   for(const [i,col] of [ink,'#ffe087','#172439'].entries()){
     box(c,a+2+i,y+i,width-4-i*2,24-2*i,col);box(c,a+i,y+2+i,width-2*i,20-2*i,col)
   }
   c.font='bold 13px system-ui,"Noto Sans CJK JP",sans-serif';c.textAlign='center';
   c.textBaseline='middle';c.fillStyle=gold;c.fillText(label,x,y+12,width-7);
   for(let i=0;i<4;i++)box(c,x-3+i,y+24+i,7-2*i,1,ink);
   for(let i=0;i<3;i++)box(c,x-2+i,y+24+i,5-2*i,1,gold);
   c.restore()
 }
 // Screen paint is independent of both the residents and the gameplay RNG.
 // Each splash is a single pixel mask: round edges, running paint, gloss and
 // halftone shadows all meet on the same outline. Cache the stamps, not frames.
 const inks=[
   ['#c84a24','#ff8e1b','#ffbf21','#ffe776','#fffad9'],
   ['#a11960','#e82675','#ff4283','#ff85a1','#fff0e2'],
   ['#1262a2','#00abc1','#0ce1d4','#64ffe0','#edfff9'],
   ['#402278','#682ac1','#9149f4','#bd84ff','#f7eaff']
 ];
 // Threshold, centre, radii, ink. Leave the promenade open at the start.
 const hits=[
   [9,17,20,45,33,0],[12,369,203,39,27,2],
   [21,348,12,43,27,1],[30,19,191,37,31,3],
   [39,103,-4,46,37,2],[47,284,213,57,28,0],
   [54,390,106,50,43,3],[61,198,10,50,38,1],
   [68,2,104,51,50,2],[74,106,217,68,37,1],
   [80,286,22,51,50,3],[85,181,201,46,44,2],
   [90,309,126,73,52,1],[95,85,93,63,47,0],
   [99,296,43,48,27,2],[103,77,181,53,37,3],
   [107,218,143,95,64,3],[111,152,69,76,44,1],
   [115,189,106,94,70,0]
 ];
 const stamps=[];
 function paintStamp(i){
   if(stamps[i])return stamps[i];
   const node=w.document?.createElement('canvas');
   if(!node)return;
   const [,,,a,b,color]=hits[i],swatch=inks[color];
   const half=Math.ceil(a*1.94)+4,high=Math.ceil(b*2.1)+5;
   const W=node.width=half*2,H=node.height=high*2,mask=new Uint8Array(W*H);
   const pen=node.getContext('2d');
   let seed=137+761*i;
   const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   function oval(x,y,rx,ry){
     x+=half;y+=high;
     for(let v=Math.max(2,Math.ceil(y-ry));v<=Math.min(H-4,y+ry);v++){
       const r=Math.sqrt(Math.max(0,1-((v-y)/ry)**2))*rx;
       mask.fill(1,v*W+Math.max(2,Math.round(x-r)),v*W+Math.min(W-2,Math.round(x+r)+1))
     }
   }
   oval(0,0,a,b);
   for(let j=0;j<15;j++){
     const angle=(j+roll()*.76)*Math.PI*2/15,dx=Math.cos(angle)*a,dy=Math.sin(angle)*b;
     const length=1+(j%2!==0?.02:roll()*.48+.08),s=.13+roll()*.15;
     for(let d=.72;d<length;d+=.055){
       const r=s*(1.48-d);
       oval(d*dx,d*dy,a*r,b*r)
     }
     oval(dx*length,dy*length,a*s*.48,b*s*.56);
     const dot=length+.25+roll()*.26,r=1+roll()*a*.057;
     oval(dx*dot,dy*dot,r*1.12,r)
   }
   for(let j=0;j<4;j++){
     const x=(j-1.6+roll()*.47)*a/2,end=b*(1.07+roll()*.8),r=Math.max(1.5,a*(.04+roll()*.05));
     for(let z=b*.3;z<end;z+=1)oval(x,z,r*(1+Math.max(0,1-z/b)*2),2);
     oval(x,end,r*1.36,r*1.52)
   }
   // Quantised light from upper left, inked lower rim and a staggered dot screen.
   const palette=['',ink,...swatch];
   for(let y=2;y<H;y++){
     let last=0,start=0;
     for(let x=1;x<W;x++){
       const k=y*W+x;
       let tone=0;
       if(mask[k]){
         const side=(y-high)/b+(x-half)/a*.36;
         tone=!mask[k+W*3+1]?2:!mask[k-W*2-1]?5:side>.58?3:4;
         if(tone===4&&side>.25&&(x+(y&4))%8<2&&y%4<2)tone=3;
         if(tone===4&&!mask[k-4*W-3]&&side<-.3&&(x+y)%31<17)tone=6
       }else if(mask[k-1]||mask[k+1]||mask[k+W]||mask[k-2*W]||mask[k-W-1])tone=1;
       if(tone!==last||x===W-1){
         if(last)box(pen,start,y,x-start,1,palette[last]);
         start=x;last=tone
       }
     }
   }
   return stamps[i]={node,mask}
 }
 // The mess has its own grinning, caramel-coloured mascot, never a costume.
 const swirl=[
   '             ###          ',
   '            #hhb#         ',
   '           #hwwhb#        ',
   '          #hwhhho#        ',
   '        ##hhhhhoob#       ',
   '      ##hwwhhooobb#       ',
   '     #hwwhhooobbbb#       ',
   '    #hwhhoobbbbbbbo#      ',
   '    #hhooobbbboohhhb#     ',
   '    #oobbboohhwwhhhob#    ',
   '    #bbbhhwwhhhhhoooob#   ',
   '   ##ohhwhhhhhhoooooob#   ',
   '  #hwhhho###hooo###obb#   ',
   ' #hwhhhoo###oooo###oobb#  ',
   ' #hhhoooo###oooo###ooobb# ',
   '#hhoooppoooiiiiiiooppobb# ',
   '#hooooppoooiwwwwiooooobb# ',
   '#oooooooooobiiiiboooobbb# ',
   ' #oooooobbbbbbbbbbbbbbd#  ',
   ' #bbbbbbbbbbdddddddddd#   ',
   '  ####################    '
 ];
 const toffee={'#':ink,h:'#ffb956',o:'#db7228',b:'#923537',d:'#592443',w:'#fff6da',i:'#30182c',p:'#ff8283'};
 function emblem(c,x,y,k){
   const pixels=[];
   swirl.forEach((row,v)=>[...row].forEach((ch,u)=>{if(toffee[ch])pixels.push([x+(u-12)*k,y+(v-10)*k,toffee[ch]])}));
   for(const [a,b] of pixels)box(c,a-k-1,b-k,k*3+2,k*3+3,ink);
   for(const [a,b] of pixels)box(c,a-k,b-k,k*3,k*3,cream);
   for(const [a,b,col] of pixels)box(c,a,b,k,k,col)
 }
 const badges=[];
 function badge(c,x,y,k){
   if(!badges[k]){
     const node=w.document.createElement('canvas');node.width=30*k;node.height=26*k;
     emblem(node.getContext('2d'),15*k,12*k,k);badges[k]=node
   }
   c.drawImage(badges[k],x-15*k,y-12*k)
 }
 function dirty(c,n,t){
   if(!n||!w.document?.createElement)return;
   c.save();c.imageSmoothingEnabled=false;
   const layers=[];
   for(let i=0;i<hits.length;i++){
     const [start,x,y]=hits[i];
     if(n<start)break;
     const {node:mark,mask}=paintStamp(i),u=Math.min(1,(n-start)/.83);
     const size=.34+.66*(1-(1-u)**3)+.055*Math.sin(Math.PI*u);
     const a=Math.round(mark.width*size/2),b=Math.round(mark.height*size/2);
     c.drawImage(mark,x-a,y-b,2*a,2*b);
     layers.push({x:x-a,y:y-b,w:2*a,h:2*b,mask,mw:mark.width,mh:mark.height})
   }
   function sticker(x,y,k){
     badge(c,x,y,k);layers.push({x:x-14*k,y:y-11*k,w:29*k,h:24*k})
   }
   if(n>=12&&n<68)sticker(23,21,1);
   if(n>=95&&n<115)sticker(85,93,2);
   if(n>=116)sticker(190,105+Math.round(2*Math.sin(t*.004)),3);
   for(const [threshold,x,y] of [[12,45,19],[22,325,23],[47,290,203],[69,39,115],[92,351,167],[96,121,86],[116,246,87],[116,142,133],[116,228,69]]){
     if(n<threshold)break;
     const r=Math.round(3+2*Math.sin(t*.005+x));
     box(c,x-r,y-1,r*2+1,3,cream);box(c,x-1,y-r-2,3,r*2+5,cream);
     box(c,x-2,y-2,5,5,cream)
   }
   c.restore();return layers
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
   if(home)y=Math.max(84,Math.min(86,y));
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
   c.restore();return {x,y,w:width,h:27}
 }
 // Resolve in screen space. The foreground visitor art never gets a player
 // tag, and drawing labels must not mutate snapshots or online avatars.
 function nameplates(c,people,selected,home,bubble,quiet){
   const live=people.map((p,i)=>({p,i})).filter(e=>e.p);
   const claimed=[],badges=[],dense=quiet||live.length>9;
   const colors={food:'#ffc469',water:'#76deff',toilet:'#d7b1ff'};
   const text={food:'飯',water:'水',toilet:'WC'};
   const height=dense?13:17,unit=dense?9:12;
   c.save();c.textBaseline='middle';c.textAlign='center';
   live.sort((a,b)=>a.i===selected?-1:b.i===selected?1:a.p.y-b.p.y);
   for(const {p,i} of live){
     const mine=i===selected,x=Math.round(p.x),name=w.TNTown?.names?.[i]||'仲間'+(i+1);
     const kind=p.online||p.action||p.service?'':w.TNTown?.required?.(p,'toilet')?'toilet':p.need;
     if(quiet&&!mine&&!p.online&&!p.talking&&!p.weak&&kind!=='toilet')continue;
     const badge=p.online?'Lv.'+Math.max(1,Math.min(999,Math.floor(Number(p.level)||1))):text[kind];
     const extra=badge?(p.online?30:17):0;
     const size=Math.min(dense?42:78,[...name].length*unit)+6,width=size+extra;
     const y=Math.round(p.y)-(p.vehicle?3:0)-(p.style?.[3]||p.style?.[0]?39:35)-height;
     const bounded=u=>Math.max(2,Math.min(382-width,u));
     const center=bounded(Math.round(x-width/2));
     let best=Infinity,boxX=center,boxY=y;
     for(let r=0;r<=(dense?6:4)&&best>0;r++){
       const v=Math.max(home?83:2,y-r*(height+2));
       for(const off of [0,-5,5,-12,12,-22,22,-34,34,-49,49,-61,61]){
         const u=bounded(center+off);
         let score=Math.abs(u-center)+r*23;
         if(bubble&&v<bubble.y+bubble.h&&v+height>bubble.y&&u<bubble.x+bubble.w&&u+width>bubble.x)score+=dense?100:300;
         const tip=Math.max(u+4,Math.min(u+width-5,x));
         if(score>=best)continue;
         for(const a of claimed){
           // Never choose a leader through a neighbour's text when a
           // short lateral offset is available.
           if(v+height<=a.y&&y+height>a.y&&Math.max(tip,x)>=a.x&&Math.min(tip,x)<a.x+a.w)score+=132;
           if(v<a.y+height+1&&v+height+1>a.y){
             const overlap=Math.min(u+width,a.x+a.w)-Math.max(u,a.x)+1;
             if(overlap>0)score+=500+overlap*10
           }
         }
         for(const {p:q} of live)if(q!==p&&u<q.x+10&&u+width>q.x-10&&v<q.y-9&&v+height>q.y-32)score+=86;
         if(score<best){best=score;boxX=u;boxY=v}
       }
     }
     const left=boxX,top=boxY,bottom=top+height;
     claimed.push({i,x:left,y:top,w:width,h:height});
     const tip=Math.max(left+4,Math.min(left+width-5,x));
     const accent=mine?'#ffe073':p.online?'#6dffcb':accents[i%accents.length];
     if(bottom<y+height-2||Math.abs(tip-x)>3){
       const steps=Math.max(y+height+1-bottom,Math.abs(tip-x));
       for(let j=0;j<steps;j++){
         const a=tip+(x-tip)*j/steps,b=bottom+(y+height+1-bottom)*j/steps;
         box(c,a-1,b,3,2,ink);box(c,a,b,1,1,accent)
       }
     }
     badges.push({left,top,bottom,width,mine,accent,tip,name,size,badge,extra,kind,p})
   }
   // Draw all small pointers first, then the opaque plates over them.
   for(const {left,top,bottom,width,mine,accent,tip,name,size,badge,extra,kind,p} of badges){
     box(c,left+1,top,width-2,height,ink);box(c,left,top+2,width,height-4,ink);
     box(c,left+2,top+1,width-4,1,accent);
     if(mine){
       box(c,left+1,top+2,width-2,height-3,accent);
       box(c,left+3,top+1,width-6,1,'#fffbd5')
     }
     box(c,tip-3,bottom-1,7,2,ink);box(c,tip-1,bottom+1,3,2,ink);box(c,tip-1,bottom-1,3,2,accent);
     c.font='bold '+unit+'px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
     c.fillStyle=mine?ink:'#fffbef';c.fillText(name,left+size/2,top+height/2+1,size-5);
     if(badge){
       box(c,left+size-1,top+2,extra,height-3,p.online?'#74efc8':colors[kind]);
       c.fillStyle=ink;c.font='bold 10px system-ui,"Noto Sans CJK JP",sans-serif';
       c.fillText(badge,left+size-1+extra/2,top+height/2+1,extra-2)
     }
   }
   c.restore();return claimed
 }
 // A dotted trail and a faceted way marker show exactly where the tap landed.
 // Draw beneath feet, so no glints or markers intercept taps on characters.
 function route(c,p,t){
   if(!p?.goal||(!p.destination&&!p.service))return;
   const x=Math.round(p.goal.x),y=Math.round(p.goal.y),dx=x-p.x,dy=y-p.y;
   const distance=Math.hypot(dx,dy);
   if(distance<10)return;
   const accent=gateColors[p.destination]||gold;
   for(let n=15+(t*25)%12;n<distance-12;n+=12){
     const u=p.x+dx*n/distance,v=p.y+dy*n/distance;
     box(c,u-2,v-1,5,4,'#151d34ac');box(c,u-1,v-1,3,2,cream)
   }
   const radius=11+Math.round(2*Math.sin(t*7));
   for(let j=-5;j<=5;j++){
     const r=Math.round(radius*(1-Math.abs(j)/5));
     box(c,x-r-2,y+j,5,3,ink);box(c,x+r-2,y+j,5,3,ink)
   }
   for(let j=-5;j<=5;j++){
     const r=Math.round(radius*(1-Math.abs(j)/5));
     box(c,x-r-1,y+j+1,3,1,accent);box(c,x+r-1,y+j+1,3,1,accent)
   }
   const top=y-16-Math.round(2*Math.sin(t*7));
   for(let j=0;j<8;j++)box(c,x-7+j,top+j,15-j*2,2,ink);
   for(let j=0;j<6;j++)box(c,x-5+j,top+j+1,11-j*2,1,j?accent:cream)
 }
 const frames=new WeakMap();
 // A hit uses the same frame as the visible name labels. Do not derive it
 // from the next simulation tick or from the ordering of the roster.
 function pick(tags,x,y){
   const frame=frames.get(tags),none={kind:'none'};
   if(!frame||!Number.isFinite(x+y)||x<0||x>=384||y<0||y>=216)return none;
   const {people,locals,bubble,paint}=frame;
   const inside=a=>a&&x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;
   // Use the cached local alpha mask, never synchronous canvas readback.
   if(paint)for(const layer of paint)if(inside(layer)){
     const {mask,mw,mh}=layer;
     if(!mask||mask[Math.floor((x-layer.x)*mw/layer.w)+mw*Math.floor((y-layer.y)*mh/layer.h)])return {kind:'paint'}
   }
   for(let j=tags.length-1;j>=0;j--)if(inside(tags[j]))return {kind:'crew',i:tags[j].i};
   if(inside(bubble))return none;
   if(!frame.quiet&&y>=39&&y<83){
     let key='',dist=Infinity;
     for(const [k,u] of gateEntries){
       const dx=Math.abs(x-u);
       if(dx<dist&&dx<=(k==='garage'?51:46)){key=k;dist=dx}
     }
     return key?{kind:'gate',id:key}:none
   }
   if(y<83)return none;
   // Direct sprite contacts take precedence over padded hit regions. A
   // standing person obscures a passer-by at the same point. Otherwise
   // resolve competing tap margins by distance to the nearest visible art.
   let hit=null,best=Infinity,depth=-Infinity;
   function offer(candidate,dx,dy,padding,z){
     const d=dx*dx+dy*dy;
     if(d<=padding*padding&&(d<best||d===best&&z>=depth)){
       best=d;depth=z;hit=candidate
     }
   }
   for(const v of locals){
     const dx=Math.abs(x-v.x),dy=v.y-y,candidate=v.open?{kind:'local',id:v.id}:none;
     offer(candidate,Math.max(0,dx-10),Math.max(0,-dy,dy-32),11,-1);
     if(v.open)offer(candidate,Math.max(0,dx-6),Math.max(0,Math.abs(dy-39)-5),8,-1)
   }
   people.forEach((p,i)=>{
     if(!p)return;
     const dx=Math.abs(x-p.x),dy=p.y-y;
     offer({kind:'crew',i},Math.max(0,dx-9),Math.max(0,-dy,dy-32),12,p.y)
   });
   for(const a of tags)offer({kind:'crew',i:a.i},Math.max(0,a.x-x,x-a.x-a.w),Math.max(0,a.y-y,y-a.y-a.h),8,220);
   return hit||(y>=145?{kind:'ground'}:none)
 }
 function draw(c,s,now,hour,tail,wipe,behind,options={}){
   const {area,selected}=s,people=residents(s),t=now/1000;
   const quiet=area==='home'&&!!options.quiet;
   // A short conversation every 16 seconds leaves the skyline unobstructed.
   const phase=now%16000-11900;
   const talk=quiet?(phase>=0&&phase<3200?speaker(people,s,Math.floor(now/16000)*4800+phase):null):speaker(people,s,now);
   people.forEach((p,i)=>{if(p)people[i]={...p,labelled:true,talking:i===talk?.index}});
   let locals=[];
   c.save();c.imageSmoothingEnabled=false;
   if(area==='home'){
     w.TNTownArt.draw(c,{people,now,hour,selected,quiet,district:options.district,behind:(canvas,time)=>{
       route(canvas,people[selected],time);
       const markers=behind?.(canvas,time);
       if(Array.isArray(markers))locals=markers
     }});
     if(!quiet)for(const [key,x] of gateEntries)gate(c,key,x,key===people[selected]?.destination)
   }else{
     if(area==='room'||area==='casino'){
       w.TNInteriors.draw(c,{area,now,hour,room:s.room,vehicle:s.vehicle})
     }else{
       w.TNAreas.draw(c,{area,now,hour});
       if(area==='grass')sign(c,192,60,'草むらを探す');
       else sign(c,192,28,area==='garage'?'コイン走行':'スロット台')
     }
     route(c,people[selected],t);
     people.map((p,i)=>({p,i})).filter(({p})=>p).sort((a,b)=>a.p.y-b.p.y)
       .forEach(({p,i})=>w.TNTownArt.driver(c,p,i,t,i===selected))
   }
   if(s.buddy&&people[selected]&&tail){
     const x=Math.round(tail.x),y=Math.round(tail.y);
     box(c,x-9,y-1,18,3,'#1d173577');
     w.TNWild.sprite(c,s.buddy,x,y+Math.round(1.5*Math.sin(7*t)),1,now,tail.dir)
   }
   const bubble=talk&&speech(c,talk,people,area==='home');
   if(area!=='home')sign(c,34,181,'← 広場');
   const tags=nameplates(c,people,selected,area==='home',bubble,quiet);
   const paint=dirty(c,s.mess,now);
   if(area==='home'&&!wipe)frames.set(tags,{people,locals,bubble,paint,quiet});
   if(wipe>0){
     for(let x=0;x<384;x+=12)box(c,x,0,Math.ceil(12*wipe),216,ink)
   }
   c.restore();return tags
 }
 w.TNTownMap=Object.freeze({draw,dirty,icon,gates,places,residents,speaker,pick})
})(window);
