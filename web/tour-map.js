// Show the real page, keep navigation in view and avoid saving intermediate routes.
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  // Keep all names inline if the interactive map couldn't load. Once the
  // station breakdown works, each alias is also available with its count.
  const standWire = window.standWire_;
  const mapCenters = new WeakMap();
  if (typeof standWire === 'function') window.standWire_ = function(...args) {
    const result = standWire.apply(this,args);
    const point=args[2]?.[0];
    if (point) mapCenters.set(args[0],[point.lat,point.lon]);
    document.querySelectorAll('.standtable [data-standinfo]').forEach(button=>{
      if (typeof button.onclick !== 'function') return;
      const names = button.closest('tr')?.querySelector('td:first-child small');
      if (names?.tagName === 'SMALL') {
        button.title = names.textContent;
        names.hidden = true;
        names.style.display = 'none';
      }
      button.setAttribute('aria-label',button.dataset.standinfo+'の内訳を表示');
    });
    return result;
  };
  if (typeof tutOpen !== 'function' || typeof render !== 'function') return;
  // Point to the real controls, even if someone has moved them to another menu.
  // A rehearsal only has the read-only actions listed here. It cannot save a ride,
  // submit feedback, request a photo or spend points.
  const chapters = [
    ['in','記録',[
      ['はじめに','#tabs','俺はシロタク。停車中に一緒に試そか。「次へ」で順番に進めるで。この案内の右上にある「▾」を押せば、好きなページから始められるで。'],
      ['天気と雨の見通し','.bncard .bnwx','気温と雨の予報はここや。「詳しく」が出てたら、押して時間ごとの降水確率を見てみよか。',{button:'雨の予報', detail:'[data-rain]'}],
      ['フリーモード','#tnRace','安全な場所に止めてから「停車中に再生」や。仲間の車が隣に並んだり、対向車線を通ったりするで。実際の居場所とは関係あらへんよ。'],
      ['経路を振り返る','[data-drive-route]','「経路」で「この端末に経路を保存」をオンにすると、記録ページを開いてる間の位置が残るで。破線の区間は実際の道順までは分からへんよ。'],
      ['ガレージ','[data-race-garage]','「ガチャ」で車や行灯が当たるで。「パーツ」の通常色は何度でも無料や。見学中はポイントを使わへんから、気軽に試してみ。',{button:'見学する', action:'garage'}],
      ['新規の記録','#tnRecordForm > h2','記録するときは車の下の見出しを押すんや。光ってるとこを押してみてな。もう一度押すと閉じるで。',{action:'advance'}],
      ['記録の営業日は16時から','#f_date','ここで記録する営業日を選ぶんや。LINEで日付を省いたら、送信時刻で決まるで。土曜の16時から日曜の15時59分までは土曜分や。',{label:true}],
      ['乗車場所','#f_place','乗せた場所をここに入れるんや。よく使う乗り場は、下に名前が出てたら押すだけでええで。',{label:true}],
      ['発車時間','#f_dep','23時15分なら「2315」や。乗車場所と発車時間は必須やで。運賃や待ち時間が分からんときは空欄でええよ。',{label:true}],
      ['記録を保存','#tnRecordForm #add','営業日と入力内容を確かめてから、ここで保存や。今は練習やから、記録は増えへんで。'],
      ['絞り込み','#fHead','ここを押すと、誰の記録を見るか、曜日やエリア、期間を選べるで。まず開いてみよか。',{action:'advance'}],
      ['朝7時に何が変わる？','#filter-day','朝7時に、絞り込みの営業曜日と期間、イベントの「今日」が切り替わるんや。土曜の朝8時なら、画面は土曜。日付なしでLINEを送ると、まだ金曜分やで。',{row:'.frow'}],
      ['「自動」で比べる期間','#filterFields [data-filt="period"]','毎月15日が締め日や。16日から月末までは、直前の15日で締めた1か月分を表示するで。1〜15日は、今月分に過去の同じ締め月も加えて比べるんや。',{row:'.frow'}],
      ['乗り場別の実績','.standtable [data-tn-place-detail]','📍か乗り場名で場所が開くで。待ち時間や運賃は「詳細」を押してみよか。',{button:'内訳を見る',detail:'self'}],
      ['乗車記録一覧','.tnLedger .tnSheet','「付」は付けた時刻、「待」は待ち時間、「発」は発車時刻や。横に続く表は光ってるところを左右に動かしてみてな。',{action:'swipe',button:'右の列へ', slice:155}]
    ]],
    ['g','グラフ',[
      ['乗り場を選ぶ','.tnGraphPicker','最初は「新地4」や。乗り場を選び直したり、隣の「探す」に名前を入れたりできるで。'],
      ['棒を押して明細を見る','.tnGraphStats .mnbar[data-mnd]','光ってる棒を押してみてな。平均運賃のもとになった記録を、1件ずつ確かめられるで。',{button:'明細を見る',detail:'self',context:'.mnplot'}]
    ]],
    ['ratio','パーセント',[
      ['乗り場別の割合','.tnRanking .rrName[data-midp]','ここは5,000円以上の割合や。「内訳」を押して、何件中何件やったか確かめてみてな。',{detail:'self',button:'内訳を見る',context:'.rrArea'}],
      ['時間帯別の割合','.rrHourChart [data-tn-time]','こっちは1万円以上の割合や。エリアごとに、気になる時間帯の行を押すと、平均運賃や乗り場まで分かるで。',{button:'時間の内訳',detail:'self',context:'.rrTimeGroup'}]
    ]],
    ['map','乗り場一覧',[
      ['地図を拡大する','#pinMap','地図の左上にある「＋」で拡大、「−」で縮小や。光ってる「＋」を押して、道の見え方を変えてみよか。',{action:'zoom',button:'拡大する'}],
      ['ピンの見方','#pinMap','ピンの数字は件数、円の色は運賃の内訳や。光ってるピンを押して、どの乗り場の記録か見てみてな。',{action:'pin',button:'ピンを見る'}],
      ['乗り場別の実績','.standtable [data-standinfo]','📍か乗り場名を押すと位置を表示するで。内訳は「詳細」や。',{detail:'self',button:'内訳を見る',context:'.standtable'}]
    ]],
    ['nippo','日報',[
      ['日報の写真を選ぶ','#panes .nippick','ここで日報の写真を選んで「取込開始」や。読み取れたら営業日と金額を確かめて、追加する行だけ選んでな。']
    ]],
    ['recommend','乗り場候補',[
      ['並ぶ時間を比べる','#recommendPage .hotc','候補の場所と時間を一緒に見てな。過去の記録をもとにしてるから、今日の混み具合も考えて決めよか。',{fallback:'#recommendPage .card'}]
    ]],
    ['ev','イベント',[
      ['今日と過去7日間','.tn-event-week','予定も朝7時に切り替わるで。土曜の朝6時59分までは金曜が「今日」や。下の日付を選ぶと、過去7日分も見返せるで。',{button:'前日を見る',action:'day'}],
      ['簡易版と詳細版','.tn-ev-mode','簡易版は開始と終了がひと目で分かるで。詳細版も押してみよか。案内を閉じたら、元の表示に戻るわ。',{action:'mode',button:'詳細版へ'}]
    ]],
    ['tro','トロフィー',[
      ['レベルと獲得数','.trohero','レベルが1つ上がるたびに100ptや。獲得数と、次のレベルまでに必要な数をここで確かめてな。',{demo:true}],
      ['獲得条件を確かめる','[data-tro]','トロフィーを押してみてな。何をどれだけ記録したら手に入るか、今どこまで来たかが分かるで。',{detail:'self',button:'条件を見る'}]
    ]],
    ['news','お知らせ',[
      ['更新内容を読む','#panes .newsv','新しくなったところは上から順に読めるで。下に使い方のヒントもあるから、困ったら見てな。',{fallback:'#panes .card > h2'}]
    ]],
    ['fb','フィードバック',[
      ['気になるところを伝える','#fb','どの画面で何を押したかも書いてな。送ったら、念のためLINEでもまーくに知らせてくれると助かるわ。']
    ]],
    ['set','設定',[
      ['ハプニングの切り替え','#setFun','ハプニングを止めたいときは、ここのチェックを外してな。オンにしても勝手に再生は始まらへんで。',{row:'.setrow'}],
      ['ボタンの位置','#panes .setb [data-hand]','利き手に合わせて、保存や閉じるボタンを寄せられるで。左利きなら「左利き」を選んでな。',{row:'.setrow'}],
      ['メニューの並べ替え','#setNav','「開く」を押すと並び順を変えられるで。▲▼で上下に移動、「下部へ」でよく使うページを下に出せるんや。',{row:'.setrow',button:'見てみる',detail:'#setNav',settings:true}],
      ['もう一度見るには','#setTut','「はじめての案内」の「見る」で、いつでも俺を呼べるで。ほな、気ぃつけて行ってきてな。',{row:'.setrow'}]
    ]]
  ];
  let current = null, waiting = 0, attempts = 0;
  // A rehearsal must never acknowledge unread items.
  for(const name of ['evSeeToday','newsSeen','troDot']) {
    const fn = window[name];
    if (typeof fn === 'function') window[name] = function(...args) {
      if (!current || (name === 'troDot' && args[0])) return fn.apply(this,args);
    };
  }
  window.tutOpen = function(force) {
    const app = $('#app'), dock = $('#taxiDock'), hdr = $('#hdr'), sheet = $('#fabSheet'), menu = $('#fabMenu');
    if (!app || !dock || !hdr || !sheet || !menu || current || (!force && tutDone())) return;
    clearTimeout(waiting);
    if ($('.modal, dialog[open]') || app.hidden || (typeof rideLoadFailed !== 'undefined' && rideLoadFailed && !lastRideLoad)) {
      if (!force && ++attempts <= 30) waiting = setTimeout(() => window.tutOpen(false), 1500);
      return;
    }
    attempts = 0;
    const root = document.documentElement;
    const previous = {tab, top:window.scrollY, fold:document.body.classList.contains('hdrcl'),
      focus:document.activeElement, inert:app.hasAttribute('inert'), day:selectedEventDate_, night:filterNight,
      formOpen:$('#tnRecordForm')?.classList.contains('fold')===false, filters:filtOpen,
      map:tab==='map' && pinMap ? [pinMap.getCenter(),pinMap.getZoom()] : null};
    const steps = [];
    const shell = document.createElement('div');
    shell.className = 'modal tn-guide';
    shell.setAttribute('role','dialog');
    shell.setAttribute('aria-modal','true');
    shell.setAttribute('aria-labelledby','tnGuideTitle');
    shell.setAttribute('aria-describedby','tnGuideLine');
    shell.innerHTML = '<div class="tg-ring" aria-hidden="true" hidden></div>'+
      '<button type="button" tabindex="-1" aria-hidden="true" class="tg-hit" hidden></button>'+
      '<section class="tg-view" hidden tabindex="0" aria-label="詳細"></section>'+
      '<section class="tg-pane"><div class="tg-talk"><div class="tg-head">'+
      '<img alt="シロタク" src="img/shirotaku.png"><h2 id="tnGuideTitle"></h2>'+
      '<label class="tg-menu"><span class="tg-step"></span><select aria-label="案内するページを選択"></select></label></div>'+
      '<div class="tg-sample" hidden>🏆　乗車記録 1本達成 <small>通知の見本</small></div>'+
      '<p id="tnGuideLine" aria-live="polite" aria-atomic="true"></p></div>'+
      '<div class="tg-controls"><button type="button" id="tutSkip">終了</button>'+
      '<button type="button" id="tutPrev">戻る</button><button type="button" id="tutTry" hidden></button>'+
      '<button type="button" id="tutNext">次へ</button></div></section>';
    const q = s => shell.querySelector(s);
    const panel=q('.tg-pane'), ring=q('.tg-ring'), hit=q('.tg-hit'), view=q('.tg-view'),
      next=q('#tutNext'), prev=q('#tutPrev'), skip=q('#tutSkip'), practice=q('#tutTry'),
      jump=q('select'), line=q('#tnGuideLine');
    for (const [page,name,items] of chapters) {
      const direct = $('#tabs [data-t="'+page+'"]');
      const entry = direct || $('#more [data-t="'+page+'"]');
      if (!entry || entry.hidden) continue;
      const start = steps.length;
      jump.add(new Option(name,String(start)));
      if (page !== 'in' || tab !== 'in' || !direct) {
        if (!direct) steps.push({page,start,target:'#fabMenu',nav:true,action:'advance',
          title:name+'を開く', text:'まずは下の「メニュー」を押してみてな。中に「'+name+'」があるで。',go:'メニューへ'});
        steps.push({page,start,target:(direct?'#tabs ':'#fabSheet ')+'[data-t="'+page+'"]',
          nav:true,nested:!direct,action:'advance',title:name+'へ',
          text:(direct?'下の':'開いたメニューの中の')+'「'+name+'」を押してみよか。',go:'開く'});
      }
      for(const [title,target,text,props] of items) steps.push({page,start,title,target,text,...props});
    }
    if (!steps.length) return;
    let pos=0, frame=0, tracked=null, zoomed=false, slid=false, practiceTarget=null, action='',
        viewingDay=false, garage=null, busy=false, eventPreview=false;
    const controller=new AbortController(), historySteps=[];
    const observer = typeof ResizeObserver==='function' ? new ResizeObserver(schedule) : null;
    const changes = new MutationObserver(records=>{
      if(records.some(r=>!r.target.closest?.('#tnRace') || !tracked?.isConnected)) schedule();
    });
    function listen(on,type,fn,capture=false) {
      if (!on) return;
      on.addEventListener(type,fn,capture);
      controller.signal.addEventListener('abort',()=>on.removeEventListener(type,fn,capture));
    }
    function clearMark() {
      dock.querySelectorAll('[data-tn-step]').forEach(b=>b.removeAttribute('data-tn-step'));
    }
    function release() {
      if (current !== shell) return;
      current=null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      changes.disconnect();
      controller.abort();
      garage?.close?.();
      if (!sheet.hidden) menu.click();
      shell.remove();
      app.toggleAttribute('inert', previous.inert);
      root.classList.remove('tn-guiding');
      delete root.dataset.tnTourMode;
      root.style.removeProperty('--tg-room');
      root.style.removeProperty('--tg-under');
      document.body.classList.toggle('modalon',!!$('.modal'));
      document.body.classList.toggle('hdrcl',previous.fold);
      clearMark();
      if (previous.night===filterNight) selectedEventDate_=previous.day;
      try { localStorage.setItem(TUT_KEY,'1'); } catch(e) {}
    }
    function finish() {
      if (current!==shell) return;
      release();
      // The header is tucked away on very short landscape screens during the tour.
      if (typeof barPad_==='function') barPad_();
      tab=previous.tab;
      render();
      if (previous.formOpen && $('#tnRecordForm.fold')) $('#tnRecordForm > h2')?.click();
      if (previous.filters && $('#fHead')?.getAttribute('aria-expanded')==='false') $('#fHead').click();
      if (previous.map && tab==='map') {
        const box=$('#pinMap');
        leafletReady().then(()=>{
          if (box?.isConnected && pinMap?._box===box) pinMap.setView(...previous.map,{animate:false});
        }).catch(()=>{});
      }
      window.scrollTo(0,previous.top);
      const focus=previous.focus?.isConnected && previous.focus!==document.body ? previous.focus :
        (previous.focus?.id ? document.getElementById(previous.focus.id) : null) || $('#tabs [aria-current="page"]') || menu;
      focus?.focus({preventScroll:true});
    }
    function find(step) {
      let el=$(step.target) || (step.fallback ? $(step.fallback) : null);
      if (!el) return null;
      if (step.row) el=el.closest(step.row) || el;
      if (step.label) el=el.closest('.f')?.querySelector('label') || el;
      // Expand only the current rendering, without recording the member's folds.
      for(let card=el.closest('.card');card;card=card.parentElement?.closest('.card')){
        const closed = card.id==='tnRecordForm' && step.target==='#tnRecordForm > h2';
        card.classList.toggle('fold',closed);
        const toggle=card.querySelector('h2 .fmark');
        if (toggle && toggle.getAttribute('aria-expanded')!==String(!closed)) toggle.setAttribute('aria-expanded',String(!closed));
      }
      const filter=el.closest('.filt');
      if(filter) {
        const closed=el.id==='fHead';
        filter.classList.toggle('shut',closed);
        filter.querySelector('.fhead')?.setAttribute('aria-expanded',String(!closed));
      }
      return el.getClientRects().length ? el : null;
    }
    function schedule() {
      if (current===shell && !frame) frame=requestAnimationFrame(place);
    }
    function move(to,backwards=false) {
      if (current!==shell) return;
      try {
        view.hidden=true;
        view.replaceChildren();
        practice.hidden=hit.hidden=ring.hidden=true;
        practiceTarget=null;action='';
        zoomed=slid=viewingDay=eventPreview=false;
        clearMark();
        if (!sheet.hidden) menu.click();
        if(tab==='map' && pinMap)pinMap.closePopup();
        let step;
        while((step=steps[to])) {
          if (step.nested && sheet.hidden) menu.click();
          if (!step.nav && tab!==step.page) {
            tab=step.page;
            if (tab==='ev') {selectedEventDate_='';root.dataset.tnTourMode='quick';}
            render();
          }
          if(find(step))break;
          if(step.nested && !sheet.hidden) menu.click();
          to+=backwards?-1:1;
        }
        if (!step) {finish();return;}
        if (!backwards && to!==pos) historySteps.push(pos);
        pos=to;
        jump.value=String(step.start);
        q('#tnGuideTitle').textContent=step.title;
        q('.tg-step').textContent=(pos+1)+' / '+steps.length;
        line.textContent=step.text;
        q('.tg-sample').hidden=!step.demo;
        q('.tg-talk').scrollTop=0;
        prev.hidden=!historySteps.length;
        next.textContent=step.go || (pos===steps.length-1?'完了':'次へ');
        next.focus({preventScroll:true});
        const active=step.nav && !step.nested ? $(step.target) : $('#tabs [data-t="'+step.page+'"]') || menu;
        if(active?.matches('button'))active.setAttribute('data-tn-step','');
        place();
        schedule();
      } catch(error) {
        finish();
        console.warn('操作ガイドを終了しました。',error);
      }
    }
    function detailPreview(el,step) {
      const old=new Set(document.querySelectorAll('body > .modal'));
      el.click();
      const added=Array.from(document.querySelectorAll('body > .modal')).find(n=>!old.has(n)&&n.querySelector('.modalbox'));
      if(!added) {line.textContent='今はこの内訳を開けへんみたいや。次の案内に進めるで。';return;}
      // Use the actual drill-down, but remove links and actions that could leave
      // the guide or change settings. The remaining content can still scroll.
      const box=added.querySelector('.modalbox');
      box.querySelectorAll('.modalfoot,.actions').forEach(n=>n.remove());
      box.querySelectorAll('button,a,input,select,textarea').forEach(n=>{
        if(step.settings) n.disabled=true;
        else n.replaceWith(...n.childNodes);
      });
      box.removeAttribute('aria-modal');
      box.removeAttribute('role');
      view.replaceChildren(box);
      added.remove();
      view.hidden=false;view.scrollTop=0;
      practice.textContent='閉じる';
      line.textContent=step.settings ? 'ここで順番や表示場所を変えるんや。案内中は見るだけやから、今の並びは変わらへんで。' :
        'これが今の詳しい内容や。長いときは枠の中を上下に動かしてな。「閉じる」で元の場所に戻れるで。';
      view.focus({preventScroll:true});
    }
    function markerIn(box) {
      const r=box.getBoundingClientRect(), cx=(r.left+r.right)/2, cy=(r.top+r.bottom)/2;
      let best=null, distance=Infinity;
      for (const marker of box.querySelectorAll('.pinpin')) {
        const b=marker.getBoundingClientRect();
        if (b.left<r.left || b.right>r.right || b.top<r.top || b.bottom>r.bottom) continue;
        const d=Math.abs(b.left+b.width/2-cx)+Math.abs(b.top+b.height/2-cy);
        if(d<distance){distance=d;best=marker;}
      }
      return best;
    }
    function practiceAt(step,el) {
      let button=step.button, node=el;
      action=step.action || '';
      if(step.detail) {
        node=step.detail==='self'?el:$(step.detail);
        if (node?.hasAttribute('data-standinfo') && !node.onclick) node=null;
        action='detail';
      } else if(step.action==='swipe') {
        node=el.querySelector('.ledgerTable');
        if(!node || node.scrollWidth<=node.clientWidth+1) node=null;
        else button=slid?'左の列へ':'右の列へ';
      } else if(step.action==='mode') {
        const full=root.dataset.tnTourMode==='full';
        node=$(full?'[data-ev-mode="quick"]':'[data-ev-mode="full"]');
        button=full?'簡易版へ':'詳細版へ';
      } else if(step.action==='day') {
        node=$('.tn-event-days button:nth-child('+(viewingDay?1:2)+')');
        button=viewingDay?'今日に戻る':'前日を見る';
      } else if(step.action==='zoom' || step.action==='pin') {
        const ready=pinMap?._box===el;
        const refused=$('#pinMapRetry') && !$('#pinMapRetry').hidden;
        if (step.action==='zoom') {
          node=ready ? el.querySelector(zoomed?'.leaflet-control-zoom-out':'.leaflet-control-zoom-in') : null;
          button=zoomed?'縮小する':'拡大する';
        } else {
          const popup=el.querySelector('.leaflet-popup');
          if(ready && !popup && !markerIn(el) && mapCenters.has(pinMap)) {
            pinMap.setView(mapCenters.get(pinMap),pinMap.getZoom(),{animate:false});
          }
          node=ready ? (popup || markerIn(el)) : null;
          button=popup?'ピンを閉じる':'ピンを見る';
        }
        const note=!ready ? (refused?'今は地図を読み込めへんみたいや。下の乗り場一覧でも確認できるで。':'地図を読み込んでるで。少し待つか、次の案内に進んでな。') :
          !node?'ここに表示できるピンはまだないみたいや。条件を広げて、また試してな。' :
          step.action==='zoom' && zoomed?'拡大したで。道の見え方が変わったやろ？　光ってる「−」を押せば、元の縮尺に戻せるで。' :
          node.matches('.leaflet-popup')?'これがピンの中身や。近くに複数の乗り場があるときは、候補の一覧が出るで。' : step.text;
        if(line.textContent!==note)line.textContent=note;
      }
      practiceTarget=node;
      hit.classList.toggle('tg-swipe',action==='swipe');
      practice.hidden=!button || !node;
      if(button && practice.textContent!==button)practice.textContent=button;
    }
    function act(direction) {
      if (busy || current!==shell) return;
      const step=steps[pos], el=practiceTarget;
      if (!view.hidden) {
        view.hidden=true;
        view.replaceChildren();
        line.textContent=step.text;
        practice.focus({preventScroll:true});
        place();
        return;
      }
      if(!el?.isConnected) {schedule();return;}
      busy=true;
      try {
        switch(action) {
          case 'advance': move(pos+1); return;
          case 'detail': detailPreview(el,step);break;
          case 'garage': {
            if (window.TNTrack?.openGarage) window.TNTrack.openGarage('car');
            else el.click();
            garage=$('#tnGarage[open]');
            if (!garage) line.textContent='今は準備中みたいや。読み込みが終わったら、もう一度押してみてな。';
            if(garage)garage.addEventListener('close',()=>{
              garage=null;
              if(current===shell) {next.focus({preventScroll:true});schedule();}
            },{once:true});
            break;
          }
          case 'swipe':
            slid=typeof direction==='boolean'?direction:!slid;
            el.scrollTo({left:slid?el.scrollWidth:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
            line.textContent=slid?'ほら、右には乗車場所や種類、メモがあるで。表を左右にスワイプして見比べるんや。':step.text;
            break;
          case 'day':
            viewingDay=!viewingDay;
            eventPreview=viewingDay;
            el.click();
            line.textContent=viewingDay?'前日分を開いたで。「未取得」ならその日の情報がまだ届いてへん。「今日に戻る」で元どおりや。':step.text;
            break;
          case 'mode':
            root.dataset.tnTourMode=el.dataset.evMode;
            eventPreview=el.dataset.evMode==='full';
            render();
            line.textContent=el.dataset.evMode==='full'?'詳細版や。予定が届いてたら、公演名や会場の情報を見てな。終了が予想のときは、時間に余裕を持たせよな。':step.text;
            break;
          case 'zoom':
            if(!pinMap)break;
            if (zoomed)pinMap.zoomOut(1,{animate:false});
            else pinMap.zoomIn(1,{animate:false});
            zoomed=!zoomed;
            break;
          case 'pin':
            if(el.matches('.leaflet-popup'))pinMap?.closePopup();
            else el.click();
            break;
        }
        place();schedule();
      } finally {busy=false;}
    }
    function setBounds(node,left,top,right,bottom) {
      const b=shell.getBoundingClientRect();
      Object.assign(node.style,{left:(left-b.left)+'px',top:(top-b.top)+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
    }
    function place() {
      frame=0;
      if(current!==shell || !shell.isConnected)return;
      const step=steps[pos], el=find(step), vv=window.visualViewport;
      const x0=vv?.offsetLeft||0, x1=x0+(vv?.width||innerWidth), y0=vv?.offsetTop||0, y1=y0+(vv?.height||innerHeight);
      const navTop=Math.min(y1,dock.getBoundingClientRect().top);
      const safe=getComputedStyle(shell);
      const safeL=parseFloat(safe.paddingLeft)||0, safeR=parseFloat(safe.paddingRight)||0;
      const minY=Math.max(y0,hdr.getBoundingClientRect().bottom)+8;
      const screen=shell.getBoundingClientRect();
      Object.assign(panel.style,{left:(x0+safeL+6)+'px',right:Math.max(6,screen.width-x1+safeR+6)+'px',
        bottom:(screen.bottom-navTop+5)+'px',maxHeight:Math.max(76,navTop-minY-54)+'px'});
      if (tracked!==el) {
        if (tracked)observer?.unobserve(tracked);
        tracked=el;
        if (el)observer?.observe(el);
      }
      if (view.hidden && el)practiceAt(step,el);
      const eventCard=eventPreview && tab==='ev' && find({target:'.tn-event-week ~ .card'});
      // Measure after the current controls and text wrap. The panel never sits on the dock.
      const maxY=panel.getBoundingClientRect().top-10;
      const space=Math.max(1,maxY-minY);
      root.style.setProperty('--tg-room',Math.floor(space)+'px');
      root.style.setProperty('--tg-under',Math.ceil(screen.bottom-maxY)+'px');
      ring.hidden=hit.hidden=true;
      if(!view.hidden) {
        Object.assign(view.style,{top:(minY-screen.top)+'px',maxHeight:space+'px',
          left:(x0+safeL+8)+'px',right:Math.max(8,screen.width-x1+safeR+8)+'px'});
        return;
      }
      if(!el) {
        practice.hidden=true;
        if(step.target==='#tnRace')line.textContent='フリーモードの準備中や。先に進んでも、あとで設定から案内を見直せるで。';
        return;
      }
      const inDock=dock.contains(el);
      // Scroll to the same rectangle that will receive the outline. For example the
      // day button can be well below the top of the event list in landscape mode.
      const node=eventCard || (step.target==='#pinMap' && practiceTarget ? practiceTarget :
        ['day','mode','detail'].includes(action) && practiceTarget ? practiceTarget : el);
      const input=step.label && $(step.target);
      const bounds=()=>{
        const box=node.getBoundingClientRect(), field=input?.getBoundingClientRect?.();
        if(!field)return box;
        const top=field.bottom-box.top>space ? field.top : Math.min(box.top,field.top);
        return {top,bottom:field.bottom,height:field.bottom-top,left:Math.min(box.left,field.left),right:Math.max(box.right,field.right)};
      };
      if(step.nested) {
        const scroll=sheet.querySelector('.dockContent');
        if(scroll) {
          const r=el.getBoundingClientRect(), s=scroll.getBoundingClientRect();
          const dy=r.top-s.top-(s.height-r.height)/2;
          if(Math.abs(dy)>1)scroll.scrollTop+=dy;
        }
      } else if(!inDock) {
        const r=step.target==='#pinMap'?el.getBoundingClientRect():bounds();
        const context=step.context && el.closest(step.context);
        const heading=context?.getBoundingClientRect().top;
        const offset=Number.isFinite(heading) && r.bottom-heading<space ? Math.min(r.top-heading,space*.35) : 0;
        const h=Math.min(space,step.slice || r.height);
        const yTarget=minY+Math.max(offset,Math.round((space-h)*.38));
        const dy=r.top-yTarget;
        if(Math.abs(dy)>1)window.scrollBy(0,Math.round(dy));
      }
      if (step.target==='#pinMap' && node!==el) {
        const r=node.getBoundingClientRect();
        if (r.bottom>maxY || r.top<minY) window.scrollBy(0,Math.round(r.top-minY-Math.max(0,(space-r.height)/2)));
      }
      const box=bounds();
      const clip=step.nested?sheet.querySelector('.dockContent')?.getBoundingClientRect():null;
      const low=inDock ? navTop : Math.max(minY,clip?.top||0);
      const high=inDock ? y1 : Math.min(maxY,clip?.bottom||maxY);
      let y=Math.max(low,box.top), end=Math.min(high,step.slice ? box.top+step.slice : box.bottom);
      let x=Math.max(x0+4,box.left), right=Math.min(x1-4,box.right);
      if(end-y<4 || right-x<4) return;
      setBounds(ring,x-3,y-3,right+3,end+3);
      ring.style.clipPath=inDock?'none':'inset(-150vmax -150vmax '+Math.floor(end+3-navTop)+'px -150vmax)';
      ring.hidden=false;
      if(!eventCard && action && practiceTarget && (!practice.hidden || action==='advance')){
        const wPad=Math.max(1,(44-(right-x))/2), hPad=Math.max(1,(44-(end-y))/2);
        setBounds(hit,Math.max(x0,x-wPad),Math.max(low,y-hPad),Math.min(x1,right+wPad),Math.min(high,end+hPad));
        hit.hidden=false;
      }
    }
    skip.onclick=finish;
    prev.onclick=()=>{if(historySteps.length)move(historySteps.pop(),true);};
    next.onclick=()=>move(pos+1);
    practice.onclick=()=>act();
    let drag=null, swiped=false;
    hit.onpointerdown=e=>{
      swiped=false;
      if(action!=='swipe' || !e.isPrimary)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      hit.setPointerCapture?.(e.pointerId);
    };
    hit.onpointercancel=()=>{drag=null};
    hit.onpointerup=e=>{
      if(!drag || drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag=null;
      if(action==='swipe' && Math.abs(dx)>=24 && Math.abs(dx)>Math.abs(dy)){
        swiped=true;
        act(dx<0);
      }
    };
    hit.onclick=()=>{if(!swiped)act();swiped=false;};
    jump.onchange=()=>move(Number(jump.value));
    // Don't let the app's click-away handler dismiss a menu during a guided step.
    for(const evt of ['click','focusin'])shell.addEventListener(evt,e=>e.stopPropagation());
    shell.addEventListener('keydown',e=>{
      if(e.key==='Escape') {e.preventDefault();e.stopPropagation();if(!view.hidden)act();else finish();}
      if(e.key==='Tab'){
        const first=view.hidden?jump:view;
        if(e.shiftKey && e.target===first || !e.shiftKey && e.target===next){
          e.preventDefault();(e.shiftKey?next:first).focus({preventScroll:true});
        }
      }
    });
    if (!sheet.hidden) menu.click();
    if (tab==='in' && $('#f_place'))grab();
    if (tab==='fb' && $('#fb'))fbText=$('#fb').value;
    document.body.classList.remove('hdrcl');
    document.body.classList.add('modalon');
    document.body.appendChild(shell);
    app.setAttribute('inert','');
    root.classList.add('tn-guiding');
    current=shell;
    const panes=[$('#panes'),$('#panesTop')].filter(Boolean);
    for(const node of [panel,dock,hdr,...panes])observer?.observe(node);
    for(const node of panes)changes.observe(node,{childList:true,subtree:true});
    listen(app,'scroll',schedule,true);
    listen(app,'transitionend',schedule,true);
    listen(window,'resize',schedule);
    listen(window,'scroll',schedule);
    listen(window.visualViewport,'resize',schedule);
    listen(window.visualViewport,'scroll',schedule);
    listen(window,'popstate',release,true);
    document.fonts?.ready.then(schedule);
    move(0);
  };
})();
