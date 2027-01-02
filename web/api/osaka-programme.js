// Independent, public-only programme collectors. An unavailable source is never a zero.
const {collectVenues}=require('../lib/venue-programme.cjs');
const {collectCrew}=require('../lib/crew-programme.cjs');
const {collectStages}=require('../lib/stage-programme.cjs');
// Use published start times only. Never manufacture an end time.
const hall='https://www.osaka-johall.com/';
const dome='https://www.kyoceradome-osaka.jp/schedule/';
const hour=3600000;
function programme(text,type,now,url){
  const rows=[];
  const hallPage=type==='hall';
  const parts=text.replace(/<!--[\s\S]*?-->/g,'').split(hallPage?'<div class="slider-inner-right">':'<section class="event-box ');
  for(const block of parts.slice(1,121)){
    const part=block.split(hallPage?'</ul>':'</section>')[0];
    if(/中止|延期|振替前|見合わせ|非公開/.test(part))continue;
    const date=(hallPage?part.match(/class="date">(20\d\d\/\d\d\/\d\d)</):part.match(/id="event(20\d\d-\d\d-\d\d)"/))?.[1]?.replaceAll('/','-');
    const title=(hallPage?part.match(/class="event-ttl">(?:<a [^>]+>)?([^<]+)/):part.match(/<h1>([^<]+)<\/h1>/))?.[1]?.trim();
    if(!date||!title||title.length>120||/@|https?:|[0-9]{8}/i.test(title))continue;
    const times=(hallPage?part.match(/>開演<\/span>\s*<span class="d-txt">([^<]+)/):part.match(/開始時間[：:]([^<]+)/))?.[1]?.trim();
    if(!times||!/^\d\d?:\d\d(?:\s*[/／]\s*\d\d?:\d\d)*[～〜]?$/.test(times))continue;
    for(const match of times.matchAll(/(\d\d?):([0-5]\d)/g)){
      if(+match[1]>23)continue;
      const time=match[1].padStart(2,'0')+':'+match[2];
      const at=Date.parse(date+'T'+time+':00+09:00');
      if(!(at >= Date.parse(new Date(now+9*hour).toISOString().slice(0,10)+"T00:00:00+09:00") && date<=new Date(now+321*hour).toISOString().slice(0,10))||new Date(at+9*hour).toISOString().slice(0,10)!==date)continue;
      rows.push({kind:'event',date,start:time,end:null,venue:hallPage?'大阪城ホール':'京セラドーム大阪',name:title.replace(/&amp;/g,'&'),time,at,what:hallPage?'開演':'開始',url})
    }
  }
  return rows
}
async function collectHalls({now,fetcher=fetch,timeout=5000}){
  const date=new Date(now+9*hour);
  const month=d=>dome+'?yearId='+d.getUTCFullYear()+'&monthId='+(d.getUTCMonth()+1);
  const urls=new Set([hall,month(date),month(new Date(+date+312*hour))]);
  const all=await Promise.all([...urls].map(async url=>{
    const source={venue:url===hall?'大阪城ホール':'京セラドーム大阪',url,count:0,state:'error'};
    let rows=[];
    try {
      const r=await fetcher(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(timeout)});
      if(r.ok&&Number(r.headers.get('content-length'))<1500000){
        const html=await r.text();
        if(html.length<=1500000) {
          rows=programme(html,url===hall?'hall':'dome',now,url);
          source.count=rows.length;
          source.state=rows.length?'ok':'unconfirmed';
        }
      }
    }catch{}
    return {rows,source};
  }));
  return {rows:all.flatMap(x=>x.rows),sources:all.map(x=>x.source)};
}

async function collect(now,fetcher=fetch,timeout=11000){
  const jobs=[['ホテル・ホール・展示場',collectVenues],['ワントゥワン',collectCrew],
    ['劇場・ライブ会場',collectStages],['城ホール・京セラ',collectHalls]];
  const parts=await Promise.all(jobs.map(async ([venue,fn])=>{
    try{
      return await fn({now,fetcher,timeout,days:fn===collectVenues?14:7,signal:AbortSignal.timeout(timeout)});
    }catch{
      return {rows:[],sources:[{venue,state:'error',count:0}]};
    }
  }));
  const sources=parts.flatMap(x=>x.sources);
  const rows=parts.flatMap(x=>x.rows).sort((a,b)=>a.date.localeCompare(b.date) ||
    (a.at??Infinity)-(b.at??Infinity) || a.venue.localeCompare(b.venue,'ja'));
  return {asOf:now,rows,sources};
}
module.exports=async function(req,res){
  if(req.method!=='GET')return res.status(405).end();
  const result=await collect(Date.now());
  res.setHeader('Cache-Control','public, max-age=120');
  res.setHeader('Vercel-CDN-Cache-Control',result.rows.length?'max-age=600, stale-while-revalidate=120':'max-age=90');
  res.status(200).json(result);
};
module.exports.collect=collect;
