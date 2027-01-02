// Public staffing calendar. Use JST calendar dates, independent of the taxi business day.
(function () {
  'use strict';
  const official = 'https://onetoone-jp.com/schedule.php';
  const labels = {strike:'バラシ', setup:'搬入', show:'公演等', other:'区分未定'};
  const weekdays = '日月火水木金土';
  const dateKey = ms => new Date(ms + 9 * 3600000).toISOString().slice(0,10);
  const pad = n => String(n).padStart(2,'0');
  const weekday = d => new Date(d+'T00:00Z').getUTCDay();
  const stamp = ms => dateKey(ms).slice(5).replace('-','/')+' '+new Date(ms+9*3600000).toISOString().slice(11,16);
  const dateLabel = d => +d.slice(5,7)+'月'+ +d.slice(8)+'日（'+weekdays[weekday(d)]+'）';
  const kindKeys = Object.keys(labels);
  function normalize(s) {
    return String(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))
      .replace(/[\s・ー‐-]/g,'').replace(/京セラドム大阪|大阪ドム/g,'京セラドム')
      .replace(/大阪城ホル|大阪城hall/g,'城ホル').replace(/インテックス大阪|intex/g,'インテックス');
  }
  function parse(raw,year,now) {
    if (raw?.year!==year || !['ok','empty','partial'].includes(raw.state) ||
        !Number.isFinite(raw.asOf) || raw.asOf<=0 || raw.asOf>now+5*60000 ||
        !Number.isInteger(raw.loaded)||!Number.isInteger(raw.expected)||
        raw.loaded<1||raw.loaded>raw.expected||!Array.isArray(raw.rows)||raw.rows.length>50000||
        (raw.state==='empty'&&raw.rows.length)||(raw.state==='ok'&&!raw.rows.length)) throw Error('feed');
    const rows = raw.rows.map(r => {
      if (typeof r?.date!=='string'||!/^20\d\d-\d\d-\d\d$/.test(r.date)||Number(r.date.slice(0,4))!==year||
        dateKey(Date.parse(r.date+'T00:00+09:00'))!==r.date||!kindKeys.includes(r.kind)||
        ![r.venue,r.name,r.area].every(s=>typeof s==='string' && s.length<500)||!r.venue.trim()||
        ![r.start,r.end].every(x=>!x||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x))) throw Error('row');
      return {...r, match:normalize(r.venue+' '+r.name+' '+r.area)};
    });
    rows.sort((a,b)=>a.date.localeCompare(b.date) || kindKeys.indexOf(a.kind)-kindKeys.indexOf(b.kind)
      || a.venue.localeCompare(b.venue,'ja') || (a.start||'').localeCompare(b.start||''));
    return {rows,asOf:raw.asOf,partial:raw.state==='partial'||raw.loaded<raw.expected,loaded:raw.loaded,expected:raw.expected};
  }
  function selection(rows,{kind,area,query}) {
    const words=query.split(/\s+/).map(normalize).filter(Boolean);
    const byDay=new Map(), months=Array.from({length:12},()=>({dates:0,strikes:0}));
    for (const r of rows) {
      if ((kind && kind!==r.kind)||(area && r.area!==area)||!words.every(q=>r.match.includes(q))) continue;
      const m=months[+r.date.slice(5,7)-1];
      if (!byDay.has(r.date)) {byDay.set(r.date,[]);m.dates++}
      const group=byDay.get(r.date);
      if (r.kind==='strike'&&!group.some(x=>x.kind==='strike'))m.strikes++;
      group.push(r);
    }
    return {byDay,months};
  }
  if(typeof document==='undefined'){
    if(typeof module!=='undefined')module.exports={parse,selection,dateKey,normalize};
    return;
  }
  const app=document.getElementById('app');
  if (!app || document.getElementById('oneCal')) return;
  const sheet=document.getElementById('fabSheet'), menu=document.getElementById('fabMenu');
  const cal=document.createElement('dialog');
  cal.id='oneCal';
  cal.setAttribute('aria-labelledby','oneTitle');
  cal.innerHTML=`
    <header class="oc-head">
      <div><small>ワントゥワン</small><h2 id="oneTitle">年間カレンダー</h2></div>
      <button type="button" data-act="close" autofocus>閉じる</button>
    </header>
    <div class="oc-scroll">
      <div class="oc-tools">
        <button type="button" data-act="year">年間</button>
        <button type="button" data-act="today">今日</button>
        <button type="button" data-act="nextStrike">次のバラシ <span aria-hidden="true">›</span></button>
      </div>
      <div class="oc-nav">
        <button type="button" data-act="prev">‹</button>
        <strong></strong>
        <button type="button" data-act="next">›</button>
      </div>
      <div class="oc-find">
        <input type="search" enterkeyhint="search" autocomplete="off" maxlength="100" placeholder="会場・出演者を検索" aria-label="会場名・出演者名で絞り込み">
        <select data-field="area" aria-label="地域"></select>
      </div>
      <div class="oc-types" role="group" aria-label="作業の種類"></div>
      <div class="oc-state" role="status"></div>
      <div class="oc-cells"></div>
      <div class="oc-days"></div>
      <footer>
        <p>ワントゥワンの公開スタッフ予定です。バラシは搬出の記載がある日だけを表示します。公演の終演時刻や配車需要は別途ご確認ください。</p>
        <a target="_blank" href="${official}" rel="noopener noreferrer">公式カレンダーを開く ↗</a>
        <button type="button" data-act="refresh">再読込</button>
      </footer>
    </div>`;
  document.body.append(cal);
  const $=q=>cal.querySelector(q);
  const bar=$('.oc-nav'), search=$('input'), area=$('select'), state=$('.oc-state');
  const scroll=$('.oc-scroll'), cells=$('.oc-cells'), days=$('.oc-days');
  const yearNow=()=>Number(dateKey(Date.now()).slice(0,4));
  let year,month,picked,kind='',query='',region='大阪',cached=new Map(),pending,launch,limit,notice='',timer,seenDate;
  function tag(type,cls,content) {
    const el=document.createElement(type);
    if(cls)el.className=cls;
    if(content!==undefined)el.textContent=content;
    return el;
  }
  function btn(key,value,cls,content) {
    const b=tag('button',cls,content);
    b.type='button';b.dataset[key]=value;
    return b;
  }
  function mount() {
    const ev=sheet?.querySelector('.msgrid [data-t="ev"]');
    if(ev&&!sheet.querySelector('[data-one-open]')){
      const b=btn('oneOpen','menu','msrow');
      b.setAttribute('aria-haspopup','dialog');
      b.append(tag('b','','ワントゥワン'),tag('i','','年間カレンダー'));
      ev.after(b);
    }
    const page=document.getElementById('panes');
    const entry=page?.querySelector('.tn-ev-mode, .tn-event-week');
    if(entry&&!page.querySelector('[data-one-open]')){
      const b=btn('oneOpen','events','oc-link');
      b.setAttribute('aria-haspopup','dialog');
      const label=tag('span');
      label.append(tag('strong','','ワントゥワン 年間カレンダー'),tag('small','','バラシ・搬入・公演の日程を確認'));
      b.append(label,tag('span','','›'));
      entry.before(b);
    }
    if(app.hidden&&cal.open)cal.close();
  }
  for(const el of [sheet,document.getElementById('panes')]){
    if(el)new MutationObserver(mount).observe(el,{childList:true});
  }
  new MutationObserver(mount).observe(app,{attributes:true,attributeFilter:['hidden']});
  mount();
  function show(button) {
    if(cal.open||app.hidden)return;
    launch=sheet?.contains(button)?menu:button;
    if(sheet&&!sheet.hidden)menu?.click();
    seenDate=dateKey(Date.now());
    year=yearNow();month=0;picked='';notice='';kind=query=search.value='';
    region='大阪';limit=6;
    cal.showModal();document.documentElement.classList.add('oc-open');
    scroll.scrollTop=0;
    refresh();
    timer=setInterval(checkTime,60000);
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('[data-one-open]');
    if(button&&app.contains(button))show(button);
  });
  cal.addEventListener('close',()=>{
    clearInterval(timer);pending?.controller.abort();pending=null;
    document.documentElement.classList.remove('oc-open');
    if(!app.hidden&&launch?.isConnected)launch.focus({preventScroll:true});
    launch=null;
  });
  function checkTime(){
    if(!cal.open||document.hidden)return;
    if(seenDate!==dateKey(Date.now())) {
      const today=dateKey(Date.now());
      if(picked===seenDate){picked=today;month=+today.slice(5,7);year=yearNow()}
      else if(year===+seenDate.slice(0,4)&&year!==yearNow()&&!month)year=yearNow();
      seenDate=today;paint();
    }
    if(!pending)refresh(false,true);
  }
  document.addEventListener('visibilitychange',checkTime);
  window.addEventListener('online',()=>{if(cal.open)refresh(true)});
  async function refresh(force=false,silent=false) {
    const key=year;
    if(pending?.key===key&&!force)return;
    pending?.controller.abort();pending=null;
    const old=cached.get(key);
    if(!force&&old&&Date.now()-old.check<15*60000){if(!silent)paint();return}
    const controller=new AbortController();
    pending={key,controller};
    const watch=setTimeout(()=>controller.abort(),24000);
    if(!silent||!old)paint();
    try{
      const reply=await fetch('/api/one-calendar?year='+key,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',mode:'same-origin',referrerPolicy:'no-referrer'});
      if(!reply.ok)throw Error('response');
      const data=parse(await reply.json(),key,Date.now());
      if(pending?.controller!==controller)return;
      cached.set(key,{...data,check:Date.now()});
    }catch{
      if(pending?.controller!==controller)return;
      cached.set(key,{...old,check:Date.now()-14*60000,error:true});
    }finally{
      clearTimeout(watch);
      if(pending?.controller===controller){pending=null;if(cal.open)paint()}
    }
  }
  const kinds=$('.oc-types');
  for(const [k,label] of [['','すべて'],...Object.entries(labels)])kinds.append(btn('kind',k,'',label));
  const today=()=>dateKey(Date.now());
  const monthKey=()=>year+'-'+pad(month);
  const chosen=()=>selection(cached.get(year)?.rows||[],{kind,area:region,query});
  function renderYear(months) {
    cells.className='oc-cells oc-year';
    months.forEach(({dates,strikes},i)=>{
      const b=btn('month',String(i+1),'');
      const top=tag('span','oc-month-top');
      top.append(tag('strong','',i+1+'月'));
      if(year+'-'+pad(i+1)===today().slice(0,7)){
        top.append(tag('small','','今月'));
        b.setAttribute('aria-current','date');
      }
      b.append(top);
      if(dates){
        b.append(tag('span','oc-count',dates+'日分'),tag('small','oc-strikes',strikes?'搬出 '+strikes+'日':'搬出記載なし'));
      }else b.append(tag('small','oc-none',(query||kind)?'該当なし':'掲載未確認'));
      cells.append(b);
    });
  }
  function renderMonth(byDay) {
    cells.className='oc-cells oc-month';
    for(const day of weekdays)cells.append(tag('span','oc-week',day));
    const start=weekday(monthKey()+'-01'), n=new Date(Date.UTC(year,month,0)).getUTCDate();
    for(let i=0;i<start;i++)cells.append(tag('span'));
    for(let i=1;i<=n;i++) {
      const d=monthKey()+'-'+pad(i), group=byDay.get(d)||[],b=btn('date',d,'',i);
      const summary=kindKeys.filter(k=>group.some(r=>r.kind===k)), marks=tag('span','oc-dots');
      b.setAttribute('aria-label',dateLabel(d)+' '+(group.length?summary.map(k=>labels[k]).join('・')+' '+group.length+'件':'該当する掲載なし'));
      b.setAttribute('aria-pressed',String(picked===d));
      if(d===today())b.setAttribute('aria-current','date');
      for(const key of summary)marks.append(tag('i','oc-'+key));
      b.append(marks);cells.append(b);
    }
  }
  function item(r) {
    const article=tag('article','oc-row');
    const side=tag('div','oc-side');
    side.append(tag('b','oc-'+r.kind,labels[r.kind]));
    if(r.area)side.append(tag('small','',r.area));
    const title=tag('div','oc-info');
    title.append(tag('strong','',r.venue));
    if(r.name&&r.name!==r.venue)title.append(tag('span','',r.name));
    if(r.start||r.end) {
      const time=r.start&&r.end?r.start+'〜'+(r.end<r.start?'翌':'')+r.end:r.start?r.start+'から':r.end+'まで';
      title.append(tag('small','','掲載時刻 '+time));
    } else if(r.kind==='strike')title.append(tag('small','','搬出時刻の掲載なし'));
    article.append(side,title);
    return article;
  }
  function renderDates(byDay) {
    const range=[...byDay.keys()].filter(d=>!month||d.startsWith(monthKey()+'-'));
    if(!range.length || (picked&&!byDay.has(picked))){
      const msg=tag('div','oc-empty');
      const label=picked?dateLabel(picked):month?month+'月':year+'年';
      msg.append(tag('strong','',label),tag('p','',query||kind?
        'この条件に合う掲載は見つかりません。':'この地域の公開予定は確認できません。未掲載や今後の追加もあります。'));
      if(query||kind||region)msg.append(btn('act','clear','','全地域・すべてで確認'));
      days.append(msg);
    }
    if(!range.length)return;
    const shown=picked?range.filter(d=>d===picked):range;
    const head=tag('div','oc-heading');
    if(picked){
      head.append(tag('strong','',dateLabel(picked)),btn('act','monthList','','月の一覧'));
    }else{
      head.append(tag('strong','',(month?month+'月':year+'年')+'の予定'),tag('small','',range.length+'日分'));
    }
    if(shown.length)days.append(head);
    for(const d of shown.slice(0,limit)){
      if(!picked){
        const count=byDay.get(d).length;
        const row=btn('date',d,'oc-date');
        row.append(tag('strong','',dateLabel(d)+(d===today()?'　今日':'')),tag('span','',count+'件 ›'));
        days.append(row);
      }
      for(const r of byDay.get(d))days.append(item(r));
    }
    if(picked){
      const other=tag('div','oc-sides');
      const before=range.filter(d=>d<picked).at(-1), after=range.find(d=>d>picked);
      if(before)other.append(btn('date',before,'','‹ '+ +before.slice(8)+'日'));
      other.append(btn('act','monthList','','月の一覧'));
      if(after)other.append(btn('date',after,'',+after.slice(8)+'日 ›'));
      if(shown.length)other.querySelector('[data-act="monthList"]').remove();
      if(other.children.length)days.append(other);
    }else if(shown.length>limit)days.append(btn('act','more','oc-more','さらに表示（残り'+(shown.length-limit)+'日）'));
  }
  function paint() {
    const data=cached.get(year),busy=pending?.key===year;
    const zones=[...new Set(['大阪',...(data?.rows||[]).map(r=>r.area).filter(Boolean),region].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
    const options=[new Option('全地域',''),...zones.map(z=>new Option(z,z))];
    if(Array.from(area.options,o=>o.value).join()!==options.map(x=>x.value).join())area.replaceChildren(...options);
    area.value=region;
    for(const b of kinds.children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
    $('[data-act="year"]').setAttribute('aria-pressed',String(month===0));
    $('[data-act="nextStrike"]').disabled=!data?.rows;
    const y=yearNow();
    for(const dir of [-1,1]){
      const b=bar.querySelector(dir<0?'[data-act="prev"]':'[data-act="next"]');
      b.setAttribute('aria-label',(dir<0?'前の':'次の')+(month?'月':'年'));
      b.disabled=year===y+dir && (!month||month===(dir<0?1:12));
    }
    bar.querySelector('strong').textContent=year+'年'+(month?' '+month+'月':'');
    state.replaceChildren();cells.replaceChildren();days.replaceChildren();
    const warn=message=>state.append(tag('span','oc-warn',message));
    if(busy)state.append(tag('span','','公式予定を確認中…'));
    if(!busy&&data?.error) {
      warn(data.rows?'更新できません。前回の取得分を表示中です。':'予定を取得できませんでした。');
      state.append(btn('act','refresh','','再試行'));
    }
    if(notice)warn(notice);
    if(!data?.rows)return;
    if(data.partial)warn(data.loaded<data.expected?'一部未取得。公開カレンダー'+data.expected+'件のうち'+data.loaded+'件を表示中です。':'一部の予定は日程や区分を判別できません。公式カレンダーでもご確認ください。');
    if(Date.now()-data.asOf>3600000)warn('取得から1時間以上経過しています。');
    const {byDay,months}=chosen();
    state.append(tag('small','',stamp(data.asOf)+' 取得（日本時間）'));
    if(query||kind||picked)state.append(btn('act','reset','','絞り込み解除'));
    if(!month)renderYear(months);
    else renderMonth(byDay);
    renderDates(byDay);
  }
  function update(resetTop=true) {
    limit=6;paint();if(resetTop)scroll.scrollTop=0;
  }
  function switchPeriod(by) {
    if(month){
      month+=by;
      if(month>12){year++;month=1}
      if(month<1){year--;month=12}
    }else year+=by;
    picked='';limit=6;scroll.scrollTop=0;paint();refresh();
  }
  function revealDay() {
    const offset=days.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
    scroll.scrollTop+=offset-Math.max(30,scroll.clientHeight-260);
  }
  function changeFilter() {
    picked='';notice='';query=search.value.trim();region=area.value;
    update(false);
  }
  search.addEventListener('input',changeFilter);
  search.addEventListener('keydown',e=>{if(e.key==='Enter')search.blur()});
  area.addEventListener('change',changeFilter);
  cal.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const d=b.dataset;
    notice='';
    if(d.act==='close'){cal.close();return}
    if(d.act==='refresh'){refresh(true);return}
    if(d.act==='prev'||d.act==='next'){switchPeriod(d.act==='prev'?-1:1);return}
    if(d.act==='more'){limit+=10;paint();return}
    if(d.act==='nextStrike'){
      const records=selection(cached.get(year).rows,{kind:'strike',area:region,query}).byDay;
      const start=today();
      const found=[...records.keys()].find(day=>day>=start&&(!picked||day>picked));
      if(!found){
        notice='この年に、条件に合う次のバラシは見つかりません。';
        update();return;
      }
      picked=found;month=+found.slice(5,7);kind='strike';
    }
    if(d.act==='today'){
      year=yearNow();picked=today();month=+picked.slice(5,7);
      kind=query=search.value='';update();
      const current=year;
      refresh().then(()=>{if(cal.open&&year===current&&picked===today())revealDay()});return;
    }
    if(d.act==='year'){month=0;picked=''}
    if(d.act==='monthList')picked='';
    if(d.act==='clear'||d.act==='reset'){
      if(d.act==='clear')region='';
      kind=query=search.value='';
      if(d.act==='reset')picked='';
    }
    if('kind' in d){kind=kind===d.kind?'':d.kind;picked=''}
    if(d.month){month=+d.month;picked=''}
    if(d.date){picked=d.date;month=+picked.slice(5,7)}
    update(!d.date);
    if(d.date||d.act==='nextStrike')revealDay();
  });
})();
