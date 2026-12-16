// Public programme history only. Neither the repository nor the file path is user-selectable.
const repo='circlenine/taxi';
const branch='claude/gas-code-info-collection-e5mxw3';
const file='web/data/events.json';
const hour=3600000, day=24*hour, date=t=>new Date(t).toISOString().slice(0,10);
const shift=t=>Math.floor((t+2*hour)/day)*day; // Japan 07:00
const tag=s=>typeof s==='string' && /^(?:開演|開場|開園|開始|試合開始|終演|閉園|終了|閉場|試合終了)$/.test(s)?s:'';
const clock=s=>typeof s==='string' && /^(?:[0-2]?\d|3[0-5]):[0-5]\d$/.test(s)?s:'';
function clean(s) {
  // Bound work before normalization. Reject contact, link and opaque identifier patterns.
  if(typeof s!=='string'||s.length>160)return '';
  const check=s.normalize('NFKC');
  if(/[<>@\\\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(check) ||
     /(?:https?|www\.|ftp:|file:|javascript:|data:|mailto:|tel:|blob:|\/\/|%[0-9a-f]{2}|(?:key|token|id|secret|password)\s*=|[a-z\d-]+\.(?:[a-z]{2,}\/|(?:com|org|net|jp|co|app|io|dev|test|invalid|biz|info|me|xyz)\b))/i.test(check) ||
     /(?:[a-z\d_-]{32,}|[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|\d(?:[\s().‐‑−-]*\d){9})/i.test(check))return '';
  return s.trim();
}
function programme(feed,d,source=d) {
  if (typeof feed?.at!=='string' || feed.at.slice(0,10)!==source ||
      !/^\d{4}-\d\d-\d\d (?:[01]\d|2[0-3]):[0-5]\d$/.test(feed.at) ||
      !Array.isArray(feed.days)||feed.days.length>32)return;
  const matching=feed.days.filter(x=>x?.d===d&&!x.last);
  if(matching.length!==1)return;
  const list=matching[0].list;
  if(!Array.isArray(list)||!list.length||list.length>120)return;
  const result=[];
  for(const x of list) {
    const v=clean(x?.v);
    if(!v||!['event','hanyu','barasi','hotel'].includes(x.k))return;
    const repeat=clean(x.r).match(/(?:\d{1,3}日(?:間)?中の?\s*)?(?:初日|最終日|\d{1,3}日目)/u);
    result.push({v,t:clean(x.t),k:x.k,s:clock(x.s),e:clock(x.e),g:x.g!==false,
      sk:tag(x.sk),ek:tag(x.ek),r:repeat?'📅 '+repeat[0]:''});
  }
  if(source!==d){
    if(!result.some(x=>x.s||x.e))return;
    return {d,at:feed.at,list:result,advance:true};
  }
  return {d,at:feed.at,list:result};
}
async function readJSON(url,cap,deadline) {
  const signal=AbortSignal.any([deadline,AbortSignal.timeout(3000)]);
  const res=await fetch(url,{redirect:'error',credentials:'omit',signal,
    headers:{Accept:'application/json','User-Agent':'Taxinote-Public-Events'}});
  if(!res.ok || !res.body || Number(res.headers.get('content-length'))>cap) {
    if(res.body)await res.body.cancel().catch(()=>{});
    throw Error('History unavailable');
  }
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0,body='';
  for await(const data of res.body) {
    size+=data.byteLength;
    if(size>cap)throw Error('Response limit');
    body+=decoder.decode(data,{stream:true});
  }
  return JSON.parse(body+decoder.decode());
}
async function collect(today,prior) {
  const deadline=AbortSignal.timeout(6500);
  const firstSource=today-8*day, earliest=date(today-7*day), current=date(today);
  const saved=new Map(prior.filter(x=>x.d>=earliest&&x.d<current).map(x=>[x.d,x]));
  // One listing per cache fill. Fetch only pinned public file revisions, not repository trees.
  const url=new URL('https://api.github.com/repos/'+repo+'/commits');
  url.search=new URLSearchParams({sha:branch,path:file,per_page:'100',
    since:new Date(firstSource-9*hour-1000).toISOString(),
    until:new Date(today-9*hour).toISOString()});
  let rows=[];
  try {rows=await readJSON(url.href,1200000,deadline);}catch{}
  const picks=new Map();
  for(const row of Array.isArray(rows)?rows.slice(0,100):[]) {
    const stamp=row?.commit?.committer?.date;
    if(typeof row?.sha!=='string'||row.sha.length!==40||!/^[0-9a-f]{40}$/.test(row.sha)||
       typeof stamp!=='string'||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/.test(stamp))continue;
    const time=Date.parse(stamp);
    if(!Number.isFinite(time)||time<firstSource-9*hour||time>=today-9*hour||
       date(time)!==stamp.slice(0,10))continue;
    const d=date(time+9*hour);
    if(d<current&&(!picks.has(d)||time>picks.get(d).time))
      picks.set(d,{time,sha:row.sha});
  }
  // An eighth source can only fill the oldest gap. Never spend an extra raw request for it.
  if(picks.has(earliest)||saved.get(earliest)?.at.startsWith(earliest))picks.delete(date(firstSource));
  const tasks=[...picks.entries()].sort((a,b)=>b[1].time-a[1].time).slice(0,7);
  function keep(item){
    if(item&&item.d>=earliest&&item.d<current&&(!saved.has(item.d)||item.at>=saved.get(item.d).at))
      saved.set(item.d,item);
  }
  async function run(){
    while(tasks.length&&!deadline.aborted){
      const [d,{sha,time}]=tasks.shift();
      try {
        const data=await readJSON('https://raw.githubusercontent.com/'+repo+'/'+sha+'/'+file,400000,deadline);
        const item=programme(data,d);
        keep(item);
        const next=date(time+9*hour+day);
        if(item&&next<current)keep(programme(data,next,d));
      } catch { /* keep other days and last known good copies */ }
    }
  }
  await Promise.all([run(),run(),run()]);
  return [...saved.values()].sort((a,b)=>a.d.localeCompare(b.d));
}
let memo={today:null,until:0,history:[]}, inFlight;
async function historyFor(now) {
  const today=shift(now);
  if(memo.today===today&&memo.until>now)return memo;
  if(inFlight?.today!==today){
    const work=collect(today,memo.history).then(history=>{
      const full=history.length===7&&history.every(x=>!x.advance);
      const until=Math.min(today+day-2*hour,now+(full?3600000:900000));
      const entry={today,until,history};
      if(memo.today===null||today>=memo.today)memo=entry;
      return entry;
    }).finally(()=>{if(inFlight?.today===today)inFlight=null;});
    inFlight={today,work};
  }
  return inFlight.work;
}
export default {
  async fetch(request){
    if(!['GET','HEAD'].includes(request.method))
      return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    if(new URL(request.url).search)return new Response(null,{status:400});
    if(request.method==='HEAD')return new Response(null,{headers:{'Cache-Control':'no-store'}});
    try{
      const {today,history,until}=await historyFor(Date.now());
      const ttl=Math.max(0,Math.floor((until-Date.now())/1000));
      return Response.json({day:date(today),history},{headers:{
        'Cache-Control':'public, max-age='+Math.min(300,ttl)+', s-maxage='+ttl,
        'Vercel-CDN-Cache-Control':'public, s-maxage='+ttl,
        'X-Content-Type-Options':'nosniff'
      }});
    }catch{return Response.json({history:[]},{status:503,headers:{'Cache-Control':'no-store'}});}
  }
};
