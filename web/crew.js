// Pure garage/economy rules. Never write to the business ledger.
(function (root) {
  'use strict';
  const crew = [
    ['dai','ダイスケ','4556'], ['shun','シュン','1364'], ['kai','カイト','7143'],
    ['ana','アナル','5689'], ['jin','ジンキチ','773'], ['pon','ポンコツ','855']
  ].map(([id,name,plate])=>({id,name,plate,
    model:id==='ana'?'sienta':id==='pon'||id==='jin'?'jpn':'crown',
    paint:'#090a0c'}));
  function member(label) {
    const key = String(label||'').normalize('NFKC').replace(/[・\s]/g,'')
      .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
    const k = /^(マーク|ポンコツ)/.test(key) ? 'ポンコツ' :
      /^(ダイキチ|ダイスケ)/.test(key) ? 'ダイスケ' : key.replace(/(クン|サン|様)$/,'');
    return crew.find(c => c.name === (k==='ジン'?'ジンキチ':k));
  }
  const odds=[55,27,12,5,1], cost=100, refund=30;
  const catalog=[];
  // Slot, design, finish. Rarity is a small advantage, not a prerequisite for winning.
  function add(slot, entries) {
    for (const [i,[name,color,style,tier]] of entries.entries()) {
      const f = tier + 2;
      const mods = {
        paint:[1,1,1], glow:[1,1,2],
        wing:style==='duck'?[f+2,f,1]:style==='gt'?[f+4,f-2,2]:[f,f+3,2],
        wheels:style==='rally'?[2,f+4,f]:style==='track'?[f+2,f+2,2]:[f,f+1,4],
        gadget:style==='boost'?[f+5,1,f]:style==='shield'?[1,f+4,f]:[f,2,f+5]
      };
      catalog.push({id:slot+'-'+(i+1), name, slot, color:'#'+color, style:style||slot, tier,
        stats:mods[slot]||[0,0,0]});
    }
  }
  add('paint',[
    ['京橋シルバー','b8c8d5','metal',1],['湾岸ブルー','2e68e0','metal',1],['堺筋ワイン','9e2647','metal',1],
    ['深緑メタリック','188068','metal',1],['象牙ホワイト','f7edd8','pearl',2],['天満みかん','ff6b18','pearl',2],
    ['あべの菫','8853da','pearl',2],['琥珀イエロー','fdc229','pearl',2],['北浜アイス','82ecff','ice',3],
    ['御堂筋の夜桜','ff8dbb','pearl',3],['堀江ライム','b3f142','neon',3],['道頓堀ネオン','06dfed','neon',4],
    ['朱雀レッド','f52d28','fire',4],['黒曜パープル','422576','metal',4],['黄金の浪花','ffcb54','gold',5]
  ]);
  // Preserve every original paint ID. Standard finishes are always free,
  // even on old saves whose inventory does not mention them.
  const solid=(name,hex)=>catalog.push({id:'paint-'+(catalog.length+1),name,slot:'paint',style:'metal',
    color:'#'+hex,tier:1,stats:[1,1,1]});
  for(const [name,hex] of [
    ['漆黒','090a0c'],['墨色','252832'],['ガンメタ','535b66'],['真珠ホワイト','f9fbff'],
    ['ミルクティー','c8ad8c'],['ショコラ','65332b'],['銅色','bd663e'],['深夜の紺','10244e'],['桜色','fabecf']
  ])solid(name,hex);
  for(const [kind,high,low] of [['パステル',255,169],['ビビッド',249,36],['深み',156,20],['夜色',88,10]]){
    const hues=['レッド','オレンジ','イエロー','ライム','グリーン','ミント','シアン','ブルー','藍','バイオレット','マゼンタ','ローズ'];
    const mid=Math.round((high+low)/2);
    const rgb=[[high,low,low],[high,mid,low],[high,high,low],[mid,high,low],[low,high,low],[low,high,mid],
      [low,high,high],[low,mid,high],[low,low,high],[mid,low,high],[high,low,high],[high,low,mid]];
    hues.forEach((h,i)=>solid(kind+'・'+h,rgb[i].map(x=>x.toString(16).padStart(2,'0')).join('')));
  }
  for(const item of catalog){item.free=true;item.price=0}
  for(const [effect,name,hex,tier] of [
    ['sparkle','シャンパンの輝き','ad6b1e',2],['galaxy','銀河の渦','311372',5],
    ['cyber','サイバー回路','05334c',4],['aurora','極光のカーテン','00584e',4],
    ['prism','虹のプリズム','453097',5],['electric','紫電の稲妻','221d77',4],
    ['solar','太陽フレア','b02315',3],['meteor','星降る夜','0d234d',3],
    ['frost','氷晶のきらめき','4c97c5',2],['liquid','水面のゆらぎ','1f5076',3]
  ])catalog.push({id:'paint-'+effect,slot:'paint',effect,name,color:'#'+hex,style:effect,tier,stats:[1,1,1]});
  const roof=root.TNRoofSigns || (typeof module!=='undefined' && module.exports ? require('./roof-signs.js') : null);
  for(const {style,name,color,tier} of roof?.list||[]){
    catalog.push({id:'lamp-'+style,name,style,color,tier,slot:'lamp',stats:[0,0,0]});
  }
  add('wing',[
    ['薄型スポイラー','75879e','duck',1],['深紅のリップ','ef5457','duck',2],['青い風切り羽','6da3ff','fin',2],
    ['カーボンGT','465b76','gt',3],['白銀の双翼','cbeeff','fin',3],['翡翠エアロ','43ffcc','gt',4],
    ['紅蓮の翼','ff732e','fin',4],['金鯱ウイング','ffda67','gt',5]
  ]);
  add('wheels',[
    ['ツーリング','bbc6d6','sport',1],['雨の御堂筋','4aa7fa','rally',2],['朱色のリム','ff6759','sport',2],
    ['湾岸スリック','a1faff','track',3],['銀狼グリップ','e0f2ff','rally',3],['極夜メッシュ','b582ff','track',4],
    ['不動の金輪','ffd054','rally',5]
  ]);
  add('glow',[
    ['街灯アンバー','ffc259','light',1],['アイスブルー','67d1ff','light',1],['桜の光','ff6bab','light',2],
    ['非常口グリーン','50f5a3','light',2],['宵のすみれ','a576ff','light',3],['深紅の残光','ff3850','light',3],
    ['北極光','54fff5','light',4],['金色の流星','ffe68a','light',5]
  ]);
  add('gadget',[
    ['ミニニトロ','5cc9ff','boost',1],['雨よけバリア','74e89d','shield',1],['光のガトリング','5d89ff','pulse',2],
    ['流星ロケット','ff743d','meteor',2],['双発ニトロ','9ffbff','boost',3],['万華鏡シールド','de7ffc','shield',3],
    ['雷光ガトリング','ffcd3f','pulse',4],['彗星ランチャー','ff547f','meteor',4],['蒼龍ニトロ','0dffff','boost',5]
  ]);
  add('hat',[
    ['紺の乗務帽','354f7b','cap',1],['放出ニット','ef7650','beanie',1],['レーサーキャップ','da264d','cap',1],
    ['雪の日ニット','e1ebff','beanie',2],['無線ヘッドセット','55a6ff','headset',2],['虎柄カラー帽','ffc237','cap',3],
    ['深夜ラジオ','d671fd','headset',3],['氷のティアラ','99f2ff','crown',4],['浪花の王冠','ffd057','crown',5]
  ]);
  add('glasses',[
    ['夜のサングラス','33465a','sun',1],['丸メガネ','ded3b6','round',1],['夕焼けレンズ','fa743f','sun',2],
    ['北新地ゴールド','d9a34e','round',2],['偏光ブルー','1ebde4','sun',3],['未来バイザー','d186ff','visor',3],
    ['雷鳴バイザー','feea65','visor',4],['極光ゴーグル','14ffcf','visor',5]
  ]);
  add('mask',[
    ['白マスク','eff5ff','mask',1],['黒マスク','263444','mask',1],['桜マスク','ff98aa','mask',2],
    ['赤鬼','ef4532','oni',3],['青鬼','3987fb','oni',3],['紫電の面','b376ee','oni',4],['金剛の面','ffd968','oni',5]
  ]);
  add('earrings',[
    ['銀のリング','f2fbff','ring',1],['赤いピアス','f0566c','ring',1],['緑の星','54ffa9','star',2],
    ['真夜中の星','5999ff','star',2],['紅玉の星','ff57ac','star',3],['白金の輪','a6fffb','ring',4],['一番星','ffde54','star',5]
  ]);
  // Keep the original item IDs unchanged. A chassis belongs to a separate slot:
  // paint, trophies, number plates and the user's face all travel with them.
  const tune = {
    sprint:[7,2,3], curve:[4,6,2], quick:[6,3,3], city:[3,6,3],
    haul:[1,4,7], heavy:[1,5,6], response:[4,4,4], air:[6,2,4]
  };
  function fleet(group,series,entries){
    for(const [style,name,hex,tier,handling] of entries){
      const base=tune[handling];
      // Each design has a strength and a weakness. A rare paint job or a jet
      // never gives an automatic win. There is no real-world spending here.
      const stats=base.map((v,i)=>v+(i===(tier%3)?Math.min(3,tier-1):0));
      catalog.push({id:'body-'+style,slot:'body',series,style,group,name,tier,
        color:'#'+hex,need:[0,5,8,12,18,25][tier],stats});
    }
  }
  fleet('国産スポーツ','sport',[
    ['r32','スカイライン GT-R R32','505966',2,'quick'],
    ['r34','スカイライン GT-R R34','1359c3',4,'quick'],
    ['r35','日産 GT-R R35','ae2634',4,'sprint'],
    ['ae86','トレノ AE86','edeae2',2,'curve'],
    ['rx7','RX-7 FD','efbd1c',3,'curve'],
    ['supra','スープラ A80','ed5f18',3,'sprint'],
    ['nsx','NSX NA1','df1421',4,'quick'],
    ['brz','スバル BRZ','145aba',1,'curve'],
    ['evo','ランサーエボリューション','e5e7e5',3,'quick'],
    ['wrx','WRX STI','1944a8',2,'response'],
    ['z','フェアレディZ','f5c725',2,'sprint'],
    ['civic','シビック TYPE R','e8e4d6',1,'curve']
  ]);
  fleet('国産スポーツ','special',[['roadster','ロードスター','af0c2c',1,'curve']]);
  fleet('輸入車','sport',[
    ['911','ポルシェ 911','c0cbd3',4,'curve'],
    ['f40','フェラーリ F40','d60c12',5,'sprint'],
    ['aventador','アヴェンタドール','ed6813',5,'sprint'],
    ['chiron','ブガッティ シロン','134baf',5,'sprint'],
    ['mustang','マスタング','155448',2,'quick'],
    ['corvette','コルベット','eac41a',3,'quick'],
    ['m4','BMW M4','bfd32c',3,'response'],
    ['amggt','メルセデス AMG GT','bbcad3',4,'quick'],
    ['audi','アウディ R8','2a8493',4,'quick'],
    ['mini','ミニ クーパー','16664f',1,'city']
  ]);
  fleet('人気車','special',[
    ['alphard','アルファード','f2f1eb',2,'response'],
    ['jimny','ジムニー','819073',1,'heavy'],
    ['gclass','メルセデス Gクラス','343c42',3,'haul'],
    ['landcruiser','ランドクルーザー','c9b899',3,'heavy'],
    ['beetle','ビートル','6eb5cc',1,'city'],
    ['limo','リムジン','191e2b',4,'response']
  ]);
  fleet('働く車','service',[
    ['hiace','ハイエース','dadde1',1,'city'],
    ['ambulance','救急車','f2f4f4',2,'response'],
    ['patrol','パトカー','f6f6f2',2,'quick'],
    ['fire','消防車','ce2021',3,'heavy'],
    ['excavator','ショベルカー','ebaa19',4,'haul'],
    ['tanker','タンクローリー','3798cd',3,'haul'],
    ['dump','ダンプカー','21886a',2,'haul'],
    ['crane','クレーン車','f4b71b',4,'haul'],
    ['concrete','ミキサー車','317ddd',3,'heavy'],
    ['garbage','ごみ収集車','338dba',1,'heavy'],
    ['bus','路線バス','36a89a',2,'heavy'],
    ['highwaybus','高速バス','2f69b5',3,'response'],
    ['delivery','配送トラック','f3eee1',1,'city'],
    ['tow','レッカー車','ec9325',2,'haul']
  ]);
  fleet('空と鉄道','special',[
    ['prop','プロペラ機','d64524',2,'curve'],
    ['heli','ヘリコプター','feb519',3,'curve'],
    ['jet','プライベートジェット','dddeda',4,'air'],
    ['airliner','ジャンボ旅客機','ebf1f6',4,'air'],
    ['shuttle','スペースシャトル','eae9e7',5,'air'],
    ['tram','路面電車','4c9379',2,'heavy'],
    ['bullet','新幹線','edf4fc',5,'sprint']
  ]);
  const byId=new Map(catalog.map(x=>[x.id,x]));
  // A pool has a single source of truth for the picker and the odds UI.
  // The free colour palette and earned trophies never dilute a draw.
  const faceSlots=['hat','glasses','mask','earrings'];
  const banners=[
    ['all','全部おまかせガチャ'],['body','車本体ガチャ'],
    ['parts','車パーツガチャ'],['face','顔アクセサリーガチャ']
  ];
  for(const i of catalog)if(!i.free)i.pool=i.slot==='body'?'body':faceSlots.includes(i.slot)?'face':'parts';
  const pools=new Map(banners.map(([id])=>[id,odds.map((_,j)=>catalog.filter(x=>
    !x.free && (id==='all'||x.pool===id) && x.tier===j+1))]));
  function draw(rnd=Math.random,kind='all') {
    const groups=pools.get(kind??'all');
    if(!groups||groups.some(g=>!g.length))return;
    let roll=rnd()*100, i=0;
    while(i<odds.length-1 && roll>=odds[i]) roll-=odds[i++];
    const group=groups[i];
    return group[Math.floor(rnd()*group.length)];
  }
  function trophies(unlocked){
    return unlocked.filter(x=>x.on).map(x=>{
      const tier=({bronze:1,silver:2,gold:4,rainbow:5})[x.t]||3;
      return {id:'cup-'+x.k,name:x.n,style:'cup',slot:'trophy',price:0,tier,
        color:['','#ed9556','#d2e8fb','#60d4ff','#ffcf53','#f29bff'][tier],stats:[0,0,0],owned:true};
    });
  }
  function stats(gear) {
    const values=[50,50,50];
    for (const item of Object.values(gear)) item.stats.forEach((bonus,i)=>values[i]+=bonus);
    return {speed:values[0],balance:values[1],power:values[2]};
  }
  // Quests turn over at 07:00 in Japan. No rides' business dates are changed.
  const dayAt = ms => new Date(ms+7200000).toISOString().slice(0,10);
  function daily(day) {return {day,rides:0,wait:0,spots:[],finishes:0,paid:[]};}
  function quests(d) {
    const variant=Date.parse(d.day)/86400000%3;
    const rotation = [
      ['wait','待ち時間も記録',d.wait,2,60],
      ['spots','異なる乗り場を記録',d.spots.length,2,60],
      ['ride3','乗車を3件記録',d.rides,3,60]
    ];
    return [['ride','最初の乗車を記録',d.rides,1,30], rotation[variant],
      ['ride5','乗車を5件記録',d.rides,5,100],['ride10','乗車を10件記録',d.rides,10,150],
      ['ride20','乗車を20件記録',d.rides,20,300],['finish','レースを完走（自動でもOK）',d.finishes,1,30]]
      .map(([id,name,n,goal,points])=>({id,name,progress:Math.min(n,goal),goal,points,done:n>=goal}));
  }
  // Retain only opaque fingerprints in the rewards history. Both ID and source
  // key are tracked so edits, reloading and replaying imports cannot mint points.
  function fingerprint(text) {
    let a=2166136261,b=372177205;
    for(let i=0;i<text.length;i++){
      const n=text.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b^n,1597334677);
    }
    return (a>>>0).toString(36)+'.'+(b>>>0).toString(36);
  }
  function prepare(rows,login) {
    const result=[];
    for(const r of rows){
      if (!r.id || !login || r.user_id!==login || !r.date || !String(r.place||'').trim() ||
          /離脱/.test(String(r.method||'')+String(r.note||''))) continue;
      const keys=[fingerprint('id:'+r.id)];
      if (r.source_key) keys.push(fingerprint('source:'+r.source_key));
      result.push({keys,wait:r.wait!=null && r.wait!=='' && Number.isFinite(+r.wait) && +r.wait>=0,
        spot:fingerprint('s:'+String(r.place).normalize('NFKC').trim()), made:Date.parse(r.made)});
    }
    return result;
  }
  function initial(level,now){
    return {version:1,points:10000,stamps:0,top:level,owned:[],slots:{},plate:'',since:now,seen:[],daily:daily(dayAt(now)),ready:false};
  }
  function advance(s,rows,level,now,finish=false){
    const day=dayAt(now);
    if (s.daily.day<day) s.daily=daily(day);
    const d=s.daily;
    const bonus={rides:0,level:0,quests:0};
    if(rows){
      const seen=new Set(s.seen);
      for(const r of rows){
        const paid=r.keys.some(k=>seen.has(k));
        for(const k of r.keys) seen.add(k);
        if(!s.ready || paid)continue;
        bonus.rides+=100;
        if(Number.isFinite(r.made) && dayAt(r.made)!==d.day) continue;
        d.rides++;
        if(r.wait)d.wait++;
        if(d.spots.length<2&&!d.spots.includes(r.spot))d.spots.push(r.spot);
      }
      s.seen=[...seen];
      if(s.ready)bonus.level=100*Math.max(0,level-s.top);
      s.top=Math.max(s.top,level);
      s.ready=true;
    }
    if(finish)d.finishes=1;
    for(const q of quests(d))if(q.done&&!d.paid.includes(q.id)){
      d.paid.push(q.id);bonus.quests+=q.points;
    }
    s.points+=bonus.rides+bonus.level+bonus.quests;
    return bonus;
  }
  function snapshot(s,who,level,cups,storage,preview){
    const owned=new Set(s.owned);
    const gear={};
    const items=catalog.concat(cups).map(x=>{
      const acquired=!!x.owned||!!x.free||owned.has(x.id);
      const equipped=acquired && s.slots[x.slot]===x.id;
      if(equipped)gear[x.slot]=x;
      return {...x,owned:acquired,equipped};
    });
    const selected=preview && items.find(x=>x.id===preview);
    if(selected){
      if(selected.equipped)delete gear[selected.slot];else gear[selected.slot]=selected;
    }
    const driver={...who,plate:s.plate||who.plate,gear,stats:stats(gear),
      model:gear.body?.style||who.model||'crown',paint:gear.paint?.color||gear.body?.color||who.paint||'#090a0c'};
    const draws=banners.map(([id,name])=>({id,name,cost,refund,odds,
      items:items.filter(x=>x.pool&&(id==='all'||x.pool===id))}));
    return {points:s.points,level,driver,items,quests:quests(s.daily),odds,cost,refund,storage,
      draws,progress:s.stamps??0,
      goal:items.find(x=>x.id===s.goal && x.slot==='body' && !x.owned)};
  }
  const fail=message=>({ok:false,message});
  function act(s,cups,action,value,rnd=Math.random) {
    if(action==='plate'||action==='resetPlate'){
      const number=String(value??'').normalize('NFKC').trim();
      if(action==='plate' && !/^[0-9]{1,4}$/.test(number))return fail('番号は数字1〜4桁で入力してください。');
      s.plate=action==='plate'?number:'';
      return {ok:true,message:action==='plate'?'ナンバーを変更しました。':'初期ナンバーに戻しました。'};
    }
    if(action==='draw'){
      if(s.points<cost)return fail('ポイントが足りません。');
      const kind=value??'all';
      const item=draw(rnd,kind);
      if(!item)return fail('ガチャの種類を選んでください。');
      const duplicate=s.owned.includes(item.id);
      if(kind==='all'||kind==='body')s.stamps=(s.stamps??0)+1;
      s.points-=cost;
      if(item.id===s.goal)delete s.goal;
      if(duplicate)s.points+=refund;else s.owned.push(item.id);
      return {ok:true,kind,item:{...item,owned:true,equipped:s.slots[item.slot]===item.id},duplicate,
        message:duplicate?'重複分の30ptを還元しました。':item.name+'を獲得しました。'};
    }
    const item=byId.get(value)||cups.find(x=>x.id===value);
    if(!item)return fail('このアイテムは現在使えません。');
    const owned=item.free||item.owned||s.owned.includes(item.id);
    if(action==='goal'){
      if(owned || item.slot!=='body')return fail('未所有の車種から選んでください。');
      if(s.goal===item.id){delete s.goal;return {ok:true,message:'目標を解除しました。'};}
      s.goal=item.id;
      return {ok:true,message:'目標に設定しました。「クエスト」で進み具合を確認できます。'};
    }
    if(action==='redeem'){
      if(item.slot!=='body'||owned)return fail('未所有の車種から選んでください。');
      if(!Number.isSafeInteger(s.stamps)||s.stamps<item.need)return fail('スタンプが足りません。');
      s.stamps-=item.need;s.owned.push(item.id);
      if(item.id===s.goal)delete s.goal;
    }else if(action!=='equip'||!owned)return fail('未所持のアイテムです。');
    const remove=s.slots[item.slot]===item.id;
    if(remove)delete s.slots[item.slot];else s.slots[item.slot]=item.id;
    if(item.slot==='body')return {ok:true,message:remove?'いつものタクシーに戻しました。':item.name+'に乗り換えました。'};
    return {ok:true,message:item.name+(remove?'を外しました。':'を装着しました。')};
  }
  const api={catalog,crew,member,draw,dayAt,quests,prepare,trophies,initial,advance,act,snapshot,stats};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.TNCrew=api;
})(globalThis);
