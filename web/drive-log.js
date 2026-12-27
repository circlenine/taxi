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
  let cut=true,latest=null,anchor=null,stillAt=0,blocked=false,problem=false;
  const listeners=new Set();
  const tell=(change)=>{for(const f of listeners)try{f(change)}catch(_){}};
  function reset(){cut=true;anchor=null;stillAt=0;latest=null}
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
    tell();
  }
  function open(){
    return {get moving(){return blocked},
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
