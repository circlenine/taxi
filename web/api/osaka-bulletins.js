// Fixed public sources only. Do not forward request headers, cookies or query parameters.
const origin='https://www.osaka-tc.or.jp';
const sources=['topics','noriba'];
function extract(html,kind,now){
  const rows=[];
  for(const match of html.replace(/<!--[\s\S]*?-->/g,'').matchAll(/<p>\s*(20\d\d\/\d\d\/\d\d)\s*<\/p>\s*<a\s+[^>]*?href="([^"]+)"[^>]*>([^<]{3,140})<\/a>/gi)){
    const [,date,href,title]=match;
    const time=Date.parse(date.replaceAll('/','-')+'T00:00:00+09:00');
    if(!(time<=now&&now-time<45*86400000))continue;
    let u;
    try{u=new URL(href,origin)}catch{continue}
    if(u.origin!==origin||u.username||u.password||!/[.](pdf|html)$/i.test(u.pathname))continue;
    rows.push({kind,date,title:title.replace(/&amp;/g,'&').trim(),url:u.href});
    if(rows.length===4)break;
  }
  return rows;
}
module.exports=async function(req,res){
  if(req.method!=='GET')return res.status(405).end();
  const now=Date.now();
  const batches=await Promise.all(sources.map(async kind=>{
    try{
      const response=await fetch(origin+'/'+kind+'.html',{redirect:'error',signal:AbortSignal.timeout(4200)});
      if(response.ok)return extract(await response.text(),kind,now);
    }catch{}
    return [];
  }));
  const rows=batches.flat();
  res.setHeader('Cache-Control','public, max-age=900');
  res.setHeader('Vercel-CDN-Cache-Control',rows.length?'max-age=21600, stale-while-revalidate=86400':'max-age=900');
  res.status(200).json({rows,asOf:now});
};
