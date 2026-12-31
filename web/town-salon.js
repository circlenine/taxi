// Street salon: drafts are disposable. Only the labelled purchase button can
// spend town coins, and a purchased item can be worn again at no cost.
(function(w){
 'use strict';
 const groups=[
   ['髪型','いつもの','ツンツン','リーゼント','刈り上げ','ふわパーマ','お団子'],
   ['髪色','地毛','栗色','金髪','ローズ','海色','銀髪'],
   ['服装','私服','祭り法被','ジャージ','浴衣','つなぎ','礼服'],
   ['帽子','いつもの','ニット','王冠','猫耳','キャップ','シルク帽'],
   ['メガネ','いつもの','丸メガネ','サングラス','眼帯','ゴーグル','星メガネ'],
   ['小物','なし','ヘッドホン','マフラー','天使の羽','かばん','星のオーラ']
 ];
 const costs=[[0,10,20,12,20,25],[0,8,15,15,15,22],[0,25,18,35,25,40],
   [0,12,60,24,18,35],[0,10,20,15,25,24],[0,24,15,50,18,75]];
 const keys=['hair','color','coat','hat','eyes','extra'];
 function clean(style){
   return groups.map((_,i)=>{
     const n=Array.isArray(style)?style[i]:0;
     return Number.isInteger(n)&&n>0&&n<=5?n:0
   })
 }
 function owned(closet){
   const items=new Set();
   const prior=Array.isArray(closet)?closet:
     closet&&typeof closet==='object'?Object.keys(closet).filter(k=>closet[k]===true):[];
   for(const k of prior){
     if(typeof k!=='string')continue;
     const pair=/^([0-5]|hair|color|coat|hat|eyes|extra)[:./_-]([1-5])$/.exec(k);
     if(pair)items.add((pair[1].length===1?pair[1]:keys.indexOf(pair[1]))+':'+pair[2])
   }
   return Array.from(items)
 }
 function preview(c,id,style,person={}){
   c.save();c.imageSmoothingEnabled=false;
   function box(x,y,d,h,k){c.fillStyle=k;c.fillRect(x,y,d,h)}
   box(0,0,92,114,'#101529');box(1,1,90,112,'#cf984b');box(3,3,86,108,'#4e3753');
   for(let j=0;j<23;j++)box(5,5+j*4,82,4,'hsl('+(212+j)+', 38%, '+(24+j)+'%)');
   for(let j=0;j<8;j++)for(const u of [6,80]){
     box(u-1,8+j*12,7,7,'#b96847');box(u,9+j*12,5,5,'#ffce75');box(u+1,9+j*12,3,3,'#fff9cf')
   }
   box(5,97,82,12,'#352947');box(19,99,54,6,'#805268');box(25,100,42,2,'#b87571');
   c.translate(46,103);c.scale(2.7,2.7);
   w.TNTownArt.driver(c,{x:0,y:0,dir:1,style:clean(style),injury:person.injury,zombie:!!person.zombie},id,.2,false);
   c.restore()
 }
 function open(s,ui){
   const id=s.selected,person=s.people[id],base=clean(s.style||person.style);
   const draft=base.slice(),name=w.TNTown?.names?.[id]||'あなた';
   let focus=0,closed=false;
   function receipt(){
     const have=new Set(owned(s.closet));
     base.forEach((n,g)=>{if(n)have.add(g+':'+n)});
     const add=[];let price=0;
     draft.forEach((n,g)=>{
       if(n&&!have.has(g+':'+n)){add.push(g+':'+n);price+=costs[g][n]}
     });
     return {have,add,price}
   }
   function pay(){
     if(closed||id!==s.selected||!Number.isSafeInteger(s.coins))return;
     const {price,have,add}=receipt();
     if(s.coins<price||!draft.some((n,i)=>n!==base[i]))return;
     closed=true;s.coins-=price;s.style=draft.slice();person.style=draft.slice();
     s.closet=[...have,...add];
     ui.close();ui.persist(name+'の着替え完了！'+(price?'　−'+price+'枚':''))
   }
   function grid(cols,items){
     const node=document.createElement('div');
     node.style.cssText='display:grid;grid-template-columns:repeat('+cols+',minmax(0,1fr));gap:4px;min-width:0;flex:1';
     node.append(...items);return node
   }
   function choice(id,label,k,active,fn){
     const b=ui.button(id,label,fn);
     b.setAttribute('aria-pressed',String(active));
     b.style.cssText='padding:1px;min-height:'+k+'px;white-space:pre-line;font-size:12px;line-height:1.28;'+
       (active?'background:#174743;color:#b9ffdf;border-color:#7bdfbc':'');
     return b
   }
   function refresh(){
     if(closed)return;
     const {price,have,add}=receipt(),changed=draft.some((n,i)=>n!==base[i]);
     const tabs=grid(3,groups.map(([label],g)=>choice('salon-tab-'+g,label+(draft[g]!==base[g]?' •':''),44,g===focus,()=>{focus=g;refresh()})));
     const image=ui.picture(92,114,c=>preview(c,id,draft,person));
     image.style.cssText='display:block;width:min(31%,100px);height:auto;image-rendering:pixelated';
     const options=grid(2,groups[focus].slice(1).map((label,n)=>{
       const cost=n&&!have.has(focus+':'+n)?costs[focus][n]:0;
       return choice('salon-pick-'+n,label+'\n'+(cost?cost+'枚':base[focus]===n?'装着中':'無料'),44,n===draft[focus],()=>{draft[focus]=n;refresh()})
     }));
     const line=ui.text(name+'　所持 '+s.coins+'枚　'+(price?'新規 '+add.length+'点 '+price+'枚':'購入済みは何度でも無料'));
     line.style.cssText='font-size:12px;text-align:center;margin:3px 0;padding:0';
     const cancel=ui.button('salon-reset','元に戻す',()=>{draft.splice(0,6,...base);refresh()});
     cancel.disabled=!changed;
     const yes=ui.button('salon-apply',price>s.coins?(price-s.coins)+'枚不足':price?price+'枚で購入・着用':'無料で着替え',pay);
     yes.disabled=!changed||price>s.coins;yes.className='tc-special';
     yes.style.flex='1.55';
     ui.modal('美容室',tabs,ui.row(image,options),line,ui.row(cancel,yes))
   }
   refresh()
 }
 w.TNSalon=Object.freeze({clean,owned,open,preview})
})(window);
