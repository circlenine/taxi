// Optional public fallback if the usual schedule is out of date.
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
      if(!(at>now&&at-now<=48*hour)||new Date(at+9*hour).toISOString().slice(0,10)!==date)continue;
      rows.push({venue:hallPage?'大阪城ホール':'京セラドーム大阪',name:title.replace(/&amp;/g,'&'),time,at,what:hallPage?'開演':'開始',url})
    }
  }
  return rows
}
module.exports=async function(req,res){
 if(req.method!=='GET')return res.status(405).end();
 const now=Date.now(),date=new Date(now+9*hour);
 const month=d=>dome+'?yearId='+d.getUTCFullYear()+'&monthId='+(d.getUTCMonth()+1)+'&cat=';
 const urls=new Set([hall,month(date),month(new Date(+date+24*hour))]);
 const all=await Promise.all([...urls].map(async url=>{
   try{
     const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(5000)});
     if(r.ok&&Number(r.headers.get('content-length'))<1500000){
       const html=await r.text();
       if(html.length<=1500000)return programme(html,url===hall?'hall':'dome',now,url)
     }
   }catch{}
   return []
 }));
 const rows=all.flat().sort((a,b)=>a.at-b.at);
 res.setHeader('Cache-Control','public, max-age=300');
 res.setHeader('Vercel-CDN-Cache-Control','max-age=1800, stale-while-revalidate=900');
 res.status(200).json({asOf:now,rows})
};
