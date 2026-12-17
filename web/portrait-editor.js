// The selected file and its decoded pixels live only for this edit. Only the
// confirmed 440 x 480 ink rendering is passed to the account's storage adapter.
(() => {
  'use strict';
  let current;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const canvas=(w,h)=>{
    const el=document.createElement('canvas');
    el.width=w; el.height=h;
    return el;
  };
  const release=c=>{if(c)c.width=c.height=0};
  const focus=el=>{try{el?.focus({preventScroll:true})}catch(_){el?.focus()}};
  // Match the local portrait's circular clip and eye anchor in TNArt.
  const radius=86/.454, eyeY=170, centerY=eyeY+13/.454;
  const isImage=f=>/^image\/(?:jpe?g|png|webp|heic|heif)(?:-sequence)?$/i.test(f.type) ||
    ((!f.type||f.type==='application/octet-stream')&&/\.(?:jpe?g|png|webp|heic|heif)$/i.test(f.name));
  function open(options){
    const {id,name,hasPortrait,save,remove}=options||{};
    if(!['kai','pon'].includes(id)||typeof save!=='function'||typeof remove!=='function')return;
    current?.close();
    const opener=document.activeElement,dlg=document.createElement('dialog');
    dlg.id='tnPortraitEditor';
    dlg.setAttribute('aria-labelledby','peTitle');
    dlg.setAttribute('aria-describedby','pePrivacy');
    dlg.innerHTML=`
      <div class="pe-base">
        <div class="pe-top">
          <h2 id="peTitle">顔写真登録</h2>
          <span data-pe-driver></span>
          <button type="button" data-pe-close autofocus>閉じる</button>
        </div>
        <div class="pe-main">
          <div class="pe-stage">
            <div class="pe-frame">
              <canvas width="386" height="386" data-pe-view role="img" aria-label="顔アイコンのプレビュー" aria-describedby="peHint"></canvas>
              <span class="pe-guide" aria-hidden="true"></span>
            </div>
            <div class="pe-tools" hidden>
              <button type="button" data-pe-rotate aria-label="写真を右に90度回転">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0 -1 7M20 4v6h-6"/></svg>
              </button>
              <button type="button" data-pe-reset>リセット</button>
            </div>
          </div>
          <div class="pe-panel">
            <div class="pe-intro">
              <h3></h3>
              <p>正面を向いた一人の顔が、中央に大きく写った写真を選んでください。</p>
            </div>
            <div class="pe-controls" hidden>
              <p id="peHint">顔をドラッグして位置を調整できます。</p>
              <label><span>大きさ</span><input type="range" data-pe-zoom aria-label="顔の大きさ" min="40" max="300" step="1" value="100"><output>100%</output></label>
              <label><span>線の強さ</span><input type="range" data-pe-ink aria-label="線の強さ" min="0" max="100" value="80"><output>80%</output></label>
            </div>
            <p id="pePrivacy">元写真は保存・送信しません。顔アイコンはこのブラウザ内でアカウントごとに保存します。</p>
          </div>
        </div>
        <p class="pe-status" role="status" aria-live="polite" aria-atomic="true"></p>
        <div class="pe-actions">
          <input data-pe-file hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif">
          <button type="button" data-pe-remove>登録を削除</button>
          <button type="button" data-pe-choose></button>
          <button type="button" data-pe-save disabled hidden>保存</button>
        </div>
      </div>
      <div class="pe-shade" hidden>
        <section class="pe-panel-confirm" role="alertdialog" aria-modal="true" aria-labelledby="peAsk" aria-describedby="peText">
          <h3 id="peAsk"></h3><p id="peText"></p>
          <div class="pe-actions">
            <button type="button" data-pe-cancel>戻る</button>
            <button type="button" data-pe-confirm></button>
          </div>
        </section>
      </div>`;
    const q=sel=>dlg.querySelector(sel),get=k=>q('[data-pe-'+k+']');
    const input=get('file'),view=get('view'),ctx=view.getContext('2d');
    const zoom=get('zoom'),ink=get('ink'),shade=q('.pe-shade'),base=q('.pe-base');
    const status=q('.pe-status'),controls=q('.pe-controls'),pick=get('choose');
    const intro=q('.pe-intro'),tools=q('.pe-tools'),body=q('.pe-main');
    const reset=get('reset'),rotate=get('rotate'),end=get('close'),store=get('save'),del=get('remove');
    const ok=get('confirm'),cancel=get('cancel');
    const aligned=canvas(440,480),g=aligned.getContext('2d',{willReadFrequently:true});
    const owner=id==='kai'?'カイト':'ポンコツ';
    get('driver').textContent=name||owner;
    intro.querySelector('h3').textContent=hasPortrait?'登録中の顔アイコン':'写真から顔アイコンを作成';
    const accent=id==='kai'?'#ff9abf':'#78ecd7';
    dlg.style.setProperty('--pe-accent',accent);
    let source,face,finished,last,decoder,watchdog,inkTimer,disposed=false,loading=false,busy=false,dirty=false;
    let sequence=0,version=0,ready=-1,drag=null,dx=0,dy=0,turn=0,confirmation='';
    const live=n=>!disposed && n===sequence;
    const canEdit=()=>!disposed && source && !busy && !loading && !confirmation;
    function tell(message='',error=false){
      status.textContent=message;
      status.classList.toggle('pe-error',error);
    }
    function disposeDecode(){
      clearTimeout(watchdog);
      const d=decoder;
      decoder=null;
      if(d){
        d.img.onload=d.img.onerror=null;
        d.img.removeAttribute('src');
        URL.revokeObjectURL(d.url);
      }
    }
    function clearEdit(){
      clearTimeout(inkTimer);disposeDecode();
      drag=null;view.classList.remove('pe-drag');
      release(source);source=null;face=null;
      release(finished);finished=null;dirty=false;
      ready=-1;version++;
      g?.clearRect(0,0,440,480);
    }
    function repaintDefault(event){
      if(event.detail===id && !source && !disposed && !busy)empty();
    }
    function close(){
      if(disposed)return;
      disposed=true;sequence++;
      document.removeEventListener('tn-art-ready',repaintDefault);
      if(current?.close===close)current=null;
      input.value='';clearEdit();release(aligned);release(view);
      if(dlg.open)dlg.close?.();
      dlg.remove();
      if(opener?.isConnected)focus(opener);
    }
    function refresh(){
      const editing=!!source;
      dlg.toggleAttribute('data-editing',editing);
      dlg.setAttribute('aria-busy',String(loading||busy));
      controls.hidden=tools.hidden=!editing;
      intro.hidden=editing;
      store.hidden=!editing;
      del.hidden=!hasPortrait || editing;
      pick.textContent=editing?'写真を選び直す':hasPortrait?'別の写真を選ぶ':'写真を選ぶ';
      pick.classList.toggle('pe-primary',!editing);
      end.disabled=busy;
      for(const el of [pick,del,rotate,reset,zoom,ink])el.disabled=loading||busy;
      store.disabled=loading||busy||!finished||ready!==version||!!drag;
      view.tabIndex=editing?0:-1;
      view.setAttribute('aria-label',editing?'顔の位置を調整。ドラッグまたは矢印キーで移動':'顔アイコンのプレビュー');
    }
    function empty(){
      if(!ctx)return;
      ctx.clearRect(0,0,386,386);
      if(window.TNArt?.face)TNArt.face(ctx,{id,name:name||owner,gear:{}},193,193,190);
      else{
        ctx.strokeStyle=accent;ctx.lineWidth=8;
        ctx.beginPath();ctx.arc(193,147,64,0,2*Math.PI);ctx.stroke();
        ctx.beginPath();ctx.arc(193,346,109,Math.PI,2*Math.PI);ctx.stroke();
      }
    }
    function preview(c){
      const side=radius*2;
      ctx.clearRect(0,0,386,386);
      ctx.drawImage(c,220-radius,centerY-radius,side,side,0,0,386,386);
    }
    function draw(){
      const factor=102/face.distance*(+zoom.value/100);
      g.fillStyle='#1e354a';g.fillRect(0,0,440,480);
      g.save();g.translate(220+dx,eyeY+dy);g.rotate(-face.angle+turn);
      g.scale(factor,factor);g.imageSmoothingQuality='high';
      g.drawImage(source,-face.x,-face.y);g.restore();
    }
    function ranges(){
      for(const el of [zoom,ink]){
        el.nextElementSibling.textContent=el.value+'%';
        el.setAttribute('aria-valuetext',el.value+'%');
      }
    }
    function render(){
      if(disposed||!source||busy||loading)return;
      clearTimeout(inkTimer);
      const rev=++version;
      release(finished);finished=null;
      draw();preview(aligned);ranges();refresh();
      if(drag)return;
      tell('顔アイコンを作成中…');
      inkTimer=setTimeout(()=>{
        if(disposed||rev!==version)return;
        try{
          const out=window.TNInk.render(aligned,{strength:+ink.value/100});
          if(!(out instanceof HTMLCanvasElement)||out.width!==440||out.height!==480||out===aligned)throw Error();
          finished=out;preview(finished);ready=rev;
          tell(face.reliable?'顔の位置と仕上がりをご確認ください。':'両目が中央に来るように調整してください。');
        }catch(_){
          tell('顔アイコンを作成できませんでした。写真を選び直してください。',true);
        }
        refresh();
      },125);
    }
    function restore(){
      dx=dy=turn=0;zoom.value='100';ink.value='80';render();
    }
    function fail(n,why){
      if(!live(n))return;
      sequence++;loading=false;clearEdit();empty();
      tell(why,true);refresh();focus(pick);
    }
    async function prepare(img,n){
      if(!live(n))return;
      try{
        const w=img.naturalWidth,h=img.naturalHeight;
        if(!w||!h||Math.min(w,h)<72||w*h>55000000)
          return fail(n,'写真の大きさを確認し、顔がはっきり写った写真を選んでください。');
        const scale=Math.min(1,1536/Math.max(w,h));
        const small=canvas(Math.round(w*scale),Math.round(h*scale));
        small.getContext('2d').drawImage(img,0,0,small.width,small.height);
        disposeDecode();
        const W=small.width,H=small.height;
        let found,timer;
        try{
          found=await Promise.race([window.TNAlign.find(small),new Promise(resolve=>{timer=setTimeout(resolve,5500)})]);
        }catch(_){/* Manual adjustment is always available. */}
        finally{clearTimeout(timer)}
        if(!live(n)){release(small);return}
        face=found&&[found.x,found.y,found.distance,found.angle].every(Number.isFinite)&&
          found.distance>2&&found.x>=0&&found.x<W&&found.y>=0&&found.y<H?found:
          {x:W*.5,y:H*.426,distance:Math.min(W,H)*.22,angle:0,reliable:false};
        source=small;loading=false;dirty=true;
        restore();body.scrollTop=0;focus(view);
      }catch(_){fail(n,'写真を読み込めませんでした。別の写真でお試しください。')}
    }
    function load(){
      const file=input.files?.[0];input.value='';
      if(!file||busy||disposed||confirmation)return;
      const n=++sequence;
      clearEdit();empty();loading=true;refresh();
      if(!isImage(file))return fail(n,'JPEG、PNG、WebP、または対応端末のHEIC写真を選んでください。');
      if(file.size>25*1024*1024 || !file.size)return fail(n,'25 MB以下の写真を選んでください。');
      const error=()=>fail(n,'この写真は開けません。JPEGかPNGに変換してお試しください。');
      try{
        tell('顔の位置を確認中…');
        const img=new Image(),url=URL.createObjectURL(file);
        decoder={img,url};
        img.onload=()=>prepare(img,n);img.onerror=error;
        watchdog=setTimeout(error,15000);img.src=url;
      }catch(_){error()}
    }
    function pan(x,y){
      dx=clamp(x,-168,168);dy=clamp(y,-147,198);
      render();
    }
    function finishDrag(e){
      if(!drag||drag.id!==e.pointerId)return;
      drag=null;view.classList.remove('pe-drag');render();
    }
    view.addEventListener('pointerdown',e=>{
      if(!canEdit()||drag||e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,k:radius*2/view.getBoundingClientRect().width};
      view.setPointerCapture?.(e.pointerId);
      view.classList.add('pe-drag');refresh();
    });
    view.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId||!canEdit())return;
      pan(drag.dx+(e.clientX-drag.x)*drag.k,drag.dy+(e.clientY-drag.y)*drag.k);
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(k,finishDrag);
    view.addEventListener('keydown',e=>{
      const dir=({ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]})[e.key];
      if(!canEdit()||!dir)return;
      e.preventDefault();const d=e.shiftKey?20:5;pan(dx+d*dir[0],dy+d*dir[1]);
    });
    function ask(action){
      if(disposed||busy||confirmation)return;
      if(action==='close'&&!dirty){close();return}
      if(action==='save'&&store.disabled)return;
      if(action==='remove'&&(!hasPortrait||del.disabled))return;
      const messages={
        save:[hasPortrait?'顔アイコンを変更しますか？':'この顔で登録しますか？',
          hasPortrait?'登録中の顔アイコンを上書きします。':owner+'の顔アイコンとして、このブラウザに保存します。',
          hasPortrait?'上書き保存':'保存する'],
        remove:['登録した顔アイコンを削除しますか？',id==='pon'?'このブラウザで登録した顔を削除し、ポンコツの標準イラストに戻します。':'登録した顔アイコンを削除して、元のシルエットに戻します。','削除する'],
        close:['編集を終了しますか？','作成した顔アイコンは保存されません。','保存せず終了']
      };
      const [title,detail,label]=messages[action];
      confirmation=action;
      last=document.activeElement;q('#peAsk').textContent=title;
      q('#peText').textContent=detail;ok.textContent=label;
      ok.className=action==='save'?'pe-primary':'pe-danger';
      shade.hidden=false;base.inert=true;focus(cancel);
    }
    function dismiss(){
      confirmation='';shade.hidden=true;base.inert=false;focus(last);
    }
    async function commit(){
      if(!confirmation||disposed||busy)return;
      const action=confirmation;
      if(action==='close'){close();return}
      if(action==='save'&&(store.disabled||!finished||ready!==version)){dismiss();return}
      busy=true;dismiss();refresh();tell(action==='save'?'保存中…':'削除中…');
      try{
        if(action==='save')await save(finished);
        else await remove();
        if(!disposed)close();
      }catch(error){
        if(disposed)return;
        busy=false;refresh();
        if(error?.message==='Storage changed'){
          tell('変更を保存できませんでした。空き容量を確認し、顔写真登録を開き直してください。',true);
          focus(end);return;
        }
        tell(action==='save'?'保存できませんでした。ブラウザの保存設定や空き容量をご確認ください。':'削除できませんでした。もう一度お試しください。',true);
        focus(action==='save'?store:del);
      }
    }
    function escape(){if(!busy){if(confirmation)dismiss();else ask('close')}}
    end.onclick=()=>ask('close');
    ok.onclick=commit;cancel.onclick=dismiss;
    del.onclick=()=>ask('remove');store.onclick=()=>ask('save');
    pick.onclick=()=>{if(!busy&&!loading&&!confirmation)input.click()};
    input.onchange=load;
    zoom.oninput=ink.oninput=()=>{if(canEdit())render()};
    reset.onclick=()=>{if(canEdit())restore()};
    rotate.onclick=()=>{if(canEdit()){turn+=Math.PI/2;render()}};
    dlg.addEventListener('cancel',e=>{e.preventDefault();escape()});
    dlg.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();escape()}
      if(e.key==='Tab'&&confirmation){e.preventDefault();focus(document.activeElement===cancel?ok:cancel)}
    });
    dlg.addEventListener('close',close);
    current={close};
    document.body.appendChild(dlg);
    if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
    document.addEventListener('tn-art-ready',repaintDefault);
    empty();refresh();
    if(!g||!ctx||!window.TNInk?.render){
      pick.disabled=true;
      tell('顔アイコンの作成機能を読み込めませんでした。ページを再読み込みしてください。',true);
    }
    focus(pick.disabled?end:pick);
    return current;
  }
  window.TNEditor={open,close:()=>current?.close()};
})();
