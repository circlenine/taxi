// Only public, timed departures. No position, driver, trip or order data is collected.
((w) => {
  'use strict';
  const M=60000, H=60*M, D=24*H;
  const iso=t=>new Date(t+9*H).toISOString();
  const day=t=>iso(t).slice(0,10);
  const clock=t=>iso(t).slice(11,16);
  const dateTime=t=>iso(t).slice(5,16).replace('-','/').replace('T',' ');
  const validDay=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&day(Date.parse(d))===d;
  const validTitle=s=>typeof s==='string'&&s.trim()&&s.length<=180&&!/[<>\u0000-\u001f]/.test(s);
  function safe(url){
    try{
      const u=new URL(url);
      return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/(?:^|\.)onetoone-jp\.com$/.test(u.hostname);
    }catch{return false}
  }
  function check(data){
    if(!Number.isFinite(Date.parse(data?.checked))||!Array.isArray(data.items)||data.items.length>500)return false;
    return data.items.every(x=>x&&validDay(x.day)&&(!x.through||validDay(x.through)&&x.day<=x.through)
      &&[x.area,x.venue].every(validTitle)&&safe(x.url)&&x.times&&Object.keys(x.times).length>0
      &&Object.entries(x.times).every(([t,label])=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&validTitle(label)));
  }
  const areas=[
    [/ユニバーサル|USJ/i,'桜島・ユニバーサルシティ'],[/海遊館|天保山/,'天保山'],
    [/リーガロイヤルホテル大阪|グランキューブ|フェスティバルホール/,'中之島'],
    [/ニューオータニ大阪|大阪城ホール/,'大阪城公園・城見'],[/天満天神繁昌亭/,'南森町'],
    [/京セラドーム/,'ドーム前'],[/なんばグランド花月/,'難波千日前'],
    [/インテックス|INTEX/i,'南港・咲洲'],[/シェラトン都ホテル大阪/,'上本町']
  ];
  // The events feed assigns 00:00–06:59 to the previous evening.
  function endTime(d,t){
    if(!validDay(d)||!/^([012]?\d|30):[0-5]\d$/.test(t))return NaN;
    const [h,m]=t.split(':').map(Number);
    return Date.parse(d+'T00:00:00+09:00')+(h<7?h+24:h)*H+m*M;
  }
  const name=v=>/ユニバーサル・スタジオ・ジャパン|^USJ$/i.test(v)?'USJ':v.normalize('NFKC').replace(/\s+/g,'');
  const key=(venue,ms)=>name(venue)+'@'+ms;
  function select(now,events,extra){
    const slots=new Map(),closures=new Map(),disputed=new Set();
    function add(x){
      if(!(x.checked<=now))return;
      // Only a single closing hour per attraction per day. A newer update can
      // displace a published hour even when it moves beyond the visible window.
      if(/^(USJ|海遊館)$/.test(name(x.venue))&&/^(閉館|閉園)$/.test(x.what)){
        const k=key(x.venue,day(x.at)),prev=closures.get(k);
        if(prev){
          if(prev.checked>x.checked)return;
          slots.delete(key(prev.venue,prev.at));
          if(prev.checked===x.checked&&prev.at!==x.at){disputed.add(k);return}
          if(prev.checked<x.checked)disputed.delete(k);
        }
        if(disputed.has(k))return;
        closures.set(k,x);
      }
      if(x.at<now-20*M||x.at>now+3*H)return;
      slots.set(key(x.venue,x.at),x);
    }
    if(extra&&check(extra))for(const item of extra.items){
      for(const d of [day(now-D),day(now),day(now+D)]){
        if(d<item.day||d>(item.through||item.day))continue;
        for(const [t,what] of Object.entries(item.times)){
          add({area:item.area,venue:item.venue,what,url:item.url,at:Date.parse(d+'T'+t+':00+09:00'),checked:Date.parse(extra.checked)});
        }
      }
    }
    for(const x of events){
      if(!x||!['event','hotel'].includes(x.k)||x.g||(!x.official&&x.g!==false)||x.crew||x.conflict||x.candidate||x.old||!validTitle(x.v)||
        /中止|延期|推定|搬入|設営|撤去|搬出|バラシ|ばらし|予想/.test([x.t,x.ek,x.v].join(' ')))continue;
      const at=endTime(x.d,x.e),start=endTime(x.d,x.s);
      const url=x.endUrl||x.u, checked=x.endSource??x.source;
      if(!Number.isFinite(at)||at<=start||!Number.isFinite(checked)||now-checked>=(x.official&&!x.endSource?2:48)*H||!safe(url))continue;
      const existing=slots.get(key(x.v,at));
      if(existing&&existing.checked>=checked)continue;
      const area=areas.find(([re])=>re.test(x.v))?.[1]||x.v;
      const what=/^(閉館|閉園|終演|閉場)$/.test(x.ek)?x.ek:'終了';
      add({area,venue:x.v,what,at,checked,url,name:validTitle(x.t)?x.t:''});
    }
    return [...slots.values()].sort((a,b)=>Math.abs(a.at-now)-Math.abs(b.at-now)||b.at-a.at);
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={select,check,endTime};return}
  const el=(tag,cls,value)=>{
    const n=document.createElement(tag);
    n.className='dm-'+cls;
    if(value)n.textContent=value;
    return n;
  };
  let feed=null,failed=false,loading=false,due=0,expanded=false,stamp='',root;
  function render(){
    if(document.hidden||!root?.isConnected||!root.getClientRects().length)return;
    const now=Date.now(),program=w.TNProgramme,events=[];
    const calendar=typeof evData!=='undefined'&&evData&&!evData.snapshot&&
      !(typeof evReadFailed!=='undefined'&&evReadFailed)?evData:null;
    for(const d of [day(now-D),day(now),day(now+D)]){
      const source=calendar?.days?.find(x=>x?.d===d&&!x.last);
      const rows=program?.merge?.(d,source,calendar?.at)?.list;
      if(Array.isArray(rows))events.push(...rows);
    }
    const slots=select(now,events,feed);
    const tag=JSON.stringify([Math.floor(now/M),slots,failed,loading,expanded]);
    if(tag===stamp)return;
    stamp=tag;
    const section=el('section','box');
    section.setAttribute('aria-label','帰りの需要予測');
    const header=el('div','head');
    header.append(el('strong','title','帰りの需要予測'),el('span','clock',clock(now)+' 時点'));
    section.append(header);
    if(!slots.length){
      section.append(el('div','blank',loading?'終了予定を確認中…':'直近20分〜3時間先に、終了時刻を確認できた予定はありません。'));
    }else{
      const list=el('div','list');
      for(const x of slots.slice(0,expanded?slots.length:2)){
        const diff=x.at-now;
        const mins=Math.ceil(Math.abs(diff)/M);
        const rel=mins+'分'+(diff<0?'前':'後');
        const line=el('a','row');
        line.href=x.url;line.target='_blank';line.rel='noopener noreferrer';
        const badge=el('div','time');
        if(Math.abs(diff)<=20*M)badge.classList.add('dm-close');
        const when=day(x.at)===day(now)?'':x.at>now?'翌':'前日';
        badge.append(el('b','hour',when+clock(x.at)),el('span','until',Math.abs(diff)<M?'予定時刻':rel));
        const details=el('div','content');
        details.append(el('strong','area',x.area),el('span','reason',(x.venue===x.area?'':x.venue+' ')+x.what+'予定'));
        if(expanded&&x.name)details.append(el('span','event',x.name));
        details.append(el('span','src',dateTime(x.checked)+' 確認　出典 ↗'));
        line.append(badge,details);list.append(line);
      }
      section.append(list);
      if(slots.length>2){
        const more=el('button','more',expanded?'閉じる －':'ほか'+(slots.length-2)+'件を見る ＋');
        more.type='button';
        more.setAttribute('aria-expanded',String(expanded));
        more.onclick=()=>{expanded=!expanded;render()};
        section.append(more);
      }
    }
    section.append(el('p','note','終了予定から予測。配車数・空車数は未確認。'));
    if(failed)section.append(el('p','warn','追加の予定を更新できません。確認日時にご注意ください。'));
    if(slots.length<=2)expanded=false;
    const focus=root.querySelector('.dm-more:focus');
    root.replaceChildren(section);
    if(focus)root.querySelector('.dm-more')?.focus({preventScroll:true});
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
  async function update(){
    const current=document.getElementById('tnDemand');
    if(root!==current){
      observer?.disconnect();
      root=current;
      if(root)observer?.observe(root);
    }
    if(!root||document.hidden||!root.getClientRects().length)return;
    if(!root.firstElementChild)stamp='';
    const now=Date.now();
    if(!loading&&now>=due){
      loading=true;
      due=now+10*M;
      w.TNProgramme?.refresh?.(now)?.then(render);
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
      try{
        render();
        const response=await fetch('data/demand-sources.json',{cache:'no-store',mode:'same-origin',credentials:'omit',
          redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
        const data=response.ok&&await response.json();
        if(!check(data)||Date.parse(data.checked)>Date.now())throw Error();
        feed=data;failed=false;
      }catch{
        failed=true;due=Date.now()+2*M;
      }finally{clearTimeout(timer);loading=false}
    }
    render();
  }
  function resume(){due=0;update()}
  document.addEventListener('visibilitychange',resume);
  w.addEventListener('online',resume);
  w.addEventListener('pageshow',update);
  setInterval(update,15000);
  function mount(){
    const outlook=document.querySelector('#panesTop #shiftOutlook');
    let latest=document.getElementById('tnDemand');
    if(outlook&&!latest){
      latest=document.createElement('div');latest.id='tnDemand';outlook.before(latest);
    }
    if(latest!==root||latest&&!latest.firstElementChild)update();
  }
  for(const id of ['panesTop','panes']){
    const pane=document.getElementById(id);
    if(pane)new MutationObserver(mount).observe(pane,{childList:true,subtree:true});
  }
  mount();
})(typeof window==='undefined'?{}:window);
