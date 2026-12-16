// Load historical public schedules only when someone opens the event page.
// Use a separate, memory-only cache. Live feeds, account data and device records stay untouched.
(() => {
  'use strict';
  if(typeof paneEv!=='function'||typeof pastEventEntry_!=='function'||
      typeof eventDates_!=='function'||typeof scheduledAt_!=='function')return;
  const original=pastEventEntry_, pane=paneEv,card=pastEventCard_;
  const recovered=new Map();
  let retryAt=0,requestedFor='',active=false;
  const complete=(entry,d)=>!!entry?.day?.list?.length && !entry.day.last &&
    typeof entry.source==='string' && entry.source.slice(0,10)===d && scheduledAt_(entry.source)<=Date.now();
  const newer=(entry,day)=>day.advance
    ? !entry || (!entry.day.last && scheduledAt_(entry.source)<scheduledAt_(day.at))
    : !complete(entry,day.d)||scheduledAt_(entry.source)<scheduledAt_(day.at);
  pastEventEntry_=function(d){
    const previous=original(d);
    const day=recovered.get(d);
    if(!day || d>=evNight() || !eventDates_().includes(d) || !newer(previous,day))return previous;
    return {day,source:day.at,archive:true,local:false};
  };
  pastEventCard_=function(d){
    const html=card(d),entry=pastEventEntry_(d);
    if(!entry||entry.day.last||typeof entry.source!=='string'||entry.source.slice(0,10)!==prevYmd(d))return html;
    return html.replace(/配信時点の予定|この端末で保存した予定/,'<b>前日の事前予定・当日の更新は未取得</b>');
  };
  function visible(){
    return typeof tab!=='undefined'&&tab==='ev'&&!document.hidden&&!globalThis.TaxiPreviewEvents&&
      !!document.querySelector('.tn-event-week [data-evday]');
  }
  function display(changed){
    if(!changed.size||!visible())return;
    const focused=document.querySelector('.tn-event-week [data-evday]:focus')?.dataset.evday;
    const current=document.querySelector('.tn-event-week [data-evday][aria-pressed="true"]')?.dataset.evday;
    if(changed.has(current)){
      render();
      if(focused)document.querySelector('.tn-event-week [data-evday="'+focused+'"]')?.focus({preventScroll:true});
      return;
    }
    document.querySelectorAll('.tn-event-week [data-evday]').forEach(button=>{
      const d=button.dataset.evday, label=button.querySelector('small');
      if(changed.has(d)&&label)label.textContent=evSplit(pastEventEntry_(d).day).show.length+'件';
    });
  }
  async function load(){
    if(!visible()||active)return;
    const today=evNight(),dates=eventDates_().slice(1);
    if((requestedFor===today && Date.now()<retryAt) || dates.every(d=>complete(pastEventEntry_(d),d)))return;
    requestedFor=today;active=true;retryAt=Date.now()+300000;
    const controller=new AbortController(),stop=setTimeout(()=>controller.abort(),8500);
    try{
      const response=await fetch('/api/event-week',{credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',signal:controller.signal});
      if(!response.ok||!/^application\/json\b/i.test(response.headers.get('content-type')||''))return;
      const json=await response.json();
      if(json?.day!==today||evNight()!==today||!Array.isArray(json.history))return;
      const changed=new Set();
      for(const d of recovered.keys())if(!dates.includes(d))recovered.delete(d);
      for(const item of json.history.slice(0,7)){
        if(!dates.includes(item?.d)||(item.advance!==undefined && item.advance!==true)||
            !complete({day:item,source:item.at},item.advance?prevYmd(item.d):item.d)||
            !usableEventFeed({days:[item]})||item.list.length>120||!newer(pastEventEntry_(item.d),item))continue;
        const list=item.list.map(({v,t,k,s,e,g,sk,ek,r})=>({v,t,k,s,e,g,sk,ek,r}));
        if(!list.every(x=>['event','hanyu','barasi','hotel'].includes(x.k)&&
          ['v','t','s','e','sk','ek','r'].every(k=>typeof x[k]==='string' && x[k].length<=180)&&
          x.v.trim()&&typeof x.g==='boolean'))continue;
        if(item.advance&&!list.some(x=>x.s||x.e))continue;
        recovered.set(item.d,{d:item.d,at:item.at,list,advance:item.advance===true});
        changed.add(item.d);
      }
      retryAt=Date.now()+900000;
      display(changed);
    }catch{ /* existing local and published schedules are still available */ }
    finally{
      clearTimeout(stop);active=false;
      if(today!==evNight()&&visible())Promise.resolve().then(load).catch(()=>{});
    }
  }
  paneEv=function(){
    const html=pane.apply(this,arguments);
    Promise.resolve().then(load).catch(()=>{});
    return html;
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{});});
})();
