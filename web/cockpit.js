// Match the actual wordmark, including fallback fonts, and wrap Japanese by phrase.
(() => {
  'use strict';
  const logo=document.querySelector('#hdr h1.dn'),clock=document.getElementById('hclock');
  const mount=document.getElementById('hFace');
  if(!logo || !clock || !mount)return;
  let frame=0,mask='',quoteLayout='';
  function clockFit(force){
    const seconds=clock.querySelector('s');
    if(!seconds)return;
    seconds.classList.toggle('p5',/:(55|56|57|58|59|00)$/.test(seconds.textContent));
    const stamp=clock.firstElementChild.textContent;
    if(!force && stamp===mask)return;
    mask=stamp;
    const w=logo.getBoundingClientRect().width;
    if(!w)return;
    // Tabular numbers avoid movement when the seconds change.
    const size=n=>clock.style.setProperty('--clockSize',n+'px');
    const width=()=>Array.from(clock.children).reduce((s,el)=>s+el.getBoundingClientRect().width,0);
    size(15);
    let px=Math.min(16,Math.floor((w-4)/Math.max(1,width())*150)/10);
    size(px);
    for(let i=0;i<9 && width()>w-2;i++)size(px-=.15);
  }
  const cv=document.createElement('canvas').getContext('2d');
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
  const graphemes=segmenter?new Intl.Segmenter('ja',{granularity:'grapheme'}):null;
  // Prefer sentence boundaries, then particles. Avoid line starts such as 「、」「を」,
  // split times, decimal amounts, small kana and trailing one-character fragments.
  const tail=/^[、。，！？…?!♪♫♬\)」』）ー・･っぁぃぅぇぉゃゅょァィゥェォッャュョヵヶ゛゜ﾞﾟｰ〜～]/;
  const numeral=/[0-9０-９a-zA-Zａ-ｚＡ-Ｚ:：,.／/]/;
  const quoteBreaks=text=>{
    const parts=graphemes?Array.from(graphemes.segment(text),v=>v.segment):Array.from(text);
    const boundaries=new Set();
    if(segmenter){
      for(const v of segmenter.segment(text))boundaries.add(v.index);
    }
    const keep=new Set();
    // Positions refer to the original string, so emoji and kana with diacritics
    // don't move the word boundaries or get cut into separate lines.
    for(const m of text.matchAll(/[0-9０-９]+(?:[月時:：/／.,][0-9０-９]+)*(?:時|分|日|月|円|回|件|本|人|個|万)?|なら|から|まで|として|てな|ねん|やで|です|ます|ください|くれへん|ときは|行ってきて|では|てる|ました|ません/g)){
      for(let i=1;i<m[0].length;i++)keep.add(m.index+i);
    }
    let pos=0;
    const penalty=parts.map((ch,i)=>{
      const prev=parts[i-1]||'';
      pos+=prev.length;
      if(!i)return 0;
      if(keep.has(pos)||tail.test(ch)||/[「『（(【]/.test(prev)||numeral.test(prev)&&numeral.test(ch)||
          /[0-9０-９]/.test(prev)&&/[件本時分日円回人個万]/.test(ch))return 500;
      if(/[、。…！？!?♬♪）)」』]/.test(prev))return 0;
      if(/[はがのをにもへとでやねよぞなて]/.test(ch))return 90;
      if(/[はがをにでとへもやねよなて]/.test(prev))return 4;
      if(/[ァ-ヶーｦ-ﾟ]/.test(prev)&&/[ァ-ヶーｦ-ﾟ]/.test(ch))return 190;
      if(/[一-龥]/.test(prev)&&/[一-龥]/.test(ch))return 100;
      if(segmenter && !boundaries.has(pos))return 80;
      return 24;
    });
    return {parts,penalty};
  };
  function linesFor(data,max,px,style){
    const {parts:a,penalty}=data;
    cv.font=style.fontWeight+' '+px+'px '+style.fontFamily;
    const sizes=new Map();
    const advance=a.map(c=>{if(!sizes.has(c))sizes.set(c,cv.measureText(c).width);return sizes.get(c);});
    const score=new Array(a.length+1).fill(Infinity),breakAt=[];
    score[a.length]=0;
    for(let i=a.length-1;i>=0;i--){
      let width=0;
      for(let j=i;j<a.length;j++){
        width+=advance[j];
        if(width>max && j>i)break;
        const last=j+1===a.length;
        const cost=score[j+1]+80+(last?(i&&j===i?160:i&&j-i<=2?48:0):penalty[j+1]+Math.pow(1-width/max,2)*180);
        if(cost<=score[i]){score[i]=cost;breakAt[i]=j+1;}
      }
    }
    const lines=[];
    for(let i=0;i<a.length;i=breakAt[i])lines.push(a.slice(i,breakAt[i]).join(''));
    return lines;
  }
  function fit(){
    frame=0;clockFit(true);
    const t=mount.querySelector('.bubble .t');
    if(!t || !t.clientWidth || !cv)return;
    const text=t.textContent;
    if(!text || text.length>512)return;
    const bubble=t.parentElement;
    const height=bubble.clientHeight-(bubble.querySelector('.unl')?.offsetHeight||0)-4;
    const width=t.clientWidth;
    const hash=[text,height,width,innerWidth].join(':');
    if(hash===quoteLayout&&t.querySelector('.tnQuoteLine'))return;
    quoteLayout=hash;
    const data=quoteBreaks(text),style=getComputedStyle(t);
    const start=Math.min(15,Math.max(12,innerWidth*.033));
    let px=start,lines;
    const draw=()=>{
      t.style.setProperty('font-size',px+'px','important');
      t.replaceChildren(...lines.map(s=>{const b=document.createElement('span');b.className='tnQuoteLine';b.textContent=s;return b;}));
    };
    const floor=10.5;
    // Prefer a comfortable size with whole clauses; keep the full text accessible
    // even for arbitrarily long custom messages.
    for(;;){
      lines=linesFor(data,width-2,px,style);
      if(px<=floor || lines.length*px*1.25<=height+1)break;
      px=Math.max(floor,px-.3);
    }
    draw();
    if(t.scrollWidth>width+1){
      lines=linesFor(data,width*width/t.scrollWidth-3,px,style);draw();
    }
    const long=t.scrollHeight>t.clientHeight+1;
    t.classList.toggle('scroll-quote',long);
    t.setAttribute('title',text);t.setAttribute('aria-label',text);
    if(long)t.tabIndex=0;else t.removeAttribute('tabindex');
    t.scrollTop=0;
    const fx=mount.querySelector('.hahafx i');
    if(fx){
      fx.style.removeProperty('font-size');
      if(fx.scrollWidth>fx.clientWidth && fx.clientWidth)fx.style.fontSize=Math.max(10,parseFloat(getComputedStyle(fx).fontSize)*fx.clientWidth/fx.scrollWidth-.5)+'px';
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(fit);}
  new MutationObserver(()=>clockFit(false)).observe(clock,{childList:true,subtree:true,characterData:true});
  new MutationObserver(schedule).observe(mount,{childList:true,subtree:true,characterData:true});
  if(window.ResizeObserver){
    const observer=new ResizeObserver(schedule);
    observer.observe(mount);observer.observe(logo);
  }
  addEventListener('resize',schedule,{passive:true});
  document.fonts?.ready?.then(()=>{quoteLayout='';schedule()});
  schedule();
})();

