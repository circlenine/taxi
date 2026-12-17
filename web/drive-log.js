// Consume only fixes already delivered to the weather/location card. This module
// does not request permission, open a location watch or write to the ride ledger.
(() => {
  'use strict';
  const DAY=86400000, limit=2400, prefix='tn.free.path.v1';
  const radians=Math.PI/180;
  const meters=(a,b)=>111195*Math.hypot(a.la-b.la,(a.lo-b.lo)*Math.cos((a.la+b.la)*radians/2));
  const valid=p=>p && Number.isFinite(p.la)&&Math.abs(p.la)<=85 &&
    Number.isFinite(p.lo)&&Math.abs(p.lo)<=180 && Number.isFinite(p.t) &&
    Number.isFinite(p.acc)&&p.acc>0&&p.acc<=55;
  const foreground=()=>!document.hidden&&!document.documentElement.classList.contains('tn-guiding')&&(typeof tab==='undefined'||tab==='in');
  function account(){
    try {return ME?.user?.id ? accountKey_(prefix):''} catch(_){return ''}
  }
  function groups(points){
    const list=[];
    let prev,part;
    for(const p of points){
      const d=prev?meters(prev,p):0;
      if(!prev||p.cut){
        if(prev&&d>=18) list.push({gap:true,points:[prev,p],meters:d});
        part={gap:false,points:[p],meters:0};
        list.push(part);
      }else{
        part.meters+=d;part.points.push(p);
      }
      prev=p;
    }
    return list.filter(v=>v.points.length>1&&v.meters>=8).reverse();
  }
  // Round the stored coordinates to roughly a ten-metre grid. Raw fixes are
  // short-lived and used only to suspend animation and reject jitter.
  function round(p,cut){
    return {la:Math.round(p.la*10000)/10000,lo:Math.round(p.lo*10000)/10000,t:p.t,acc:Math.ceil(p.acc),cut};
  }
  function read(key,now){
    const value=localStorage.getItem(key);
    if(!value)return [];
    const arr=JSON.parse(value);
    if(!Array.isArray(arr))throw Error('invalid history');
    let last=0;
    const live=arr.slice(-limit).filter(p=>{
      if(!valid(p)||p.t<=now-DAY||p.t>now+3000||p.t<=last)return false;
      last=p.t;return true;
    });
    if(live.length!==arr.length)write(key,live);
    return live;
  }
  function write(key,arr){
    if(arr.length)localStorage.setItem(key,JSON.stringify(arr.slice(-limit)));
    else localStorage.removeItem(key);
  }
  // Before a tab is hidden, record a break. A straight connector across a
  // break is always a separate, unmeasured preview. No synthetic ride rows.
  let cut=true,latest=null,anchor=null,stillAt=0,blocked=false,problem=false;
  const listeners=new Set();
  const tell=(change)=>{for(const f of listeners)try{f(change)}catch(_){}};
  function reset(){cut=true;anchor=null;stillAt=0;latest=null}
  function prefs(key){
    if(!key)return false;
    try{return localStorage.getItem(key+'.on')==='1'}catch(_){return false}
  }
  function sample(p,key){
    if(!key||!prefs(key))return;
    try{
      const arr=read(key,Date.now()),prev=arr[arr.length-1];
      if(prev&&p.t<=prev.t)return;
      const dt=prev?(p.t-prev.t)/1000:0;
      const d=prev?meters(prev,p):0;
      const separate=cut||!prev||dt>75||d>Math.max(65,dt*49)||d>850;
      if(prev&&!separate&&(dt<2||d<Math.max(14,.72*(prev.acc+p.acc)))){
        // Keep a stationary anchor fresh without generating a fictitious trip.
        if(dt>=25 && d<14){prev.t=p.t;write(key,arr)}
        return;
      }
      if(prev&&separate&&d<Math.max(16,.7*(prev.acc+p.acc))){
        // Start a fresh segment even if the browser reopened at the same stop.
        arr.push({...prev,t:p.t,cut:true});
      }else arr.push(round(p,separate));
      write(key,arr);cut=false;problem=false;
    }catch(_){problem=true;cut=true}
  }
  function accept(position){
    const c=position?.coords;
    if(!foreground()||!c){reset();return}
    const t=Number(position.timestamp),now=Date.now(),key=account();
    const p={la:c.latitude,lo:c.longitude,acc:c.accuracy,t};
    if(!key||!Number.isFinite(t)||t<now-60000||t>now+3000)return;
    if(latest?.key!==key){reset();problem=false}
    if(latest && t<=latest.t)return;
    const speed=c.speed;
    let moving=Number.isFinite(speed)&&speed>=1.2;
    if(!valid(p)){
      cut=true;stillAt=0;
      if(moving){blocked=true;stillAt=0;tell()}
      return;
    }
    const dt=anchor?(t-anchor.t)/1000:0;
    const dist=anchor?meters(anchor,p):0;
    if(anchor&&dt>0&&dt<=60&&dist>Math.max(12,.76*(anchor.acc+p.acc))&&dist/dt>1.15)moving=true;
    if(moving){blocked=true;stillAt=0}
    else if(blocked){
      if(!stillAt||dt>60||dist>Math.max(10,p.acc))stillAt=t;
      if(t-stillAt>=8000 && (speed==null||speed<.7))blocked=false;
    }
    if(!anchor||moving||dt>=18)anchor=p;
    latest={...p,key};
    sample(p,key);tell();
  }
  function open(){
    const key=account();
    const owns=()=>!!key&&key===account();
    try{if(owns())read(key,Date.now())}catch(_){problem=true}
    return {
      get moving(){return blocked},
      get enabled(){return owns()&&prefs(key)},
      get problem(){return problem},
      get trips(){
        if(!owns())return [];
        try{return groups(read(key,Date.now()))}catch(_){problem=true;return []}
      },
      toggle(on){
        if(!owns())return false;
        try{
          if(on)localStorage.setItem(key+'.on','1');else localStorage.removeItem(key+'.on');
          cut=true;problem=false;
          tell();return true;
        }catch(_){problem=true;return false}
      },
      erase(){
        if(!owns())return false;
        try{localStorage.removeItem(key);reset();problem=false;tell();return true}catch(_){return false}
      },
      subscribe(f){listeners.add(f);return ()=>listeners.delete(f)},
      disconnect(){cut=true}
    };
  }
  if(typeof bnAcceptPos_==='function'){
    const original=bnAcceptPos_;
    bnAcceptPos_=function(p){
      try{accept(p)}catch(_){cut=true}
      return original.apply(this,arguments);
    };
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  window.addEventListener('pagehide',reset);
  window.addEventListener('storage',e=>{
    const key=account();
    if(!key)return;
    if(e.key===null||e.key===key+'.on'||(e.key===key&&!e.newValue)){reset();tell('external')}
  });
  window.TNDriveLog={open};
})();
