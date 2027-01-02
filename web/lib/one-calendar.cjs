'use strict';

// Only public group calendars embedded on this page. Neither calendar IDs,
// attendees nor the free-form staff instructions are returned to clients.
const SITE = 'https://onetoone-jp.com/schedule.php';
const EXPECTED = 5, DAY = 86400000, JST = 9 * 3600000;
const iso = t => new Date(t + JST).toISOString();
const dateOf = t => iso(t).slice(0,10);
const clock = t => iso(t).slice(11,16);
const midnight = t => Math.floor((t + JST) / DAY) * DAY - JST;
const yearOf = t => +dateOf(t).slice(0,4);

function groups(html) {
  const urls = new Set();
  const visible = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  for (const [,src] of visible.matchAll(/<iframe\b[^>]*?\ssrc\s*=\s*["']([^"'<>]+)["']/gi)) {
    let u;
    try { u = new URL(src.replace(/&(?:amp|#38|#x26);/gi,'&'),SITE); }
    catch { continue; }
    if (!['https://www.google.com','https://calendar.google.com'].includes(u.origin) ||
        u.pathname !== '/calendar/embed' || u.username || u.password) continue;
    for (const id of u.searchParams.getAll('src')) {
      if (/^[a-z0-9_-]{3,100}@group\.calendar\.google\.com$/i.test(id))
        urls.add('https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics');
    }
  }
  return [...urls];
}
async function read(fetcher,url,signal,limit) {
  const res = await fetcher(url,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if (!res.ok || Number(res.headers?.get('content-length')) > limit) throw Error('unavailable');
  const stream = res.body.getReader();
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let n=0, text='';
  for (;;) {
    const {done,value}=await stream.read();
    if (done) break;
    if ((n+=value.byteLength)>limit) { await stream.cancel(); throw Error('oversize'); }
    text+=decoder.decode(value,{stream:true});
  }
  return text+decoder.decode();
}
function prop(block, key) {
  const v = block.match(new RegExp('^'+key+'(?:;[^:\\r\\n]*)?:(.*)$','mi'))?.[1] || '';
  return v.replace(/\\[nN]|<br\b[^>]*>|<\/(?:p|div)>/gi,'\n')
    .replace(/<[^>]*>/g,'').replace(/\\([,;\\])/g,'$1').replace(/&nbsp;/gi,' ')
    .replace(/&amp;/gi,'&').normalize('NFKC').replace(/[ \t]+/g,' ').trim();
}
function stamp(block,key) {
  const m=block.match(new RegExp('^'+key+'((?:;[^:\\r\\n]*)?):(\\d{4})(\\d\\d)(\\d\\d)(?:T(\\d\\d)(\\d\\d)(\\d\\d)(Z)?)?$','mi'));
  if (!m || (/TZID=/i.test(m[1]) && !/TZID=Asia\/Tokyo(?:;|$)/i.test(m[1]))) return null;
  const d=m[2]+'-'+m[3]+'-'+m[4], timed=!!m[5];
  const at=Date.parse(d+'T'+(timed?m[5]+':'+m[6]+':'+m[7]:'00:00:00')+(m[8]?'Z':'+09:00'));
  return Number.isFinite(at) && dateOf(at-(m[8]?JST:0))===d ? {at,timed} : null;
}
const unsafe=/@|https?:|[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|\d{8}|\d{2,4}[-ー ]\d{2,4}[-ー ]\d{4}|連絡先|担当者|住所|電話|受付番号|スタッフ氏名|〒|LINE\s*ID|丁目|番地/i;
function areaOf(location) {
  const prefecture=location.match(/(大阪|京都)府|(兵庫|奈良|滋賀|和歌山|三重|岡山|広島|愛知|福井|岐阜)県/);
  if (prefecture) return prefecture[1] || prefecture[2];
  if (/兵庫|神戸|KOBE|西宮|甲子園|尼崎|ワールド記念ホール|芦屋|姫路|明石|三田市|しづかホール|メリケンパーク|太陽と虎/i.test(location)) return '兵庫';
  if (/京都|磔磔|舞鶴|城陽|宇治市|平安神宮|上賀茂神社|梅小路/.test(location)) return '京都';
  if (/奈良|なら100年会館|平城宮跡/.test(location)) return '奈良';
  if (/滋賀|大津市|ひこね市|彦根|近江八幡|守山市/.test(location)) return '滋賀';
  if (/和歌山|紀南文化会館/.test(location)) return '和歌山';
  if (/桑名市/.test(location)) return '三重';
  if (/大阪|OSAKA|なんば|Namba|心斎橋|堺市|吹田|梅田|舞洲|門真|箕面|高槻|ATCホール|インテックス|フェスティバルホール|松下IMP|オリックス劇場|新歌舞伎座|フェニーチェ堺|東和薬品|RACTAB|サンケイホール|フェニックスホール|Yogibo META VALLEY|森ノ宮|淨るりシアター|南海浪切|BIGCAT|万博記念公園|堂島|SkyシアターMBS|近鉄アート館|国立文楽劇場|長居|靭公園/i.test(location)) return '大阪';
  return '未確認';
}
const kinds={搬入:'setup',設営:'setup',仕込:'setup',準備:'setup',公演:'show',本番:'show',試合:'show',開催:'show',実施:'show',
  搬出:'strike',撤去:'strike',解体:'strike',バラシ:'strike',ばらし:'strike',休演:'off',休館:'off',休止:'off'};
const roleLine=new RegExp('^[◆○●・※■\\s]*('+Object.keys(kinds).join('|')+')(?:日|日時)?\\s*[: ]\\s*(.+)$');
const roleOnly=/^(搬入|設営|準備|仕込|搬出|撤去|解体|バラシ|ばらし|公演|本番|試合|開催|実施|休演|休館)日?$/;
// Resolve a bare day-of-month only when unambiguous in DTSTART..DTEND.
// This also works for explicit ranges spanning months and New Year.
function datesIn(value,span) {
  const result = new Set();
  let last, pos=0;
  for (const m of value.matchAll(/(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*日|(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/g)) {
    const mo=m[1]||m[3], day=m[2]||m[4];
    const dates=span.filter(t=>(!mo||+dateOf(t).slice(5,7)===+mo)&&+dateOf(t).slice(8)===+day);
    if (dates.length!==1) return null;
    const [d]=dates;
    if (last!=null && /[~〜-]/.test(value.slice(pos,m.index))) {
      if (d<last) return null;
      for (let x=last;x<d;x+=DAY) result.add(x);
    }
    result.add(d);
    last=d;
    pos=m.index+m[0].length;
  }
  return result;
}
function daily(desc,name,from,to,span) {
  const duties=new Map(), off=new Set();
  let recognized=false, uncertain=false;
  for (const line of desc.split('\n')) {
    const m=line.trim().match(roleLine);
    const parts=line.trim().split(':');
    const reversed=!m && parts.length===2 && parts[1].trim().match(roleOnly);
    if (!m && !reversed) continue;
    const kind=kinds[(m||reversed)[1]], value=m?m[2]:parts[0];
    if (/なし|無し|ありません|未定|中止/.test(value)) continue;
    if (kind!=='off') recognized=true;
    const days=datesIn(value,span);
    const pair=value.match(/(?:^|\D)([01]?\d|2[0-3]):([0-5]\d)\s*[~〜-]\s*([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    if (days && !days.size && span.length===1 && pair) days.add(span[0]);
    if (!days?.size) { uncertain=true; continue; }
    const times=days.size===1 && pair && !/集合|休憩|開演|終演|受付|未定/.test(value)
      ? [pair[1].padStart(2,'0')+':'+pair[2],pair[3].padStart(2,'0')+':'+pair[4]] : [null,null];
    for (const date of days) {
      if (kind==='off') { off.add(date); continue; }
      const key=kind+date;
      duties.set(key,{date,kind,when:duties.has(key)?[null,null]:times});
    }
  }
  if (!recognized) {
    const setup=/搬入|設営|仕込/.test(name), strike=/搬出|撤去|解体|バラシ|ばらし/.test(name);
    const explicit=setup!==strike && !/なし|無し|未定|公演|本番/.test(name);
    const kind=explicit?(setup?'setup':'strike'):'other';
    const timed=from.timed && to?.timed && to.at-from.at<DAY;
    for (const date of timed?span.slice(0,1):span)
      duties.set(date,{date,kind,when:timed?[clock(from.at),clock(to.at)]:[null,null]});
  }
  return {items:[...duties.values()].filter(x=>!off.has(x.date)||['setup','strike'].includes(x.kind)),uncertain};
}

function parse(body,year) {
  if (!/^BEGIN:VCALENDAR\s*$/mi.test(body)||!/END:VCALENDAR\s*$/i.test(body)) throw Error('calendar unavailable');
  const first=Date.UTC(year,0,1)-JST, limit=Date.UTC(year+1,0,1)-JST;
  const rows=[];
  let pos=0, partial=false, total=0;
  for (;;) {
    const i=body.indexOf('BEGIN:VEVENT',pos);
    if (i<0) break;
    const j=body.indexOf('END:VEVENT',i);
    if (j<0 || ++total>50000) throw Error('invalid calendar');
    pos=j+10;
    if (j-i>65536) { partial=true; continue; }
    const block=body.slice(i,j).replace(/\r?\n[ \t]/g,'');
    if (block.indexOf('BEGIN:VEVENT',1)>=0) throw Error('malformed event');
    if (/^(?:STATUS:CANCELLED|CLASS:(?:PRIVATE|CONFIDENTIAL))\s*$/mi.test(block)) continue;
    const from=stamp(block,'DTSTART'), to=stamp(block,'DTEND');
    if (!from || (!to && /^DTEND[;:]/mi.test(block)) || (to && to.at<=from.at)) { partial=true; continue; }
    const start=midnight(from.at), end=to?midnight(to.at-1):start;
    if (end<first || start>=limit) continue;
    if (end-start>92*DAY || /^(?:RRULE|EXDATE|RDATE|RECURRENCE-ID)[;:]/mi.test(block)) { partial=true; continue; }
    const name=prop(block,'SUMMARY'), location=prop(block,'LOCATION'), desc=prop(block,'DESCRIPTION');
    if (/中止|延期|非公開|見合わせ|振替前/.test(name)||/公演中止|開催中止|公演延期|非公開|振替前|公演見合わせ/.test(desc)) continue;
    const venue=location.split(/,|、|〒/)[0].trim();
    if (!name || !venue || name.length>140 || venue.length>100 || unsafe.test(venue) || unsafe.test(name)) { partial=true; continue; }
    const area=areaOf(location);
    const span=Array.from({length:1+(end-start)/DAY},(_,k)=>start+k*DAY);
    const {items,uncertain}=daily(desc,name,from,to,span);
    partial ||= uncertain;
    for (const {date,kind,when} of items) {
      if (date<first || date>=limit) continue;
      rows.push({date:dateOf(date),venue,name,area,kind,start:when[0],end:when[1]});
      if (rows.length>9500) throw Error('calendar too large');
    }
  }
  return {rows,partial};
}
async function collect({year,now=Date.now(),fetcher=fetch,timeout=11000}) {
  const result={year,asOf:now,url:SITE,state:'error',loaded:0,expected:EXPECTED,rows:[]};
  try {
    const signal=AbortSignal.timeout(timeout);
    const sources=groups(await read(fetcher,SITE,signal,1200000));
    if (!sources.length || sources.length>10) return result;
    result.expected=Math.max(EXPECTED,sources.length);
    const replies=await Promise.allSettled(sources.map(async url=>
      parse(await read(fetcher,url,signal,14000000),year)));
    const unique=new Map();
    let partial=false;
    for (const reply of replies) {
      if (reply.status!=='fulfilled') continue;
      result.loaded++;
      partial ||= reply.value.partial;
      for (const row of reply.value.rows) {
        const key=JSON.stringify([row.date,row.area,row.venue,row.name,row.kind]);
        const prev=unique.get(key);
        if (!prev) unique.set(key,row);
        else if (prev.start!==row.start || prev.end!==row.end) {
          prev.start=prev.end=null;
          partial=true;
        }
      }
    }
    if (!result.loaded) return result;
    result.rows=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)||
      (a.start||'99').localeCompare(b.start||'99')||a.venue.localeCompare(b.venue,'ja')||a.name.localeCompare(b.name,'ja'));
    result.state=(partial||result.loaded<result.expected)?'partial':result.rows.length?'ok':'empty';
    if (Buffer.byteLength(JSON.stringify(result))>3500000) throw Error('oversize');
  } catch {
    result.rows=[]; result.state='error';
  }
  return result;
}
module.exports={collect,parse,yearOf};
