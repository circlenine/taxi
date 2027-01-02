'use strict';
const {collect,yearOf}=require('../lib/one-calendar.cjs');

// Keep the number of distinct cache keys bounded. Share work on a cold miss.
const cache=new Map();
module.exports=async function(req,res) {
  if (req.method!=='GET') { res.setHeader('Allow','GET'); return res.status(405).end(); }
  const now=Date.now(), current=yearOf(now), input=req.query?.year??String(current);
  if (typeof input!=='string'||!/^20\d\d$/.test(input)||Math.abs(+input-current)>1)
    return res.status(400).json({state:'error'});
  const year=+input;
  for (const [k,item] of cache) if (item.until<=now) cache.delete(k);
  if (!cache.has(year)) cache.set(year,{until:now+600000,pending:collect({year,now})});
  const entry=cache.get(year);
  const result=await entry.pending;
  const ttl=result.state==='ok'||result.state==='empty'?600:60;
  entry.until=result.asOf+ttl*1000;
  res.setHeader('Cache-Control','public, max-age=30');
  res.setHeader('Vercel-CDN-Cache-Control','max-age='+Math.max(1,Math.floor((entry.until-Date.now())/1000)));
  return res.status(result.state==='error'?503:200).json(result);
};
