/* Compare published and estimated end times at a glance. */
(() => {
  'use strict';
  if (typeof paneEv!=='function')return;
  const prefs=new Map();
  const key=k=>typeof ME!=='undefined'&&ME?.user?.id?accountKey_('tn.agenda.'+k):'tn.agenda.preview.'+k;
  function read(k) {
    const name=key(k);
    if(prefs.has(name))return prefs.get(name);
    try{return localStorage.getItem(name);}catch(_){return null;}
  }
  function save(k,value){
    const name=key(k);
    prefs.set(name,value);
    try{localStorage.setItem(name,value);}catch(_){}
  }
  // The tour can show both real views without changing this member's stored choice.
  const detail=()=>(document.documentElement.dataset.tnTourMode || read('mode'))==='full';
  window.TNAgendaFull=detail;
  const labels={barasi:'バラシ',event:'公演',hanyu:'搬入',hotel:'ホテル催事'};
  function dayNote(x){
    const note=String(x.r||'').replace(/^\s*📅\s*/u,'').trim();
    const title=String(x.t||'').normalize('NFKC');
    const text=note+' '+title;
    const part=text.match(/(\d+)日(?:間)?中の?\s*(初日|最終日|\d+日目)/);
    if(part){
      const current=part[2]==='初日'?1:part[2]==='最終日'?+part[1]:parseInt(part[2],10);
      return (current===+part[1]?'最終日':current===1?'初日':current+'日目')+'（'+current+'/'+part[1]+'）';
    }
    const marker=text.match(/最終日|初日|\d+日目/);
    if(marker)return marker[0];
    if(/連日|複数日|日間/.test(text))return '日程の内訳は未確認';
    return '';
  }
  const minutes=t=>{
    const m=/^(\d{1,2}):([0-5]\d)/.exec(t||'');
    if(!m)return 9999;
    return (+m[1]+(+m[1]<7?24:0))*60+Number(m[2]);
  };
  const shortTime=(v,isEstimate)=>v?'<b>'+esc(v)+'</b>'+(isEstimate?'<small>予想</small>':''):'<span>未定</span>';
  const all=day=>Array.isArray(day?.list)?day.list.filter(x=>x&&typeof x==='object'): [];
  const originalSplit=evSplit, originalRows=evRows;
  evSplit=function(day){
    const sp=originalSplit(day);
    // Keep unscheduled tear-down details and multi-day information visible.
    const extra=sp.hid.filter(x=>x.k==='barasi'||dayNote(x));
    if(!extra.length)return sp;
    return {show:sp.show.concat(extra),hid:sp.hid.filter(x=>!extra.includes(x))};
  };
  function agenda(day){
    const list=evSplit(day);
    const rows=list.show.map(x=>x.k==='barasi'&&!x.official?{...x,s:'',e:'',candidate:true}:x).sort((a,b)=>minutes(a.e)-minutes(b.e)||minutes(a.s)-minutes(b.s)||String(a.v).localeCompare(String(b.v),'ja'));
    if(!rows.length)return '<p class="empty">時刻が確認できる予定はありません。</p>'+evHidNote(list.hid);
    return '<div class="tn-agenda"><table><thead><tr><th scope="col">会場・日程</th><th scope="col">開始</th><th scope="col">終了</th></tr></thead><tbody>'+
    rows.map(x=>{
      const note=dayNote(x);
      const label=x.old?'更新未確認':x.conflict?'終了情報に相違':x.candidate?'搬出候補・未確認':x.k==='event'?(x.sk==='開園'?'開園・閉園':''):labels[x.k]||'';
      const title=evTitleTxt_(x);
      return '<tr><th scope="row"><b>'+esc(x.v||'会場未定')+'</b>'+
        (label||note?'<small>'+[label,note].filter(Boolean).map(esc).join(' ・ ')+'</small>':'')+
        (title?'<span class="tn-evt-title">'+esc(title)+'</span>':'')+
        '</th><td>'+shortTime(x.s,false)+'</td><td class="tn-end'+(x.g?' estimated':'')+'">'+shortTime(x.e,x.g)+'</td></tr>';
    }).join('')+'</tbody></table></div>'+evHidNote(list.hid);
  }
  evRows=function(day,slim){
    if(slim||!detail())return agenda(day);
    if(!all(day).length)return originalRows(day,slim);
    const enriched={...day,list:all(day).map(x=>{
      if (x.k==='barasi') return {...x,s:'',e:'',r:'当時の配信情報。搬出時刻は未確認です。'};
      const label=dayNote(x);
      return label&&!x.r&&!String(x.t||'').includes(label)?{...x,r:label}:x;
    })};
    return originalRows(enriched,slim);
  };
  const originalPane=paneEv;
  paneEv=function(){
    const toggle='<div class="tn-ev-mode" role="group" aria-label="イベント表示">'+
      '<button type="button" data-ev-mode="quick" aria-pressed="'+!detail()+'">簡易版</button>'+
      '<button type="button" data-ev-mode="full" aria-pressed="'+detail()+'">詳細版</button></div>';
    let html=originalPane().replace('<nav class="tn-event-week"',toggle+'<nav class="tn-event-week"');
    if(!detail())html=html.replace('<b>開演・終演時刻</b>と、会場に着く目安を表示します。','終了時刻の早い順です。「予想」は推定時刻です。');
    else html=html.replace('<b>開演・終演時刻</b>と、会場に着く目安を表示します。','「発表」は会場の発表時刻、「予定」は推定時刻です。');
    return html;
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ev-mode]');
    if(!b || tab!=='ev' || b.getAttribute('aria-pressed')==='true')return;
    save('mode',b.dataset.evMode==='full'?'full':'quick');
    render();
    document.querySelector('.tn-ev-mode [aria-pressed="true"]')?.focus({preventScroll:true});
  });
  // Show the automatic event notice only once per member and operational day.
  // Manual review is always available, including after the notice is closed.
  const showPrevious=evBoot;
  evBoot=function(){
    evDotOnly_();
    if(!ME||read('notice')===evNight()||document.getElementById('eventNotice')||document.hidden)return;
    if(typeof tutDone==='function'&&!tutDone()) return;
    showPrevious();
    if(document.getElementById('eventNotice'))save('notice',evNight());
  };
  evHiddenToday=()=>read('hidden')===evNight();
  evHideToday=()=>save('hidden',evNight());
  document.addEventListener('change',e=>{
    if(e.target.id==='evHide')save('hidden',e.target.checked?evNight():'');
  });
})();
