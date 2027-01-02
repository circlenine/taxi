// Separate public schedules from ride evidence. No ride values leave the browser.
((w)=>{
  'use strict';
  const H=3600000,DAY=24*H;
  const date=ms=>new Date(ms+9*H).toISOString().slice(0,10);
  const hm=ms=>new Date(ms+9*H).toISOString().slice(11,16);
  const stamp=ms=>date(ms).slice(5).replace('-','/')+' '+hm(ms);
  const wall=d=>Date.parse(d+'T00:00:00+09:00');
  const clock=t=>/^(?:[012]?\d|30):[0-5]\d$/.test(t)?t.padStart(5,'0'):'';
  const at=(d,t)=>clock(t)?wall(d)+((+t.split(':')[0]<7?24:0)+Number(t.split(':')[0]))*H+Number(t.slice(-2))*60000:NaN;
  const fresh=(ms,now=Date.now(),age=2*H)=>ms>0&&ms<=now&&now-ms<age;
  const clean=s=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,160):'';
  const key=s=>clean(s).normalize('NFKC').toLowerCase().replace(/[\s・.／/「」()！!、:〜~‐-]/g,'');
  function venueKey(v){
    const s=key(v);
    if(/^(?:心斎橋|アメリカ村)?bigcat(?:アメリカ村|心斎橋)?$/.test(s))return 'bigcat';
    if(/^(グランキューブ大阪|大阪府立国際会議場|大阪国際会議場)$/.test(s))return 'グランキューブ大阪';
    if(/^(インテックス(?:大阪)?|intex(?:osaka)?)$/.test(s))return 'インテックス大阪';
    if(/^(大阪城ホール|城ホール|大阪城hall)$/.test(s))return '大阪城ホール';
    if(/^(?:大阪ドーム|京セラドーム(?:大阪)?)$/.test(s))return '京セラドーム大阪';
    return s;
  }
  function href(u){
    try{
      const v=new URL(u);
      return v.protocol==='https:'&&!v.username&&!v.password&&!v.port?v.href:'';
    }catch{return ''}
  }
  function link(u,label){
    return href(u)?'<a href="'+esc(href(u))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':esc(label);
  }
  const labels={event:'イベント',hotel:'ホテル',barasi:'バラシ',hanyu:'搬入'};
  const stateText={ok:'取得',empty:'掲載を確認できず',unconfirmed:'一部未確認',error:'取得失敗'};
  let snapshot=null,busy=false,failed=false,retry=0,kind='all',selected='',past=false;
  const usable=()=>fresh(snapshot?.asOf);
  const jstNight=()=>typeof evNight==='function'?evNight():date(Date.now()-7*H);
  function official(r) {
    if(!r||!href(r.url)||!clean(r.venue)||!clean(r.name)||!/^20\d\d-\d\d-\d\d$/.test(r.date)||
       !Number.isFinite(wall(r.date))||date(wall(r.date))!==r.date)return null;
    const k=r.kind==='barashi'?'barasi':r.kind;
    if(!Object.hasOwn(labels,k))return null;
    const s=clock(r.start),e=clock(r.end);
    const d=date(wall(r.date)-((s||e)&&parseInt(s||e,10)<7?DAY:0));
    return {v:clean(r.venue),t:clean(r.name),k,u:href(r.url),s,e,g:false,d,official:true,
      sk:r.what==='開演'?'開演':'開始',ek:'終了',source:snapshot.asOf,
      candidate:k==='barasi'&&r.what!=='搬出',crew:k==='barasi'||k==='hanyu'};
  }
  function legacy(x,d,checked){
    if(!x||!clean(x.v))return null;
    const k=Object.hasOwn(labels,x.k)?x.k:'event';
    const crew=k==='barasi'||k==='hanyu';
    const source=Date.parse(String(checked||'').replace(' ','T')+'+09:00');
    // The old calendar can copy a performance's end into the load-out row.
    return {...x,v:clean(x.v),t:clean(x.t),d,k,u:href(x.u),crew,
      s:crew?'':clock(x.s),e:crew?'':clock(x.e),source,
      candidate:k==='barasi',old:!fresh(source,Date.now(),48*H)};
  }
  function merge(d,day,feedAt){
    const old=(day?.list||[]).map(x=>legacy(x,d,!day.last&&feedAt&&(day.at||feedAt))).filter(Boolean);
    const entries=usable()?(snapshot.days.get(d)||[]).map(x=>({...x})):[];
    if(!entries.length&&!day)return null;
    const result=[],bySlot=new Map();
    for(const x of [...entries,...old]){
      if(/開催中止|公演中止|開催延期|公演延期/.test(x.t))continue;
      const v=venueKey(x.v);
      const name=key(x.t.replace(/(?:[（(](?:公演日|搬入|搬出)|［|📅).*$/,''));
      const slot=JSON.stringify([x.k,v,name,x.s||x.e||'']);
      let other=bySlot.get(slot);
      if(!other&&!x.official){
        const matches=result.filter(y=>y.official&&y.k===x.k&&venueKey(y.v)===v&&
          (x.crew?name===key(y.t):x.s&&y.s===x.s&&
            (!name||!y.t||name===key(y.t)||(Math.min(name.length,key(y.t).length)>=4&&
              (name.includes(key(y.t))||key(y.t).includes(name))))));
        if(matches.length===1)other=matches[0];
      }
      if(other){
        if(x.old)continue;
        if(!x.g&&!other.g&&x.e&&other.e&&other.e!==x.e){
          other.e='';other.conflict=true;other.endUrl=x.u;
        }else if(!other.conflict&&x.e&&(!other.e||(other.g&&!x.g))){
          other.e=x.e;other.g=!!x.g;other.endUrl=x.u;other.endSource=x.source;
          if(x.ek)other.ek=x.ek;
        }
        if(!other.u&&x.u)other.u=x.u;
        if(!other.r&&x.r)other.r=x.r;
        continue;
      }
      result.push(x);bySlot.set(slot,x);
    }
    return {...day,d,list:result};
  }
  function activeDates(){
    const begin=wall(jstNight()), last=wall(date(Date.now()))+13*DAY;
    return Array.from({length:Math.max(1,Math.round((last-begin)/DAY)+1)},(_,i)=>date(begin+i*DAY));
  }
  const lookup=d=>typeof evForDate==='function'?evForDate(d):merge(d,null,'');
  function times(x){
    const s=at(x.d,x.s);
    let e=at(x.d,x.e);
    if(e<s&&e+DAY-s<=16*H)e+=DAY;
    return [s,e];
  }
  const edge=x=>times(x)[1]||times(x)[0]||Infinity;
  function phase(x,now){
    const [s,e]=times(x);
    if(x.old||x.candidate||x.conflict)return 3;
    if(!x.g&&e<=now)return 4;
    if(!x.g&&e>now)return 0;
    if(x.g&&e>now)return 1;
    if(s>now)return 2;
    return 3;
  }
  function compare(now){
    return (x,y)=>phase(x,now)-phase(y,now) ||
      edge(x)-edge(y) ||
      x.v.localeCompare(y.v,'ja');
  }
  function desc(x,now){
    if(x.old)return '更新未確認';
    if(x.conflict)return '終了情報に相違';
    if(x.candidate)return '候補・搬出未確認';
    if(phase(x,now)===4)return '終了予定を経過';
    if(x.crew)return x.k==='hanyu'?'設営日':'搬出日掲載';
    if(!x.e)return times(x)[0]<=now?'開始予定を経過・終了未確認':'終了未確認';
    if(x.g)return '終了は推定';
    const mins=Math.ceil((times(x)[1]-now)/60000);
    return mins>0&&mins<=90?'終了予定まで'+mins+'分':'終了予定あり';
  }
  function row(x,now,full){
    const time=(t,title,ms=at(x.d,t))=>!t?'':(date(ms)!==x.d?'翌':'')+hm(ms)+' '+title;
    const start=time(x.s,x.crew?'作業開始':clean(x.sk)||'開始');
    const finish=time(x.e,x.crew?'作業終了':clean(x.ek)||'終了',times(x)[1])+(x.e&&x.g?'（推定）':'');
    const council=x.u==='https://www.cosmosquare-djc.jp/eventinfo/';
    const label=council?'コスモスクエア開発協議会':x.crew&&/onetoone-jp\.com/.test(x.u)?'ワントゥワン':x.official?'公式予定':'配信元';
    const more=council?'会場サイトを取得できず、協議会の月間予定表を参照。開催時間は搬出作業の時刻とは別です。':x.candidate?'公演日からの候補です。作業日・解散時刻は確認できていません。':
      x.crew?'作業の予定です。来場者の退場時刻とは別です。':
      x.conflict?'発表内容に差があるため、終了時刻を保留しています。':
      x.g?'終了は推定です。変更は主催者にご確認ください。':
      x.k==='hotel'?'ホテルの公開催事です。利用人数やタクシー待ち台数は不明です。':'';
    return '<article class="pgRow pg-'+x.k+'"><div class="pgTop"><span>'+labels[x.k]+'</span><b>'+esc(desc(x,now))+'</b></div>'+
      '<h3>'+ledgerMap_(x.v)+'</h3><p>'+esc(x.t||'催事名未掲載')+'</p>'+
      '<div class="pgClock">'+(start?'<span>'+esc(start)+'</span>':'')+(finish?'<b>'+esc(finish)+'</b>':!start?'<span>時刻未確認</span>':'')+'</div>'+
      (full?'<p>'+esc(fmtD(x.d))+'　'+(council?'協議会の予定表':x.official?'公式サイトを確認':'既存の予定表から取得')+(x.endSource?' ・ 終了情報 '+stamp(x.endSource):'')+'</p>':'')+
      (full&&x.r?'<p>'+esc(clean(x.r))+'</p>':'')+
      (more?'<small>'+esc(more)+'</small>':'')+
      '<footer><span>'+(x.source?stamp(x.source)+(x.official?' 確認':' 配信'):'更新未確認')+'</span>'+
      link(x.u,x.u?label:'リンク未取得')+(x.endUrl&&x.endUrl!==x.u?link(x.endUrl,'終了時刻'):'')+'</footer></article>';
  }
  function evidence(rows){
    if(!w.TNCalendar?.category||!Array.isArray(rows))return '';
    const groups={regular:[],barashi:[],hotel:[],event:[],special:[],unknown:[]};
    const titles={regular:'通常',barashi:'バラシ',event:'イベント',hotel:'ホテル催事',special:'特別日',unknown:'日付未確認'};
    for(const r of rows){
      if(isLeave_(r)||r.method==='離脱')continue;
      const k=w.TNCalendar.category(r);
      (k==='regular'&&!w.TNCalendar.regular([r]).length?groups.unknown:groups[k]||groups.unknown).push(r);
    }
    const body=Object.entries(groups).filter(([k,a])=>a.length||k!=='unknown').map(([k,a])=>{
      const count=new Set(a.map(r=>r.date||r.work_date).filter(Boolean)).size;
      const waits=a.map(r=>r.wait).filter(n=>!isUnk(n)&&n!==null&&String(n).trim()&&Number.isFinite(+n)&&+n>=0).map(Number);
      const waitDates=new Set(a.filter(r=>!isUnk(r.wait)&&r.wait!==null&&String(r.wait).trim()&&Number.isFinite(+r.wait)&&+r.wait>=0).map(r=>r.date||r.work_date));
      const stat=waits.length>=3&&waitDates.size>=2?'待ち中央値 '+Math.round(medOf_(waits))+'分（'+waits.length+'件）':a.length?'比較材料が不足':'';
      return '<div class="pgCount"><b>'+titles[k]+'</b><span>'+a.length+'件・'+count+'営業日</span><small>'+stat+'</small></div>';
    }).join('');
    return '<details class="pgEvidence"><summary>通常と特別の内訳　通常 '+groups.regular.length+'件</summary>'+
      '<p>選択中の乗車だけを数え、離脱は除きます。各記録は1区分のみです。</p>'+body+
      '<p>インテックスの乗車と搬出の記載はバラシ。催事の記載があるホテルとイベント会場は別枠です。通常のホテル待ちは通常に含めます。記載がない貸切や周辺への影響までは判別できません。</p></details>';
  }
  function sources(){
    const status=busy?'公式サイトを確認中…':failed?'公式予定を更新できませんでした':
      !usable()?'公式予定の取得待ち':stamp(snapshot.asOf)+' 照合';
    const list=usable()?snapshot.sources:[];
    const text=list.map(x=>'<div>'+link(x.url,x.venue)+'<small>'+(x.count>0&&x.state==='error'?'一部取得失敗':stateText[x.state])+(x.count>0?'・'+x.count+'件':'')+'</small></div>').join('');
    const crew=list.find(x=>x.venue==='ワントゥワン');
    const state=crew?'ワントゥワン '+stateText[crew.state]:'ワントゥワン未確認';
    const feed=typeof evData!=='undefined'&&evData;
    const info=feed?.at?'既存配信 '+esc(feed.at)+(evReadFailed?'（更新失敗）':''):'既存配信未確認';
    return '<details class="pgSources"><summary>'+status+'<span>'+state+'</span></summary>'+
      '<p>'+info+'。追加の公式情報は本日から最大14日分。ワントゥワンと一部の会場は7日分。件数は取得元別で重複があります。取得失敗や未掲載でも、催事がないとは限りません。</p>'+
      text+'<p>ホテルは公表された催事のみ。非公開の宴会や参加人数は推定しません。公演最終日の候補から作業の終了時刻は算出しません。</p></details>';
  }
  function board(){
    refresh();
    const now=Date.now(),dates=activeDates();
    if(!dates.includes(selected))selected=dates[0];
    const list=lookup(selected)?.list||[], current=list.filter(x=>phase(x,now)!==4),closed=list.length-current.length;
    const buttons=Object.entries({all:'すべて',...labels}).map(([id,label])=>{
      const n=(past?list:current).filter(x=>id==='all'||x.k===id).length;
      return '<button type="button" data-pg="'+id+'" aria-pressed="'+(kind===id)+'">'+label+' <b>'+(n||'—')+'</b></button>';
    }).join('');
    const items=(past?list:current).filter(x=>kind==='all'||x.k===kind).sort(compare(now));
    const msg=busy?'公式予定を確認しています。':'この条件で確認できる予定はありません。未掲載の予定もあります。';
    const earlier=closed?'<button class="pgEarlier" type="button" data-pg-ended aria-pressed="'+past+'">'+(past?'終了分を閉じる':'終了予定を過ぎた'+closed+'件も見る')+'</button>':'';
    const full=w.TNAgendaFull?.();
    const days=dates.map(d=>'<option value="'+d+'"'+(d===selected?' selected':'')+'>'+esc(fmtD(d))+(d===date(now)?'（今日）':d===date(now+DAY)?'（明日）':'')+'</option>').join('');
    const day=dates.indexOf(selected);
    const nav=(delta,label)=>'<button type="button" data-pg-step="'+delta+'" '+(!dates[day+delta]?'disabled':'')+'>'+label+'</button>';
    const controls=typeof evLineBtn==='function'?'<div class="actions">'+
      (day===0?'<button id="evAgain" class="btn ghost" type="button">今日の通知を見る</button>':'')+
      (day<2?evLineBtn(day===0?'today':'tomorrow'):'')+'</div>':'';
    return '<section class="card pgBoard" aria-label="日別の公開予定">'+
      '<div class="pgDate">'+nav(-1,'前日')+'<select aria-label="予定の日付" data-pg-date>'+days+'</select>'+nav(1,'翌日')+'</div>'+
      '<div class="pgKinds" role="group" aria-label="予定の種類">'+buttons+'</div>'+sources()+
      '<p class="pgGuide">終了予定の早い順。推定・開始のみ・時刻未確認は後ろに表示します。乗車の保証はありません。</p>'+
      (items.map(x=>row(x,now,full)).join('')||'<p class="pgEmpty">'+msg+'</p>')+earlier+controls+'</section>';
  }
  function home(d,now=Date.now()){
    refresh();
    now=+now;
    const close=(d?.list||[]).filter(x=>!x.old&&!x.g&&!x.crew&&!x.conflict&&times(x)[1]>now&&times(x)[1]-now<=3*H).sort(compare(now))[0];
    const title=close?labels[close.k]+'　'+(date(times(close)[1])!==date(now)?'翌':'')+hm(times(close)[1])+' 終了予定':'イベント・ホテル・バラシ';
    const sub=close?close.v+'　予定一覧へ':busy?'公式情報を確認中…':failed?'追加分を取得できませんでした':'日別の予定と出典を見る';
    return '<button class="pgJump" type="button" data-goto="ev" data-pg-home><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>›</button>';
  }
  let notifiedDay="";
  function redraw(){
    const panel=document.querySelector('.pgBoard');
    if(panel){
      const open=panel.querySelector('.pgSources')?.open;
      const next=document.createElement('div');next.innerHTML=board();
      if(open)next.querySelector('.pgSources').open=true;
      panel.replaceWith(next.firstElementChild);
      const index=document.querySelector('.tn-event-week [data-evday] small');
      if(index)index.textContent='予定一覧';
    }
    const jump=document.querySelector('.pgJump');
    if(jump)jump.outerHTML=home(lookup(jstNight()));
    const pop=document.querySelector('#eventNotice .modalbody');
    if(!pop&&usable()&&snapshot.days.has(jstNight())&&typeof evBoot==='function'&&
       typeof ME!=='undefined'&&ME&&!document.hidden&&notifiedDay!==jstNight()&&
       !document.querySelector('dialog[open]')&&(typeof tutDone!=='function'||tutDone())){
      notifiedDay=jstNight();
      evBoot();
    }
    if(pop&&typeof evRows==='function'){
      const day=lookup(jstNight());
      if(day){
        if(typeof evReadFailed!=='undefined'&&evReadFailed)day.list=day.list.filter(x=>x.official);
        const oldNote=pop.querySelector('.evold');
        pop.innerHTML=evRows(day,true);
        if(oldNote)pop.prepend(oldNote);
        const heading=document.getElementById('eventNoticeTitle');
        if(heading)heading.innerHTML=evTitleHTML(day);
      }
    }
  }
  async function refresh(now=Date.now()){
    if(busy||now<retry||typeof fetch!=='function'||document.hidden||w.TaxiPreviewEvents)return;
    busy=true;
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),23000);
    try{
      const r=await fetch('/api/osaka-programme',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:ctl.signal});
      const data=r.ok&&await r.json();
      if(!Array.isArray(data?.rows)||!Array.isArray(data.sources)||!fresh(data.asOf)||data.rows.length>1500)throw Error();
      snapshot={asOf:data.asOf,days:new Map(),sources:data.sources.filter(x=>x&&Object.hasOwn(stateText,x.state)&&clean(x.venue))};
      for(const x of data.rows.map(official).filter(Boolean)){
        if(!snapshot.days.has(x.d))snapshot.days.set(x.d,[]);
        snapshot.days.get(x.d).push(x);
      }
      failed=false;retry=now+(snapshot.sources.some(s=>s.state==='error')?5:10)*60000;
    }catch{failed=true;retry=now+120000}
    finally{clearTimeout(timer);busy=false;redraw()}
  }
  document.addEventListener('click',e=>{
    const t=e.target.closest?.('button');
    if(!t)return;
    if(t.hasAttribute('data-pg-home')){
      if(typeof selectedEventDate_!=='undefined')selectedEventDate_=jstNight();
      selected='';kind='all';past=false;return;
    }
    if(t.dataset.evday===jstNight()){selected='';kind='all';past=false;redraw();return}
    if(!t.closest('.pgBoard'))return;
    if(t.id==='evAgain'){
      e.preventDefault();e.stopPropagation();
      const d=lookup(jstNight());
      if(d?.list?.length)evPopup(d,t);
      else bad('今日の予定は未取得です');
      return;
    }
    if(t.dataset.pg)kind=t.dataset.pg;
    else if(t.dataset.pgStep){
      const dates=activeDates();selected=dates[dates.indexOf(selected)+Number(t.dataset.pgStep)]||selected;past=false;
    }else if(t.hasAttribute('data-pg-ended'))past=!past;
    else return;
    redraw();
    if(t.dataset.pg)document.querySelector('.pgBoard [data-pg][aria-pressed="true"]')?.focus({preventScroll:true});
  },true);
  document.addEventListener('change',e=>{
    if(e.target.matches?.('[data-pg-date]')){
      selected=e.target.value;past=false;redraw();
    }
  });
  function tick(){
    if(document.hidden||!document.querySelector('.pgBoard,.pgJump'))return;
    refresh();
    if(!document.querySelector('.pgBoard :focus'))redraw();
  }
  document.addEventListener('visibilitychange',tick);
  setInterval(tick,60000);
  // Only the published programme can supply text for an optional external voice.
  // A merged row may have a different end time from the local calendar.
  const published = new WeakSet();
  function broadcast(now){
    if(!usable())return [];
    return activeDates().slice(0,3).flatMap(d=>(lookup(d)?.list||[])).filter(x=>x.official&&!x.crew&&!x.conflict).map(x=>{
      const [s,e]=times(x),start=s>now;
      const item = {at:start?s:e,venue:x.v,name:x.t,url:start?x.u:(x.endUrl||x.u),source:start?x.source:(x.endSource||x.source),
        what:start?x.sk:x.ek,kind:x.k,estimated:!start&&!!x.g,
        other:start&&Number.isFinite(e)?hm(e)+(x.g?' 終了（推定）':' 終了予定'):start?'終了時刻は未確認':''};
      if (!x.endSource && !x.endUrl && !x.g && (snapshot.days.get(x.d)||[]).some(row =>
          ['v','t','u','k','s','e','sk','ek','source'].every(key => x[key] === row[key]))) {
        published.add(Object.freeze(item));
      }
      return item;
    }).filter(x=>x.at>now);
  }
  w.TNProgramme=Object.freeze({merge,refresh,board,home,evidence,broadcast,isPublished:x=>published.has(x)});
})(window);
