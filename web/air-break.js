// In-memory hit counter. Only the absolute return time survives a remount.
(function(w){
  'use strict';
  const limit=20, duration=60000, deadlines=new Map();
  function counter(key,clock=Date.now){
    let count=0,side=1;
    let until=deadlines.get(key)||0;
    try{until=Math.max(until,Number(w.sessionStorage.getItem(key))||0)}catch{}
    if(until-clock()>duration)until=0;
    function left(){
      const ms=until-clock();
      if(ms>0&&ms<=duration)return Math.ceil(ms/1000);
      if(until){
        until=0;deadlines.delete(key);
        try{w.sessionStorage.removeItem(key)}catch{}
      }
      return 0
    }
    function hit(position=.5){
      if(left())return null;
      side=position<.45?-1:position>.55?1:-side;
      if(++count===limit){
        until=clock()+duration;deadlines.set(key,until);count=0;
        try{w.sessionStorage.setItem(key,String(until))}catch{}
      }
      return {side,count:count||limit,seconds:left()}
    }
    return {left,hit,remaining:()=>Math.max(0,until-clock())};
  }

  // Original sparring glove. Animate the staged canvas, never seek/restart a clip on a tap.
  function attach(root,key,allowed,change,refresh){
    const state=counter(key+'/radio-break');
    const node=s=>root.querySelector(s);
    const pad=node('.air-hit'),stage=node('.air-stage'),meter=node('.air-hits');
    const badge=node('.air-bench'),clock=node('.air-back');
    pad.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#ffd47f" d="m29 32 8-26 9 23 22-17-9 26 31 2-27 11 14 24-25-13-12 24-6-26-29 8 19-23L6 25Z"/><g fill="#ef6250" stroke="#431e2a" stroke-width="3" stroke-linejoin="round"><path d="M4 73 21 88l24-20-22-19z" fill="#193652"/><path d="M15 54q-6-15 9-29T58 15q17 9 7 26l-6 8Q69 63 48 68L35 74Z"/><path d="M57 44Q44 29 38 44q-2 10 14 12" fill="#cd3c43"/><path d="M15 54 38 74l-10 8L8 63Z" fill="#fff2d4"/><path d="M25 35q6-13 21-13" stroke="#ffc0a1" fill="none" stroke-width="5" stroke-linecap="round"/></g></svg>';
    const glove=pad.firstChild;
    let seconds=-1,clearMeter,flash,roll,returnTimer;
    const sync=()=>{
      const next=state.left();
      if(next===seconds)return;
      const toggle=!!seconds!==!!next||seconds<0;
      seconds=next;
      root.toggleAttribute('data-break',!!seconds);
      badge.hidden=!seconds;clock.textContent=seconds?'あと '+seconds+' 秒':'';
      if(toggle){
        clearTimeout(returnTimer);
        if(seconds&&refresh)returnTimer=setTimeout(refresh,state.remaining());
        change(seconds);
      }
    };
    pad.onclick=e=>{
      if(!allowed()||state.left()||!root.hasAttribute('data-playing'))return;
      const r=pad.getBoundingClientRect();
      const response=state.hit(e.detail&&r.width?(e.clientX-r.left)/r.width:.5);
      if(!response)return;
      const {side,count}=response;
      meter.textContent=(side<0?'左':'右')+' '+count+' / '+limit;meter.hidden=false;
      clearTimeout(clearMeter);clearMeter=setTimeout(()=>{meter.hidden=true},1600);
      flash?.cancel();roll?.cancel();
      if(!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&glove.animate){
        const from='translate('+side*90+'%,60%) scale('+(-side)+',1)';
        const strike='translate('+side*14+'%,4%) scale('+(-side)+',1)';
        flash=glove.animate([{transform:from,opacity:0},{transform:strike,opacity:1,offset:.27},
          {transform:strike,opacity:1,offset:.46},{transform:from,opacity:0}],{duration:300});
        roll=stage.animate([{transform:'none'},{transform:'translateX('+(-side*9)+'%) rotate('+(-side*7)+'deg)',offset:.29},
          {transform:'translateX('+(side*2)+'%) rotate('+side+'deg)',offset:.68},{transform:'none'}],{duration:380,easing:'ease-out'});
      }
      if(response.seconds){meter.hidden=true;sync()}
    };
    return {sync,left:state.left,destroy(){clearTimeout(clearMeter);clearTimeout(returnTimer);flash?.cancel();roll?.cancel();pad.onclick=null}};
  }
  w.TNAirBreak=Object.freeze({counter,attach});
})(window);
