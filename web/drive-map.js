// A north-up local trace. Only an explicit map request loads the visible GSI
// tiles for the selected segment. The path is drawn in a separate local layer.
(() => {
  'use strict';
  const mint='#86e4cd', gold='#ffce78';
  const pad=n=>String(n).padStart(2,'0');
  function stamp(t){
    const d=new Date(t+9*3600000);
    return [(d.getUTCMonth()+1)+'/'+d.getUTCDate(),pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())];
  }
  function span(trip){
    const [a,b]=stamp(trip.points[0].t),[c,d]=stamp(trip.points[trip.points.length-1].t);
    return a+'　'+b+' – '+(a===c?'':c+' ')+d;
  }
  function distance(m){
    return m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';
  }
  function valid(t){
    return t && Array.isArray(t.points)&&t.points.length>=2&&Number.isFinite(t.meters)&&t.meters>=0
      &&t.points.every(p=>p&&Number.isFinite(p.la)&&Number.isFinite(p.lo)&&Math.abs(p.la)<85&&Math.abs(p.lo)<=180&&Number.isFinite(p.t));
  }
  function project(trip,w,h){
    const pts=trip.points.map(p=>[(p.lo+180)/360,(1-Math.asinh(Math.tan(p.la*Math.PI/180))/Math.PI)/2]);
    let l=1,r=0,t=1,b=0;
    for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    const z=Math.max(0,Math.min(17,Math.floor(Math.log2(Math.min(
      (w-66)/Math.max(r-l,1e-10),(h-74)/Math.max(b-t,1e-10))/256))));
    const world=256*2**z, x0=(l+r)*world/2-w/2, y0=(b+t)*world/2-h/2-3;
    const mpp=Math.cos(trip.points[0].la*Math.PI/180)*40075016.69/world;
    return {z,x0,y0,w,h,mpp,points:pts.map(([x,y])=>[x*world-x0,y*world-y0])};
  }
  function draw(canvas,trip,p){
    const {w,h,points,mpp}=p;
    const dpr=Math.min(3,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const g=canvas.getContext('2d');
    if(!g)return;
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const color=trip.gap?gold:mint;
    g.lineJoin='round';g.lineCap='round';
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(trip.gap)g.setLineDash([3,8]);
    g.strokeStyle='#06131fec';g.lineWidth=7;g.stroke();
    g.strokeStyle=color;g.lineWidth=3.5;g.stroke();
    g.setLineDash([]);
    const [x,y]=points[0],[X,Y]=points[points.length-1];
    function dot(x,y,r,c){
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
    }
    const joint=Math.hypot(x-X,y-Y)<17;
    dot(x,y,joint?12:8,'#081623');dot(x,y,joint?10:6,'#fff');dot(x,y,joint?8:3,'#081623');
    dot(X,Y,8,'#081623');dot(X,Y,6,color);
    // Give short sections a metric scale, without reporting false precision.
    const order=10**Math.floor(Math.log10(mpp*56));
    const units=[5,2,1].find(i=>order*i<=56*mpp)||1;
    const meters=units*order;
    g.lineWidth=1.5;g.strokeStyle='#fff';
    g.beginPath();g.moveTo(12,h-15);g.lineTo(12,h-10);g.lineTo(12+meters/mpp,h-10);g.lineTo(12+meters/mpp,h-15);g.stroke();
    g.font='600 11px system-ui,sans-serif';g.fillStyle='#fff';
    g.fillText(distance(meters),12,h-19);
  }
  let active;
  const close=()=>active?.();
  function open(opts){
    close();
    let trips=(opts.trips||[]).filter(valid),index=0,enabled=!!opts.enabled;
    let problem=!!opts.problem,overlay=false,epoch=0,ro,scheduled=0,timer=0;
    const dialog=document.createElement('dialog');
    dialog.id='tnDriveMap';
    dialog.setAttribute('aria-labelledby','tripHeading');
    dialog.innerHTML=`
      <div class="trip-head">
        <h2 id="tripHeading"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="17" r="3"/><path d="M8 17h9a3.5 3.5 0 0 0 0-7H7a3 3 0 0 1 0-6h9"/><circle cx="19" cy="4" r="3"/></svg>走行経路</h2>
        <button type="button" data-trip-close autofocus>閉じる</button>
      </div>
      <div class="trip-scroll">
        <div class="trip-content">
          <div class="trip-segments">
            <div class="trip-browse">
              <button type="button" data-trip-older aria-label="前の区間">‹</button>
              <label><span class="trip-dates"></span><span class="trip-index"></span>
                <select aria-label="区間を選択"></select></label>
              <button type="button" data-trip-newer aria-label="次の区間">›</button>
            </div>
            <div class="trip-chart">
              <div class="trip-tiles" aria-hidden="true"></div>
              <canvas role="img"></canvas>
              <div class="trip-north" aria-label="上が北">N</div>
              <span class="trip-type"></span>
              <a class="trip-source" href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer" hidden>地理院タイルを加工</a>
            </div>
            <div class="trip-metrics"><span class="trip-length"></span><span class="trip-time"></span></div>
            <p class="trip-desc"></p>
            <div class="trip-actions">
              <button type="button" data-trip-map aria-pressed="false">地図を重ねる</button>
              <button type="button" data-trip-play>停車中に再生</button>
            </div>
            <p class="trip-caption">地図を重ねるときだけ、国土地理院から表示範囲の地図を読み込みます。経路は端末上で描きます。</p>
            <p class="trip-load" role="status"></p>
          </div>
          <div class="trip-empty">
            <svg viewBox="0 0 216 68" fill="none" aria-hidden="true">
              <path d="M19 51H66Q75 51 81 41L91 24Q96 16 105 16H179" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/>
              <circle cx="19" cy="51" r="7" fill="#10273a" stroke="white" stroke-width="3"/>
              <circle cx="183" cy="16" r="14" fill="currentColor" opacity=".17"/><circle cx="183" cy="16" r="6" fill="currentColor"/>
            </svg>
            <h3></h3><p></p>
          </div>
          <div class="trip-pref">
            <div class="trip-switch"><strong>この端末に経路を保存</strong>
              <button type="button" data-trip-toggle role="switch" aria-label="この端末に経路を保存"><span></span><i aria-hidden="true"></i></button>
            </div>
            <p>位置情報を許可し、記録ページを表示している間だけ、約10m単位で保存します。オフにすると保存を停止します。</p>
            <p>このブラウザに利用者別で、直近24時間分（最大2,400地点）を保存します。期限が過ぎた記録は次に開いたときに消去します。</p>
            <div class="trip-erase">
              <button type="button" data-trip-clear>経路の履歴を消す</button>
              <div class="trip-confirm" hidden>
                <p>この端末の自分の経路をすべて消します。乗車記録は残ります。</p>
                <div class="trip-actions"><button type="button" data-trip-cancel>戻る</button><button type="button" data-trip-yes>すべて消す</button></div>
              </div>
            </div>
            <p class="trip-status" role="status"></p>
          </div>
        </div>
      </div>`;
    const $=s=>dialog.querySelector(s),button=k=>$('[data-trip-'+k+']');
    const stage=$('.trip-chart'),canvas=$('canvas'),tiles=$('.trip-tiles'),source=$('.trip-source'),picker=$('select');
    function dismiss(){
      if(active!==dismiss)return;
      active=null;cancelAnimationFrame(scheduled);ro?.disconnect();clearTiles();
      window.removeEventListener('resize',layout);
      if(dialog.open)dialog.close?.();
      dialog.remove();
      document.documentElement.classList.remove('tn-trip-open');
    }
    function clearTiles(){
      epoch++;clearTimeout(timer);tiles.replaceChildren();source.hidden=true;
      $('.trip-load').textContent='';
    }
    function mapButton(){
      button('map').textContent=overlay?'地図を隠す':'地図を重ねる';
      button('map').setAttribute('aria-pressed',String(overlay));
    }
    function showMap(p){
      const {x0,y0,w,h,z}=p,job=epoch;
      let done=0;
      const parts=[];
      const fail=()=>{
        if(job!==epoch)return;
        clearTiles();overlay=false;mapButton();
        $('.trip-load').textContent='地図を読み込めなかったため、経路図のみ表示しています。';
      };
      if(navigator.onLine===false){fail();return;}
      for(let i=Math.floor(x0/256);i<Math.ceil((x0+w)/256);i++){
        for(let j=Math.floor(y0/256);j<Math.ceil((y0+h)/256);j++){
          if(i>=0&&j>=0&&i<2**z&&j<2**z)parts.push([i,j]);
        }
      }
      if(!parts.length){fail();return;}
      $('.trip-load').textContent='地図を読み込んでいます…';
      timer=setTimeout(fail,10000);
      const group=document.createDocumentFragment();
      for(const [x,y] of parts){
        const img=new Image();
        img.alt='';img.referrerPolicy='no-referrer';
        img.style.left=x*256-x0+'px';img.style.top=y*256-y0+'px';
        img.onload=()=>{
          if(job!==epoch||++done!==parts.length)return;
          clearTimeout(timer);tiles.replaceChildren(group);source.hidden=false;
          $('.trip-load').textContent='';
        };
        img.onerror=fail;group.appendChild(img);
        img.src='https://cyberjapandata.gsi.go.jp/xyz/std/'+z+'/'+x+'/'+y+'.png';
      }
    }
    function layout(){
      cancelAnimationFrame(scheduled);
      scheduled=requestAnimationFrame(()=>{
        if(active!==dismiss||!trips.length)return;
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(w<100||h<100)return;
        const trip=trips[index],p=project(trip,w,h);
        clearTiles();draw(canvas,trip,p);if(overlay)showMap(p);
      });
    }
    function status(text){
      const node=$('.trip-status');node.textContent=text;
      if(text)node.scrollIntoView({block:'nearest'});
    }
    function setting(){
      button('toggle').setAttribute('aria-checked',String(enabled));
      button('toggle').querySelector('span').textContent=enabled?'オン':'オフ';
      if(problem){
        $('.trip-empty h3').textContent='経路を読み込めませんでした';
        $('.trip-empty p').textContent='ブラウザの保存設定と空き容量をご確認ください。';
        return;
      }
      $('.trip-empty h3').textContent=enabled?'経路の保存はオンです':'最近の走行を振り返る';
      $('.trip-empty p').textContent=enabled?'記録ページで現在地を取得してください。移動後にここを開くと、保存した区間が表示されます。':'経路を保存すると、通った道の形に合わせてフリーモードで再生できます。';
    }
    function render(){
      const trip=trips[index];
      clearTiles();overlay=false;mapButton();
      setting();$('.trip-empty').hidden=!!trip;
      $('.trip-segments').hidden=!trip;$('.trip-confirm').hidden=true;
      button('clear').hidden=false;
      if(!trip)return;
      const gap=!!trip.gap,points=trip.points;
      const secs=Math.round((points[points.length-1].t-points[0].t)/1000);
      button('older').disabled=index===trips.length-1;button('newer').disabled=!index;
      picker.selectedIndex=index;
      $('.trip-dates').textContent=span(trip);
      $('.trip-index').textContent=(index===0?'最新の区間':'区間')+'　'+(index+1)+' / '+trips.length+(trips.length>1?'　▾':'');
      $('.trip-segments').style.setProperty('--trip-color',gap?gold:mint);
      const kind=gap?'未計測':'GPS記録';
      $('.trip-type').textContent=kind;
      $('.trip-length').textContent=(gap?'直線距離 ':'概算 ')+distance(trip.meters);
      $('.trip-time').textContent=secs<60?secs+'秒':secs<3600?Math.floor(secs/60)+'分':Math.floor(secs/3600)+'時間'+Math.floor(secs/60)%60+'分';
      const detail=gap?'破線は2地点を結ぶイメージです。区間内は未計測のため、実際の道順は分かりません。':'白い丸から緑の丸まで、測位点を順につないだ概略図です。';
      $('.trip-desc').textContent=detail;
      canvas.setAttribute('aria-label',span(trip)+'　'+kind+'。上が北。'+detail);
      button('play').textContent=opts.moving?'移動中は再生不可':'停車中に再生';
      button('play').disabled=!!opts.moving;
      layout();
    }
    function action(fn){
      try{return fn()===true;}catch(_){return false;}
    }
    button('close').onclick=dismiss;
    button('toggle').onclick=()=>{
      if(!action(()=>opts.toggle(!enabled))){status('設定を保存できませんでした。ブラウザの保存領域をご確認ください。');return;}
      enabled=!enabled;setting();status(enabled?'記録ページで現在地を取得すると保存が始まります。':'新しい経路の保存を停止しました。');
    };
    button('clear').onclick=()=>{
      button('clear').hidden=true;$('.trip-confirm').hidden=false;status('');
      button('cancel').focus();
    };
    button('cancel').onclick=()=>{
      $('.trip-confirm').hidden=true;button('clear').hidden=false;button('clear').focus();
    };
    button('yes').onclick=()=>{
      if(!action(()=>opts.erase())){status('消去できませんでした。もう一度お試しください。');return;}
      trips=[];index=0;problem=false;picker.replaceChildren();render();status('経路の履歴を消去しました。');
    };
    button('map').onclick=()=>{overlay=!overlay;clearTiles();mapButton();layout();};
    button('play').onclick=()=>{
      const trip=trips[index];
      if(!trip||opts.moving)return;
      dismiss();opts.replay(trip);
    };
    for(const [i,trip] of trips.entries()){
      const option=document.createElement('option');
      option.textContent=span(trip)+(trip.gap?'　未計測':'　GPS記録');
      option.value=String(i);picker.appendChild(option);
    }
    picker.disabled=trips.length<=1;
    picker.onchange=()=>{index=picker.selectedIndex;render();};
    button('older').onclick=()=>{if(index<trips.length-1){index++;render();}};
    button('newer').onclick=()=>{if(index>0){index--;render();}};
    dialog.onclose=dismiss;
    dialog.oncancel=event=>{event.preventDefault();dismiss();};
    active=dismiss;
    document.body.appendChild(dialog);
    document.documentElement.classList.add('tn-trip-open');
    render();
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    if(window.ResizeObserver){
      ro=new ResizeObserver(layout);ro.observe(stage);
    }else window.addEventListener('resize',layout);
    layout();
  }
  window.TNDriveMap={open,close};
})();
