// Read-side recovery for map components, the weather strip, event days and
// daily reports. No automatic photo submissions, imports or database writes.
(() => {
  'use strict';
  if (typeof leafletReady==='function' && typeof mapAssetLoads!=='undefined') {
    const load=leafletReady;
    leafletReady=async function(){
      // A successful script load does not guarantee that Leaflet initialized.
      const result=await load();
      const ready=()=>typeof window.L?.map==='function' && typeof window.L?.tileLayer==='function';
      if(!ready() && window.L && !mapAssetLoads.has('leaflet/leaflet.js'))await mapAsset('leaflet/leaflet.js');
      if(!ready()){
        mapAssetLoads.delete('leaflet/leaflet.js');
        throw Error('地図の部品が準備できませんでした。');
      }
      return result;
    };
  }

  // Keep the existing forecast URL, timeout, request order and station fallback.
  // Pick consecutive rain windows independently of the full 12-hour detail.
  if(typeof bnLoadWx==='function'){
    bnLoadWx=async function(la,lo){
      try{
        const data=await fetchPublicData(bnWxUrl(la,lo));
        const cur=data?.current, observedAt=weatherTime(cur?.time);
        if(!recentWeather(observedAt))return null;
        const num=weatherNumber, temp=num(cur.temperature_2m), mmNow=num(cur.precipitation);
        const now=Date.now(), start=Math.floor(now/3600000)*3600000;
        const h=data.hourly||{}, index=new Map();
        const times=Array.isArray(h.time)?h.time:[];
        times.forEach((value,i)=>{const t=weatherTime(value);if(Number.isFinite(t))index.set(t,i);});
        const yesterday=index.get(start-24*3600000);
        const yTemp=yesterday==null?null:num(h.temperature_2m?.[yesterday]);
        const hour=new Date(start+9*3600000).getUTCHours();
        const hourly=Array.from({length:12},(_,n)=>{
          const i=index.get(start+(n+1)*3600000);
          if(i==null)return null;
          const p=num(h.precipitation_probability?.[i]);
          if(p==null||p<0||p>100)return null;
          const mm=num(h.precipitation?.[i]);
          return {h:String(hour+n+1).padStart(2,'0'),p,mm:mm!=null&&mm>=0?mm:null};
        });
        function windowAt(threshold){
          const first=hourly.findIndex(x=>x && x.p>=threshold);
          if(first<0)return ['', '', null];
          let end=first, max=hourly[first].p;
          while(hourly[end+1] && hourly[end+1].p>=threshold){
            max=Math.max(max,hourly[++end].p);
          }
          return [hourly[first].h,hourly[end].h,max];
        }
        const [rainFrom,rainTo,rainMax]=windowAt(50);
        const [weakFrom,weakTo,weakMax]=windowAt(30);
        const near=hourly.slice(0,3), peak=near.every(Boolean)?near.sort((a,b)=>b.p-a.p)[0]:null;
        const daily=data.daily||{};
        const today=new Date(now+9*3600000).toISOString().slice(0,10);
        const day=Array.isArray(daily.time)?daily.time.indexOf(today):1;
        return {
          temp,observedAt,code:num(cur.weather_code),hum:num(cur.relative_humidity_2m),
          mmNow,rainNow:mmNow!=null&&mmNow>0,rainFrom,rainTo,rainMax,weakFrom,weakTo,weakMax,
          rainHours:hourly.filter(Boolean),rain3:peak?.p??null,rainWhen:peak?peak.h+'時':'',
          yTemp,dTemp:temp!=null&&yTemp!=null?temp-yTemp:null,
          max:num(daily.temperature_2m_max?.[day]),min:num(daily.temperature_2m_min?.[day])
        };
      }catch(_){return null;}
    };
    const line=bnRainLine_;
    bnRainLine_=function(wx){
      const summary=line(wx);
      if(summary)return summary;
      return wx?.rainHours?.length?'降水確率の一部が未取得です':'';
    };
  }
  if(typeof WX_SPANS!=='undefined'){
    const twoDays=WX_SPANS.find(x=>x.k==='d2');
    if(twoDays)twoDays.n='今日・明日';
  }

  const validDate=value=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const t=Date.parse(value+'T00:00:00Z');
    return Number.isFinite(t) && new Date(t).toISOString().slice(0,10)===value;
  };
  if(typeof usableEventFeed==='function'){
    // An empty publication cannot replace the last known feed. A dated list
    // containing zero events, on the other hand, is a valid schedule.
    const usable=usableEventFeed;
    usableEventFeed=function(feed){
      if(!usable(feed)||!feed.days.length)return false;
      const seen=new Set();
      for(const day of feed.days){
        if(!validDate(day.d)||seen.has(day.d))return false;
        seen.add(day.d);
        if(!day.list.every(x=>typeof x.v==='string' &&
          ['s','e','t','k','r'].every(k=>x[k]==null||typeof x[k]==='string')))return false;
      }
      return true;
    };
  }

  if(typeof nippoParsedRows==='function'){
    const parsed=nippoParsedRows;
    // Never coerce an empty OCR result to a zero-yen ride. Preserve row
    // positions so repeated imports continue using the same deterministic IDs.
    const amount=v=>typeof v==='number'?v:
      typeof v==='string' && /^\d+(?:\.\d+)?$/.test(v.trim())?Number(v):NaN;
    nippoParsedRows=function(scan){
      return parsed(scan).map(row=>{
        const fare=amount(row.fare),dep=amount(row.dep);
        const stamp=String(row.time||'').normalize('NFKC').trim();
        const match=stamp.match(/^(\d{1,2})\s*[:時]\s*(\d{2})/);
        const validTime=Number.isFinite(dep) && dep>=0 && dep<36 &&
          (!match||(+match[1]<36&&+match[2]<60));
        return {...row,dep:validTime?dep:null,
          fare:Number.isSafeInteger(fare)&&fare>=0&&fare<=1000000?fare:null};
      });
    };
  }
  if(typeof nippoWireLoad==='function'){
    const wire=nippoWireLoad;
    let timer=0,delay=45000,owner='';
    function stop(){
      clearTimeout(timer);timer=0;
    }
    function canRetry(){
      return tab==='nippo' && !document.hidden && navigator.onLine!==false &&
        !nippoBusy && nippoOwner && nippoOwner===ME?.user?.id &&
        nippoState==='error' && nippoProblem===nippoLoadMessage(null);
    }
    function retry(){
      stop();
      if(canRetry())nippoRefresh();
    }
    nippoWireLoad=function(){
      wire();
      if(nippoOwner!==owner||tab!=='nippo'||nippoState==='ready'){
        owner=nippoOwner;delay=45000;stop();
      }
      if(!canRetry()){stop();return;}
      if(!timer){
        timer=setTimeout(retry,delay);
        delay=Math.min(delay*2,300000);
      }
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else retry();});
    window.addEventListener('online',retry);
  }
})();