/* Keep the server-selected status, instructions and existing recovery link.
   This element is empty for other drivers. Do not infer a healthy feed from
   a missing timestamp or issue a request on a disclosure tap. */
(() => {
  'use strict';
  const host=document.getElementById('wakeTop');
  if(!host)return;
  const close=()=>{
    const b=host.querySelector('.tnSignal[aria-expanded="true"]');
    if(!b)return;
    b.setAttribute('aria-expanded','false');
    b.nextElementSibling.hidden=true;
    return b;
  };
  function mount(){
    const bar=host.firstElementChild;
    if(!bar){delete host.dataset.state;return;}
    if(!bar.matches('.wakebar,.okbar,.restbar'))return;
    const state=bar.matches('.wakebar')?'stale':bar.matches('.restbar')?'rest':
      /\d{4}-\d\d-\d\d[ T]\d\d:\d\d/.test(bar.querySelector(':scope > span')?.textContent||'')?'ok':'unknown';
    if(state==='unknown')bar.querySelector('b').textContent='更新時刻が不明のため、連携状況を確認できません。';
    host.dataset.state=state;
    bar.querySelector('#wFold')?.remove();
    bar.classList.remove('cl');
    bar.hidden=true;
    bar.id='tnSignalInfo';
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='tnSignal';
    toggle.textContent={stale:'仕掛け停止の可能性',ok:'イベント更新あり',rest:'イベントのみ休止中',unknown:'更新時刻不明'}[state];
    toggle.setAttribute('aria-controls',bar.id);
    toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>{
      if(!close()){
        bar.hidden=false;
        toggle.setAttribute('aria-expanded','true');
      }
    };
    host.prepend(toggle);
  }
  new MutationObserver(mount).observe(host,{childList:true});
  document.addEventListener('pointerdown',e=>{if(!host.contains(e.target))close();},true);
  document.addEventListener('focusin',e=>{if(!host.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()?.focus();});
  mount();
})();
