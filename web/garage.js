/* Garage is a view of the account ledger. All changes, including draws,
   go through api.act; opening the shop and trying on items are read-only. */
(() => {
  'use strict';
  const tabs = {body:'車種',car:'パーツ',face:'顔',draw:'ガチャ',quests:'クエスト'};
  const slots = {body:'車種',paint:'通常色',effect:'動く塗装',lamp:'行灯',wing:'ウイング',wheels:'ホイール',glow:'ライト',
    gadget:'特殊装備',trophy:'トロフィー',hat:'帽子',glasses:'メガネ',mask:'マスク',earrings:'イヤリング'};
  const faceSlots = ['hat','glasses','mask','earrings'];
  const rarities = ['','N','R','SR','SSR','UR'];
  const accents = ['','#d7e3f3','#62e9ff','#cfabff','#ffce62','#ff8eac'];
  const attributes = [['speed','スピード'],['balance','バランス'],['power','パワー']];
  const fmt = n => Number(n).toLocaleString('ja-JP');
  const esc = str => String(str ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Keep a Japanese compound intact when a narrow item tile needs two lines.
  function itemLabel(name) {
    const lamp=String(name).match(/^(.+?)(（大阪）|（旧型）)$/);
    if(lamp)return esc(lamp[1])+'<wbr><span class="gg-qualifier">'+lamp[2]+'</span>';
    const words=String(name).match(/^(.+?) (GT-R R3[24]|GT-R R35|TYPE R|AMG GT|Gクラス)$/);
    if(words)return '<span>'+esc(words[1])+'</span> <span>'+esc(words[2])+'</span>';
    const body=String(name).match(/^(プライベート|スペース|ブガッティ|ランド|ジャンボ|タンク|配送) ?(ジェット|シャトル|シロン|クルーザー|旅客機|ローリー|トラック)$/);
    if(body)return '<span>'+esc(body[1])+'</span>'+(name.includes(' ')?' ':'<wbr>')+'<span>'+esc(body[2])+'</span>';
    if(name==='ランサーエボリューション')return 'ランサー<wbr><span>エボリューション</span>';
    const match=String(name).match(/^(.{2,})(スポイラー|メタリック|サングラス|キャップ|ヘッドセット|バイザー|ゴーグル|ホワイト|ウイング|ガトリング|ランチャー|ロケット|シールド|グリーン|メッシュ|バリア|スリック|イエロー|オレンジ|レッド|グリップ|ネオン|アイス|パープル|シルバー|アンバー|レーサー|ニトロ|ライム|ティアラ)$/);
    return match?'<span>'+esc(match[1])+'</span><wbr><span>'+esc(match[2])+'</span>':esc(name);
  }
  const tone = i => accents[i] || accents[1];
  const tag = i => rarities[i] || 'N';
  const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clamp = n => Math.max(0, Math.min(100, n));
  const pt = n => fmt(n) + ' pt';
  const safeFocus = el => el?.focus({preventScroll:true});
  const button = (a,text,extra='',css='') =>
    '<button type="button" data-g-'+a+' class="'+css+'" '+extra+'>'+text+'</button>';
  const action = (k,t,disabled=false,c='gg-main') => button('act="'+k+'"',t,disabled?'disabled':'',c);
  let active;

  function surface(el) {
    if (!el?.clientWidth || !el.clientHeight) return;
    const w=el.clientWidth, h=el.clientHeight;
    const dpr=Math.min(2.5,window.devicePixelRatio||1);
    if(el.width!==Math.round(w*dpr))el.width=Math.round(w*dpr);
    if(el.height!==Math.round(h*dpr))el.height=Math.round(h*dpr);
    const ctx=el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(el.width/w,0,0,el.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    return {ctx,w,h};
  }

  // Draw the same equipped car or portrait as the one used on the track.
  function paintModel(el,driver,face=false,solo=false,accent=false) {
    const b=surface(el), art=window.TNArt;
    if (!b || !art || !driver) return;
    const {ctx,w,h}=b;
    if (face) {
      const r=Math.min(w*.38,h*.37);
      art.face(ctx,driver,w/2,h*.55,r,accent?'happy':'neutral');
    } else {
      const ratio=art.heightRatio?.(driver)||.75;
      const width=Math.min(w*(solo ? .80 : .68),h*.89/(ratio+.065));
      const x=w*.50, y=h*.50+width*(ratio-.065)*.50;
      if(!solo){
        const r=Math.min((w-width)*.30,h*.135);
        if (r>10) art.face(ctx,driver,Math.max(r*1.32,w*.14),Math.max(h*.22,1.42*r),r,accent?'happy':'neutral');
      }
      art.car(ctx,driver,x,y,width,{still:el.classList.contains('gg-thumb')});
    }
  }

  function open(api,initial='car'){
    if (active || !api || !api.read) return;
    const isGuide=()=>document.documentElement.classList.contains('tn-guiding');
    const tour=isGuide();
    let state=api.read();
    if(!state?.driver) return;
    const opener=document.activeElement;
    const dlg=document.createElement('dialog');
    dlg.id='tnGarage';
    dlg.setAttribute('aria-labelledby','ggTitle');
    dlg.dataset.guide=tour?'1':'0';
    let tab=Object.prototype.hasOwnProperty.call(tabs,initial)?initial:'car';
    if(initial==='car')tab='body';
    const selectedSlot={body:'body',car:['plate','trophy'].includes(initial)?initial:'paint',face:'hat'};
    let category='', thumbs, confirming='';
    let chosen=null, ownedOnly=false, prize=null, busy=false, disposed=false, repaint=0, clearNotice, flashTimer;
    let drawKind='all', drawUnlock=0;
    let refresh, unsubscribe, observer, pendingRefresh=false;
    const viewport=window.visualViewport;
    dlg.innerHTML=`
      <div class="gg-head">
        <h2 id="ggTitle">ガレージ</h2>
        <button type="button" data-g-points aria-label="ポイントと獲得方法"></button>
        <button type="button" data-g-close aria-label="ガレージを閉じる" autofocus>閉じる</button>
      </div>
      <div class="gg-tabs" role="group" aria-label="ガレージメニュー">
        ${Object.entries(tabs).map(([k,t])=>button('tab="'+k+'"',t)).join('')}
      </div>
      ${tour?'<div class="gg-coach">見学中やで。好みのタブを押してみてな。<span>閉じたら案内に戻るで。</span></div>':''}
      <div class="gg-storage" role="status" hidden></div>
      <div class="gg-body">
        <div class="gg-stage"></div>
        <div class="gg-shop">
          <div class="gg-slots"></div>
          <div class="gg-scroll" tabindex="0" role="region" aria-label="アイテム一覧"></div>
        </div>
      </div>
      <div class="gg-actions"></div>
      <div class="gg-status" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const q=sel=>dlg.querySelector(sel), all=sel=>Array.from(dlg.querySelectorAll(sel));
    const stage=q('.gg-stage'), box=q('.gg-scroll'), groups=q('.gg-slots'), footer=q('.gg-actions');
    const slot=()=>selectedSlot[tab];
    const item=id=>state.items.find(i=>i.id===id);
    const selected=()=>item(chosen);
    const device=()=>esc(state.storage||'この端末に保存');
    const block=()=>busy||tour||isGuide()||state.canSave===false;
    const model=i=>i&&!i.equipped?(api.preview(i.id)||state.driver):state.driver;

    function notify(message,err=false) {
      const el=q('.gg-status');
      clearTimeout(clearNotice);
      el.textContent=message||'';
      el.dataset.err=err?'1':'0';
      if(message)clearNotice=setTimeout(()=>{el.textContent='';},err?5200:2800);
    }
    function balances() {
      const unavailable=state.canSave===false;
      q('[data-g-points]').innerHTML='<b>'+(unavailable?'—':fmt(state.points))+'</b> pt';
      q('[data-g-points]').setAttribute('aria-label',(unavailable?'残高未確認':'残高 '+pt(state.points))+'。獲得方法を表示');
      const warning=q('.gg-storage');
      warning.hidden=!(state.canSave===false||/できません|失敗|未保存|保存不可|一時|本登録が必要/.test(state.storage||''));
      warning.textContent=warning.hidden?'':(state.storage||'この端末には保存できません');
    }
    function fitKeyboard() {
      if(disposed||!viewport) return;
      // Mobile Safari can resize just the visual viewport for the keyboard.
      const compact=!!q('#ggPlateNo') && viewport.scale===1 &&
        (viewport.height+85<window.innerHeight || document.activeElement?.id==='ggPlateNo'&&viewport.height<480);
      if(compact){
        dlg.style.setProperty('--kbd-h',Math.floor(viewport.height)+'px');
        dlg.style.setProperty('--kbd-top',Math.ceil(viewport.offsetTop)+'px');
      }
      dlg.classList.toggle('gg-keyboard',compact);
    }
    function stats(d) {
      return attributes.map(([k,t])=>{
        const v=clamp(d.stats[k]), diff=v-state.driver.stats[k];
        return `<div class="gg-attr"><div aria-hidden="true">${t}
          <b>${diff?'<span class="'+(diff<0?'gg-loss':'gg-gain')+'">'+(diff>0?'+':'')+diff+'</span>':''}${v}</b></div>
          <div class="gg-rail" role="meter" aria-label="${t}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" aria-valuetext="${v}${diff?'、装着前から'+Math.abs(diff)+(diff>0?'上昇':'低下'):''}"><i style="width:${v}%"></i></div></div>`;
      }).join('');
    }
    const vehicleName=d=>window.TNArt?.modelName?.(d)||d.gear?.body?.name||'標準車';
    // Animate just the large preview. The shelf is static, even on older
    // phones, and a hidden dialog never owns a running animation.
    let liveFrame=0;
    function previewMotion(el,d,face,solo,accent){
      cancelAnimationFrame(liveFrame);liveFrame=0;
      if(!el || face || !d?.gear?.paint?.effect || reduce())return;
      let last=0;
      const next=now=>{
        if(disposed || !el.isConnected)return;
        if(reduce()){paintModel(el,d,face,solo,accent);return;}
        if(!document.hidden&&now-last>=32){paintModel(el,d,face,solo,accent);last=now;}
        liveFrame=requestAnimationFrame(next);
      };
      liveFrame=requestAnimationFrame(next);
    }
    function paintSign(el,i){
      const b=surface(el);
      if(!b)return;
      const {ctx,w,h}=b;
      const scale=Math.min(w/150,h/76);
      window.TNArt?.roof?.(ctx,i.style,w/2,h/2+30*scale,scale);
    }
    function drawThumb(el) {
      if(disposed||!el.isConnected)return;
      const t=item(el.parentElement.dataset.gItem);
      if(t?.slot==='lamp')paintSign(el,t);
      else if(t)paintModel(el,model(t),faceSlots.includes(t.slot),true);
    }
    function paint() {
      if(disposed)return;
      const i=selected(), d=model(i);
      paintModel(q('.gg-show'),d,tab==='face',false,!!i);
      if(tab==='quests'&&state.goal)paintModel(q('.gg-goal-car'),model(state.goal),false,true);
      const won=item(prize?.id);
      if(tab==='draw' && won){
        const prizeCar=model(won), el=q('.gg-won');
        if(won.slot==='lamp'){paintSign(el,won);previewMotion(null);}
        else{
          const face=faceSlots.includes(won.slot);
          paintModel(el,prizeCar,face,true,true);previewMotion(el,prizeCar,face,true,true);
        }
      }else previewMotion(q('.gg-show'),d,tab==='face',false,!!i);
      // Large fleets are rasterised only as their rows approach the viewport.
      thumbs?.disconnect();
      const canvases=all('.gg-thumb');
      if(tab==='body' && window.IntersectionObserver && canvases.length>12){
        if(!thumbs)thumbs=new IntersectionObserver(entries=>{
          for(const e of entries)if(e.isIntersecting){
            drawThumb(e.target);thumbs.unobserve(e.target);
          }
        },{root:box,rootMargin:'140px 0px'});
        canvases.forEach(el=>thumbs.observe(el));
      }else canvases.forEach(drawThumb);
    }
    function schedule(){
      if(disposed||repaint)return;
      repaint=requestAnimationFrame(()=>{repaint=0;paint()});
    }
    function poolButton(kind,note){
      const title={body:'車本体ガチャ',parts:'車パーツガチャ',face:'顔アクセサリーガチャ'}[kind];
      return button('pool="'+kind+'"','<small>'+note+'</small><b>'+title+'へ</b>','','gg-main gg-pool-link');
    }
    function bodyAction(i) {
      const current=state.driver.gear?.body;
      const name=esc(vehicleName(state.driver));
      const choice=(label,title)=>'<div class="gg-choice" aria-live="polite"><small>'+label+'</small><strong>'+title+'</strong></div>';
      if(!i || i.equipped){
        if(!current){
          footer.innerHTML=choice('標準車',name)+'<span class="gg-hint">車種を選んで<br>見た目と性能を比較</span>';
          return;
        }
        const stock=api.preview(current.id);
        footer.innerHTML=choice('使用中',name)+action('stock','<small>'+esc(stock?vehicleName(stock):'標準車')+'</small><b>標準車に戻す（無料）</b>',block(),'gg-soft');
        return;
      }
      const car=esc(i.name), missing=Math.max(0,i.need-state.progress);
      const goal=state.goal?.id===i.id;
      const aim=action('goal','<strong>'+itemLabel(i.name)+'</strong><small>'+(goal?'★ 目標を解除':'☆ 目標にする')+'</small>',block(),'gg-choice gg-goal');
      if(window.TNArt?.supports && !window.TNArt.supports(i)){
        footer.innerHTML=choice('読み込み失敗',car)+'<span class="gg-hint">画面を再読み込み<br>してください</span>';
        return;
      }
      if(i.owned){
        footer.innerHTML=choice('所有済み',car)+action('equip','乗り換える',block());
      }else if(missing){
        footer.innerHTML=aim+poolButton('body','交換まであと'+missing+'スタンプ');
      }else if(confirming===i.id && !block()){
        footer.innerHTML=button('cancel-buy','戻る','','gg-soft')+
          action('redeem','<small>'+i.need+'スタンプを使う</small><b>'+itemLabel(i.name)+'に乗り換える</b>',false,'gg-main gg-gold');
      }else{
        footer.innerHTML=aim+action('review','<small>所持 '+state.progress+' 個</small><b>'+i.need+'スタンプで交換</b>',block());
      }
    }
    function redrawPreview() {
      const i=selected(), d=model(i);
      q('.gg-bars').innerHTML=stats(d);
      q('.gg-show').setAttribute('aria-label',tab==='body'?vehicleName(d):i?'試着中　'+i.name:'現在のカスタム');
      paintModel(q('.gg-show'),d,tab==='face',false,!!i);
      previewMotion(q('.gg-show'),d,tab==='face',false,!!i);
      q('.gg-caption').textContent=String(d.name||'')+'　Lv.'+state.level;
      const candidate=i&&!i.equipped;
      q('.gg-demo').hidden=!candidate && !confirming;
      q('.gg-demo').textContent=confirming?'交換確認':tab==='face'?'試着中':'プレビュー';
      all('[data-g-item]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gItem===chosen)));
      if(tab==='body'){
        bodyAction(i);
        return;
      }
      if(!i) {
        footer.innerHTML='<span class="gg-help">'+(slot()==='paint'?'好きな色を選んでください。何度でも無料です。':
          slot()==='effect'?'塗装を選ぶと、動きと色を確認できます。':
          slot()==='lamp'?'行灯を選ぶと、車に取り付けた姿を確認できます。':
          slot()==='trophy'?'獲得済みのトロフィーを車に飾れます。':'アイテムをタップして'+(tab==='face'?'試着':'仕上がりを確認'))+'</span>';
        return;
      }
      const desc=i.equipped?'使用中':i.free?'通常色・無料':i.owned?'所持中':'未獲得';
      const title=i.equipped?(i.slot==='lamp'?'元の行灯に戻す':i.slot==='paint'?'標準色に戻す':'外す'):
        i.free?'この色にする':i.slot==='lamp'?'行灯を付ける':'装着する';
      footer.innerHTML='<div class="gg-choice" aria-live="polite"><small>'+desc+'</small><strong>'+itemLabel(i.name)+'</strong></div>'+
        (i.owned?action('equip',title,block()):poolButton(i.pool,'ラインナップを見る'));
    }
    function showroom(){
      stage.innerHTML=`
        <div class="gg-bay">
          <div class="gg-floor"></div>
          <canvas class="gg-show" role="img"></canvas>
          <span class="gg-demo" hidden></span>
        </div>
        <div class="gg-tune"><b class="gg-caption"></b><div class="gg-bars"></div>
          ${tab==='face' && ['pon','kai'].includes(state.driver.id) && !tour
            ?button('portrait','顔写真登録 <span aria-hidden="true">›</span>','aria-haspopup="dialog"','gg-plate gg-face-register')
            :button('plate','ナンバー　'+esc(state.driver.plate)+' <span aria-hidden="true">›</span>','','gg-plate')}
        </div>`;
    }
    function gallery(reset) {
      const section=slot(), face=tab==='face', isTrophy=section==='trophy';
      const choices=Object.keys(slots).filter(k=>k!=='body' && faceSlots.includes(k)===face);
      const cars=section==='body';
      const classes=['',...new Set(state.items.filter(i=>i.slot==='body').map(i=>i.group))];
      groups.innerHTML=cars?
        classes.map(k=>button('group="'+esc(k)+'"',esc(k||'すべて'),'aria-pressed="'+(category===k)+'"')).join(''):
        choices.map(k=>button('slot="'+k+'"',slots[k],'aria-pressed="'+(section===k)+'"')).join('');
      groups.dataset.cols=cars?'3':'4';
      box.setAttribute('aria-label',slots[section]||'ナンバー変更');
      if(section==='plate'){
        box.innerHTML=`<form id="ggPlateForm">
          <label for="ggPlateNo">ナンバーを変更</label>
          <p id="ggExplain">1〜4桁の数字を入力してください。変更は無料です。</p>
          <input id="ggPlateNo" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-describedby="ggExplain"
             required pattern="[0-9０-９]{1,4}" value="${esc(state.driver.plate)}">
          ${button('act="resetPlate"','初期番号に戻す',block()?'disabled':'','gg-reset')}
        </form>`;
        redrawPreview();
        footer.innerHTML=button('slot="paint"','車体色に戻る','','gg-soft')+action('plate','保存する',block());
        return;
      }
      const options=state.items.filter(i=>section==='effect'?!!i.effect:section==='paint'?i.free:
        i.slot===section&&(!isTrophy||i.owned));
      if(section==='paint'){
        if(!options.some(i=>i.id===chosen))chosen=options.find(i=>i.equipped)?.id||null;
        box.innerHTML='<div class="gg-list-head"><b>通常色　'+options.length+'色</b><span class="gg-free">すべて無料</span></div>'+
          '<div class="gg-swatches">'+options.map(i=>button('item="'+i.id+'"',
            '<i aria-hidden="true"></i>', 'aria-label="'+esc(i.name)+'" title="'+esc(i.name)+'" style="--paint:'+i.color+'" data-equipped="'+i.equipped+'"',
            'gg-swatch')).join('')+'</div>';
        if(reset)box.scrollTop=0;
        redrawPreview();return;
      }
      const list=options.filter(i=>(!ownedOnly||i.owned||isTrophy)&&(!cars||!category||i.group===category));
      if(!list.some(i=>i.id===chosen))chosen=cars?null:(list.find(i=>i.equipped)?.id||null);
      const filter=isTrophy?'<b>獲得済み　'+list.length+'個</b>':
        '<b>'+(cars?'所有車種 ':'所持 ')+options.filter(i=>i.owned).length+' / '+options.length+'</b>'+
        (cars&&state.goal?button('show-goal','★ 目標','','gg-jump'):'')+
        button('owned',cars?'所有車のみ':'所持品のみ','aria-pressed="'+ownedOnly+'"','gg-filter');
      box.innerHTML=`<div class="gg-list-head">${filter}</div>`+
        (section==='lamp'?'<p class="gg-old">大阪のタクシーを参考にしたイラストです。旧型も含みます。</p>':'')+
        (list.length?'<div class="gg-grid'+(isTrophy?' gg-cups':'')+'">'+list.map(i=>{
          const status=i.equipped?(cars?'使用中':'装着中'):i.owned?(cars?'所有済み':'所持中'):cars?'スタンプ '+i.need+'個':'未獲得';
          const preview=isTrophy?'<span class="gg-cup" aria-hidden="true"></span>':'<canvas class="gg-thumb" aria-hidden="true"></canvas>';
          return button('item="'+esc(i.id)+'"',`<span class="gg-tier" aria-label="レア度 ${tag(i.tier)}">${tag(i.tier)}</span>
            ${preview}<strong>${itemLabel(i.name)}</strong><span class="gg-price">${status}</span>`,
            'style="--gg-tier:'+tone(i.tier)+'" data-equipped="'+(!!i.equipped)+'"','gg-item');
        }).join('')+'</div>':
        '<p class="gg-empty">'+(isTrophy?'乗務の記録でトロフィーを獲得すると、ここから車に飾れます。':'この種類の所持品はありません。')+'</p>'+
        (isTrophy?'':button('owned','すべて見る','','gg-soft')));
      if(reset)box.scrollTop=0;
      redrawPreview();
    }

    // Category changes only select a pool. Explicitly tapping the gold button
    // is the only path that spends points.
    function switchDraw(kind){
      if(busy||!state.draws?.some(d=>d.id===kind))return;
      drawKind=kind;prize=null;
      go('draw');
    }
    function poolIcon(id){
      const shapes={
        all:'<path d="M7 11 12 4h17l6 7-14 16Z" fill="currentColor" fill-opacity=".16"/><path d="M7 11h28M16 11l5-7 5 7-5 16Z"/><path stroke="#fff" d="M3 19v8m-4-4h8m30-6v8m-4-4h8"/>',
        body:'<path d="m5 14 4-8q1-2 4-2h14q3 0 4 2l4 8 3 2v10H2V16Z" fill="currentColor" fill-opacity=".14"/><path d="M2 11h3m30 0h3M6 14h28M5 26v2h5v-2m20 0v2h5v-2M17 23h6"/><path d="M7 19h6m14 0h6" stroke="#fff" stroke-width="3"/>',
        parts:'<circle cx="18" cy="16" r="13" fill="currentColor" fill-opacity=".13"/><circle cx="18" cy="16" r="9"/><path d="M18 8v8l6 6m-6-6 8-2m-8 2-6 6m6-6-8-2"/><path d="M33 2v8m-4-4h8" stroke="#fff"/>',
        face:'<path d="M2 10h13l3 2h4l3-2h13l-2 10c-2 5-10 5-12 0l-2-5h-4l-2 5c-2 5-10 5-12 0Z" fill="currentColor" fill-opacity=".19"/><path stroke="#fff" d="m8 17 3-3m17 3 3-3M21 1v6m-3-3h6"/>'
      };
      return '<svg viewBox="-2 -1 44 33" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" aria-hidden="true" focusable="false">'+shapes[id]+'</svg>';
    }
    function drawScreen(animate) {
      const pool=state.draws?.find(d=>d.id===drawKind);
      if(!pool){
        stage.innerHTML=groups.innerHTML=footer.innerHTML='';
        box.innerHTML='<p class="gg-empty">ガチャを読み込めませんでした。ページを再読み込みしてください。</p>';
        return;
      }
      const tints={all:'#ffda80',body:'#85efff',parts:'#c3a0ff',face:'#ff9ab6'};
      const hints={
        all:'すべてのガチャが対象。<br>何が出るかはお楽しみ！',
        body:'車や重機、航空機から<br>必ず1台が当たります。',
        parts:'行灯やホイールのほか、<br>動く塗装も当たります。',
        face:'帽子やメガネなど、<br>顔のアクセサリー限定。'
      };
      const win=item(prize?.id), duplicate=prize?.duplicate;
      const color=win?tone(win.tier):tints[drawKind];
      const held=pool.items.filter(i=>i.owned).length;
      const title=esc(pool.name);
      const status=win&&(duplicate?'所持済み　'+pt(pool.refund)+' 還元':win.equipped?(win.slot==='body'?'使用中':'装着中'):'獲得しました！');
      const label=win&&(win.effect?'動く塗装':slots[win.slot]||'パーツ');
      stage.style.setProperty('--gg-tier',color);
      stage.innerHTML=`<div class="gg-prize ${animate&&!reduce()?'gg-reveal':''}">
        <div class="gg-rings" aria-hidden="true"></div>
        <div class="gg-capsule" ${win&&(!animate||reduce())?'hidden':''} aria-hidden="true"><i></i><b></b></div>
        ${win?'<canvas class="gg-won" aria-hidden="true"></canvas>':''}
      </div><div class="gg-result ${animate&&!reduce()?'gg-drop':''}" aria-live="polite" aria-atomic="true">
        ${win?`<span><b>${tag(win.tier)}</b> ${esc(label)}</span><strong>${itemLabel(win.name)}</strong><p>${status}</p>`:
          `<strong>${title}</strong><p>${hints[drawKind]}</p><div class="gg-rail"><i style="width:${clamp(held*100/pool.items.length)}%"></i></div>
          <small>所持 ${held} / ${pool.items.length} 種類</small>`}
      </div>`;
      groups.innerHTML=state.draws.map(d=>{
        const left=d.items.filter(i=>!i.owned).length;
        const count=left?'あと'+left+'種類':'全種類獲得';
        return button('draw-kind="'+d.id+'"',poolIcon(d.id)+'<span><strong>'+esc(d.name.replace(/ガチャ$/,''))+'<span>ガチャ</span></strong><small>'+count+'</small></span>',
          'aria-label="'+esc(d.name)+'" aria-pressed="'+(d.id===drawKind)+'" style="--gg-pool:'+tints[d.id]+'"');
      }).join('');
      const odds=pool.odds.map((chance,idx)=>{
        const matches=pool.items.filter(i=>i.tier===idx+1);
        if(!matches.length)return '';
        return `<details style="--gg-tier:${tone(idx+1)}"><summary><b>${tag(idx+1)}</b>
          <span>${matches.length}種類</span><strong>${chance}%</strong></summary>
          <div>${matches.map(i=>'<span data-owned="'+!!i.owned+'">'+itemLabel(i.name)+(i.owned?'<small> 所持</small>':'')+'</span>').join('')}</div></details>`;
      }).join('');
      const stamps=state.progress||0;
      const goal=state.goal;
      box.setAttribute('aria-label',pool.name+'の説明と提供割合');
      box.innerHTML=`<div class="gg-draw-info">
        <p>1回 ${pt(pool.cost)}。所持済みなら ${pt(pool.refund)} 戻ります。</p>
        <div class="gg-stamp">
          <div><b>車の交換スタンプ</b><strong>${fmt(stamps)} 個</strong></div>
          <p><span>「全部おまかせ」</span>か<span>「車本体」</span>を引くたびに1個。<span>5〜25個</span>貯まると、<span>「車種」</span>で好きな車と交換できます。</p>
          ${goal?button('show-goal','<span>★ '+itemLabel(goal.name)+'</span><b>'+(goal.need>stamps?'あと'+fmt(goal.need-stamps)+'個':'交換できます')+' ›</b>'):''}
        </div>
        <p><span>通常色は何度でも無料です。</span><br>動く塗装と行灯は<span>「車パーツ」</span>と<span>「全部おまかせ」</span>で当たります。</p>
        <h3>提供割合</h3>
        <div class="gg-odds">${odds}</div>
        <p>レア度を押すとアイテム一覧が開きます。同じレア度ではどのアイテムも同じ確率です。</p>
      </div>`;
      const short=state.canSave!==false && state.points<pool.cost;
      footer.innerHTML=(win&&!win.equipped?action('wear',win.slot==='body'?'乗り換える':'装着する',block(),'gg-soft'):'')+
        action('draw','<small>'+title+'</small><b>'+(short?'あと'+pt(pool.cost-state.points):((win?'もう1回':'1回引く')+'　'+pt(pool.cost)))+'</b>',block()||short,'gg-main gg-gold');
    }
    function missions(){
      stage.innerHTML='';
      groups.innerHTML='';
      box.setAttribute('aria-label','デイリークエストとポイント');
      const goal=state.goal, remaining=goal?Math.max(0,goal.need-state.progress):0;
      const target=goal?button('show-goal',
        '<canvas class="gg-goal-car" aria-hidden="true"></canvas><span>'+
        '<small>次の愛車　'+state.progress+' / '+goal.need+' スタンプ</small><strong>'+itemLabel(goal.name)+'</strong>'+
        '<span class="gg-rail"><i style="width:'+clamp(state.progress*100/goal.need)+'%"></i></span>'+
        '<b>'+(remaining?'あと '+remaining+' スタンプ':'交換できます')+'</b>'+
        '<small>「車種」で交換できます</small>'+
        '</span><span aria-hidden="true">›</span>','','gg-target'):'';
      box.innerHTML=`<div class="gg-mission">
        ${target}
        <div class="gg-quest-title"><h3>デイリークエスト</h3><b>毎朝7時に更新</b></div>
        <p>達成するとポイントが自動で加算されます。</p>
        ${state.quests.map(q=>{
          const count=Math.min(q.goal,q.progress);
          return `<div class="gg-quest" data-done="${!!q.done}">
            <div><strong>${esc(q.name)}</strong><b>+${pt(q.points)}</b></div>
            <div><span>${q.done?'達成済み':fmt(count)+' / '+fmt(q.goal)}</span>
              <div class="gg-rail"><i style="width:${clamp(count*100/Math.max(1,q.goal))}%"></i></div></div>
          </div>`}).join('')}
        <h3>車と交換できるスタンプ　${fmt(state.progress)} 個</h3>
        <p>「全部おまかせガチャ」か「車本体ガチャ」を引くたびに1個貯まります。「車種」で、好きな車と5〜25個で交換できます。交換時にポイントは使いません。</p>
        <h3>ポイントの貯め方</h3>
        <dl><dt>初回プレゼント</dt><dd>10,000 pt</dd>
          <dt>自分の新しい乗車記録 1件</dt><dd>+100 pt</dd>
          <dt>トロフィーのレベルが1上がるごとに</dt><dd>+100 pt</dd></dl>
        <p>初回読み込み時の過去の記録や、同じ記録の編集・再読み込みは対象外です。ポイントはガレージ専用で、課金はありません。</p>
        <p>装備やポイントはほかの端末とは共有されません。ブラウザのサイトデータを消すと失われます。</p>
        <p class="gg-save">${device()}</p>
        </div>`;
      footer.innerHTML='';
    }
    function render(reset=false,animate=false){
      if(disposed)return;
      confirming='';
      const y=reset?0:box.scrollTop;
      const prev=document.activeElement;
      const token=prev&&dlg.contains(prev)&&prev.getAttributeNames().find(n=>n.startsWith('data-g-'));
      const value=token&&prev.getAttribute(token);
      dlg.dataset.view=tab;
      all('[data-g-tab]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.gTab)));
      balances();
      if(tab==='draw')drawScreen(animate);
      else if(tab==='quests')missions();
      else {showroom();gallery(reset);}
      if(!prev?.isConnected&&token){
        const next=all('['+token+']').find(el=>el.getAttribute(token)===value&&!el.disabled);
        safeFocus(next||q('[data-g-tab="'+tab+'"]'));
      }
      box.scrollTop=y;
      fitKeyboard();schedule();
    }

    async function change(key) {
      if(block())return;
      if(key==='review'){
        if(tab==='body'&&selected()&&!selected().owned&&state.progress>=selected().need){
          confirming=chosen;redrawPreview();safeFocus(q('[data-g-cancel-buy]'));
        }
        return;
      }
      if(key==='redeem'&&(tab!=='body'||!confirming||confirming!==chosen))return;
      let val=chosen;
      if(key==='stock'){
        val=state.driver.gear?.body?.id;
        if(!val||!item(val)?.equipped)return;
        key='equip';chosen=null;
      }
      if(key==='wear'){key='equip';val=prize?.id;if(!val||item(val)?.equipped)return;}
      if(key==='plate'){
        const input=q('#ggPlateNo');
        if(!input)return;
        val=input.value.normalize('NFKC').trim();
        if(!/^[0-9]{1,4}$/.test(val)){notify('数字を1〜4桁で入力してください。',true);safeFocus(input);return;}
      }
      if(key==='draw'){
        if(performance.now()<drawUnlock)return;
        val=drawKind;
      }
      if(key==='resetPlate')val=undefined;
      busy=true;
      dlg.setAttribute('aria-busy','true');
      clearTimeout(flashTimer);
      let result;
      try{result=await api.act(key,val);}
      catch(_){result={ok:false,message:'保存できませんでした。残高と所持品をご確認ください。'};}
      if(disposed)return;
      busy=false;dlg.removeAttribute('aria-busy');
      if(!result?.ok){
        refresh();
        notify(result?.message||'変更できませんでした。',true);
        return;
      }
      pendingRefresh=false;state=api.read();
      if(!state?.driver){close();return;}
      if(key==='draw'&&result.item){
        prize={id:result.item.id,duplicate:result.duplicate};
        notify('');
      } else {
        if(key==='plate'||key==='resetPlate')document.activeElement?.blur();
        notify(result.message||'保存しました。');
      }
      render(key==='draw',key==='draw');
      if(key==='draw'){
        // Ignore accidental repeat draws during the reveal, without
        // locking the category buttons or the option to use the prize.
        const ms=reduce()?360:820;
        drawUnlock=performance.now()+ms;
        dlg.setAttribute('aria-busy','true');
        flashTimer=setTimeout(()=>{
          dlg.removeAttribute('aria-busy');
          if(pendingRefresh)refresh();
        },ms);
      }
    }
    function go(k){
      tab=k; chosen=null; ownedOnly=false; notify('');
      render(true);
    }
    function click(e){
      const el=e.target.closest('button');
      if(!el||el.disabled||!dlg.contains(el))return;
      e.stopPropagation();
      const d=el.dataset;
      if('gClose' in d){close();return;}
      if(busy)return;
      if(d.gDrawKind){if(d.gDrawKind!==drawKind)switchDraw(d.gDrawKind);return;}
      if(d.gTab){
        if(d.gTab===tab&&slot()==='plate') selectedSlot.car='paint';
        go(d.gTab);return;
      }
      if('gPortrait' in d){
        if(tour||isGuide())return;
        if(!window.TNPersonal)return notify('顔写真登録を読み込めません。画面を再読み込みしてください。',true);
        window.TNPersonal.open(state.driver,notify).catch(()=>notify('顔写真登録を開けませんでした。',true));return;
      }
      if(d.gPool){switchDraw(d.gPool);return;}
      if('gPoints' in d){go('quests');return;}
      if(!d.gAct)notify('');
      if('gShowGoal' in d && state.goal){
        tab='body';category=state.goal.group;chosen=state.goal.id;ownedOnly=false;
        render(true);
        const button=q('[data-g-item][aria-pressed=true]');
        button?.scrollIntoView({block:'nearest'});safeFocus(button);
        return;
      }
      if('gPlate' in d||d.gSlot){
        if('gPlate' in d){tab='car';selectedSlot.car='plate';}
        else selectedSlot[tab]=d.gSlot;
        ownedOnly=false;
        chosen=null;
        render(true);return;
      }
      if('gGroup' in d){category=d.gGroup;chosen=null;render(true);return;}
      if('gOwned' in d){ownedOnly=!ownedOnly;chosen=null;render(true);return;}
      if('gCancelBuy' in d){confirming='';redrawPreview();safeFocus(q('[data-g-act="review"]'));return;}
      if(d.gItem){confirming='';chosen=chosen===d.gItem&&!item(d.gItem)?.equipped?null:d.gItem;redrawPreview();return;}
      if(d.gAct)change(d.gAct);
    }
    function key(e){
      if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();
        if(confirming){confirming='';redrawPreview();safeFocus(q('[data-g-act="review"]'));return;}
        close();return;
      }
      if(e.key!=='Tab')return;
      const list=all('button:not(:disabled),input,summary,[tabindex="0"]').filter(b=>b.getClientRects().length);
      if(!list.length)return;
      const first=list[0], last=list[list.length-1];
      if(e.shiftKey&&e.target===first||!e.shiftKey&&e.target===last){
        e.preventDefault();(e.shiftKey?last:first).focus();
      }
    }
    function close(){
      if(disposed)return;
      disposed=true; active=null;window.TNEditor?.close();
      document.removeEventListener('tn-art-ready',schedule);
      window.removeEventListener('resize',schedule);
      viewport?.removeEventListener('resize',fitKeyboard);
      viewport?.removeEventListener('scroll',fitKeyboard);
      observer?.disconnect();thumbs?.disconnect();
      if(typeof unsubscribe==='function')unsubscribe();
      cancelAnimationFrame(liveFrame);cancelAnimationFrame(repaint);clearTimeout(clearNotice);clearTimeout(flashTimer);
      if(dlg.open)dlg.close?.();
      dlg.remove();
      document.documentElement.classList.remove('tn-garage-open');
      safeFocus(opener?.isConnected?opener:document.querySelector('[data-race-garage]'));
    }

    active={close};
    dlg.addEventListener('click',click);
    dlg.addEventListener('keydown',key);
    dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
    dlg.addEventListener('close',close);
    dlg.addEventListener('submit',e=>{e.preventDefault();change('plate')});
    dlg.addEventListener('focusin',fitKeyboard);
    dlg.addEventListener('focusout',()=>requestAnimationFrame(fitKeyboard));
    viewport?.addEventListener('resize',fitKeyboard);
    viewport?.addEventListener('scroll',fitKeyboard);
    document.addEventListener('tn-art-ready',schedule);
    window.addEventListener('resize',schedule);
    document.body.appendChild(dlg);
    document.documentElement.classList.add('tn-garage-open');
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
    render(true); safeFocus(q('[data-g-close]'));
    if(window.ResizeObserver){observer=new ResizeObserver(schedule);observer.observe(stage);}
    refresh=()=>{
      if(disposed)return;
      if(busy){pendingRefresh=true;return;}
      pendingRefresh=false;
      state=api.read();
      if(!state?.driver){close();return;}
      if(slot()==='plate'&&q('#ggPlateNo') && (q('#ggPlateNo')===document.activeElement ||
        q('#ggPlateNo').value!==q('#ggPlateNo').defaultValue)){
        balances();
        all('[data-g-act]').forEach(el=>{el.disabled=block()});
        return;
      }
      render();
    };
    unsubscribe=api.subscribe?.(refresh);
  }
  window.TNGarage = {open,close:()=>active?.close()};
})();
