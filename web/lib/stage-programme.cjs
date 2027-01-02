'use strict';
// Only the official calendars below are requested. Keep schedule facts, never article bodies,
// line-ups, photos, contact details, ticket links or inferred closing / crew release times.
const JANUS = 'https://janusosaka.com/schedule/';
const HANJO = 'https://www.hanjotei.jp/performances/';
const CEREZO = 'https://www.cerezo.jp/matches/';
const DAY = 86400000, JST = 9 * 3600000, MAX_BYTES = 1500000;
const civil = t => new Date(t + JST).toISOString().slice(0, 10);
const pad = n => String(+n).padStart(2, '0');
const jp = '日月火水木金土', en = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const inactive = /中止|休演|延期|見合わせ|振替前|非公開|休館|貸切|会場変更|無観客|配信限定|開催見送り/;
function plain(html) {
  return (html || '').replace(/<[^<>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0*39;/g,"'")
    .normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/gu, '').replace(/\s+/g, ' ').trim();
}
function title(text, fallback) {
  return text && text.length <= 100 && !/https?:|@|[<>]|\d{8}|\d{2,4}-\d{2,4}-\d{4}|問い合わせ|料金|予約|チケット/i.test(text) ? text : fallback;
}
function clock(value) {
  return /^([01]?\d|2[0-3]):[0-5]\d$/.test(value) ? value.padStart(5,'0') : null;
}
async function readPage(url, fetcher, signal) {
  const r = await fetcher(url, {signal, redirect:'error', credentials:'omit', referrerPolicy:'no-referrer',
    headers:{Accept:'text/html,application/xhtml+xml'}});
  const type = r.headers?.get('content-type');
  if (!r.ok || r.redirected || (type && !/^(text\/html|application\/xhtml\+xml)\b/i.test(type)) ||
      +r.headers?.get('content-length') > MAX_BYTES) throw Error('unavailable');
  let html = '';
  if (r.body?.getReader) {
    const reader = r.body.getReader(), decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      if ((size += value.byteLength) > MAX_BYTES) {
        await reader.cancel();
        throw Error('oversize');
      }
      html += decoder.decode(value, {stream:true});
    }
    html += decoder.decode();
  } else html = await r.text();
  if (!html || html.length > MAX_BYTES) throw Error('invalid response');
  return html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template|noscript|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
}

function janus(c, html, month) {
  const heading = plain(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  if (!heading.startsWith(month.replace('-','/')) || !/Music Club JANUS/i.test(heading)) return;
  const cards = html.matchAll(/<article\b[^>]*class=["']c-scheduleList\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/gi);
  for (const [,card] of cards) {
    const text = plain(card);
    const m = text.match(/^(\d\d?)\s*\/\s*(\d\d?)\s*(SUN|MON|TUE|WED|THU|FRI|SAT)\b/i);
    if (!m || pad(m[1]) !== month.slice(-2)) { c.incomplete = true; continue; }
    const date = month + '-' + pad(m[2]);
    if (!c.accept(date, m[3].toUpperCase()) || inactive.test(text)) continue;
    const name = plain(card.match(/class=["']c-scheduleList__head--title["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]);
    // The field after the slash is the performance, not doors or ticket sale.
    const field = plain(card.match(/<dt\b[^>]*>\s*OPEN\s*[/／]\s*START\s*<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/i)?.[1]);
    const start = field.match(/^[^/]+\/\s*(\d\d?:\d\d)$/)?.[1];
    if (!name || !field) { c.incomplete = true; continue; }
    c.add(date, title(name, 'ライブ公演'), start, '開演');
  }
}

function hanjoTime(text) {
  const direct = text.match(/開演\s*:?\s*(\d\d?:\d\d)|\b(\d\d?:\d\d)\s*開演/);
  if (direct) return direct[1] || direct[2];
  const m = text.match(/開演\s*:?\s*(午前|午後)\s*(\d\d?)時(?:(\d\d?)分|(半))?/);
  if (m && +m[2] >= 1 && +m[2] <= 12)
    return (+m[2] % 12 + (m[1] === '午後' ? 12 : 0)) + ':' + pad(m[4] ? 30 : m[3] || 0);
}
function hanjo(c, html) {
  // This public page is the daytime programme. A month/day alone cannot establish the year.
  const months = new Set();
  for (const [tag] of html.matchAll(/<span\b[^>]*\bmonth_data\b[^>]*>/gi)) {
    const year = tag.match(/data-year=["'](20\d\d)["']/)?.[1];
    const month = tag.match(/data-month=["'](\d\d?)["']/)?.[1];
    if (year && month && /data-zone=["']day["']/.test(tag)) months.add(year + '-' + pad(month));
  }
  if (!months.has(c.first.slice(0,7))) return;
  if (!months.has(c.last.slice(0,7))) c.incomplete = true;
  const blocks = html.split(/<div\b[^>]*class=["']performances_box\b[^"']*["'][^>]*>/i);
  const price = blocks.shift().match(/class=["']day_price["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
  const standard = hanjoTime(plain(price));
  for (const block of blocks) {
    const head = block.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    if (!head) { c.incomplete = true; continue; }
    const day = plain(block.slice(0,head.index)).replace(/\s+/g,'').match(/^昼(\d\d?)月(\d\d?)日\(([日月火水木金土])(?:[・祝休]+)?\)/);
    if (!day) continue;
    const month = [...months].find(s => s.slice(-2) === pad(day[1]));
    if (!month) continue;
    const date = month + '-' + pad(day[2]);
    if (!c.accept(date,day[3])) continue;
    const detail = plain(block.slice(head.index).split(/<\/div>|<footer\b/i)[0]);
    const name = plain(head[1]), regular = /^昼席\s*:\s*番組案内$/.test(name);
    if (!name || inactive.test(detail)) continue;
    // The ordinary matinee time does not apply to special performances. "頃終演" is approximate.
    const start = hanjoTime(detail) || (regular && !/開演/.test(detail) ? standard : null);
    c.add(date, regular ? '落語・昼席' : title(name,'落語公演'), start, '開演');
  }
}

function cerezo(c, html) {
  const section = html.search(/>\s*SCHEDULE\s*\/\s*RESULT\s*</i);
  if (section < 0) return;
  const blocks = html.slice(section).split(/<header\b[^>]*>/i).slice(1);
  for (const block of blocks) {
    const header = plain(block.split(/<\/header>/i)[0]);
    const venue = header.match(/^HOME\s+(YANMAR HANASAKA STADIUM|ヤンマースタジアム長居|ヨドコウ桜スタジアム)(?:\s|$)/)?.[1];
    if (!venue) continue;
    // The match ID includes the full date. Cross-check with the displayed day and weekday.
    const link = block.match(/\shref=["'](?:https:\/\/www\.cerezo\.jp)?\/matches\/result\/((20\d\d)(\d\d)(\d\d)(?:\d\d)?)\/["']/i);
    const text = plain(block.slice(0, link?.index));
    const day = text.match(/(?:^|\s)(\d\d?)\.(\d\d?)\s*([日月火水木金土])(?:\s+|$)(\d\d?:\d\d)?/);
    if (!link || !day || pad(day[1]) !== link[3] || pad(day[2]) !== link[4]) {
      if (!inactive.test(text)) c.incomplete = true;
      continue;
    }
    const date = [link[2],link[3],link[4]].join('-');
    if (!c.accept(date,day[3]) || inactive.test(text)) continue;
    // Past results have a score instead of the bare dash between teams.
    const opponent = text.match(/セレッソ大阪\s+(?:-|VS)\s+([\p{L}\p{N}・.]{2,24})(?=\s|$)/u)?.[1];
    if (!opponent) continue;
    c.add(date, 'セレッソ大阪 vs ' + opponent, day[4], '試合開始', venue, CEREZO + 'result/' + link[1] + '/');
  }
}

async function collectStages({now = Date.now(), fetcher = globalThis.fetch, timeout = 5000} = {}) {
  const first = civil(+now), last = civil(+now + 6 * DAY);
  const months = [...new Set([first.slice(0,7), last.slice(0,7)])];
  const pages = [...months.map(m => ['Music Club JANUS', JANUS + m + '/', janus, m]),
    ['天満天神繁昌亭', HANJO, hanjo], ['セレッソ大阪（ホーム戦）', CEREZO, cerezo]];
  const signal = AbortSignal.timeout(timeout);
  const results = await Promise.all(pages.map(async ([venue,url,parse,month]) => {
    const rows = new Map();
    const c = {
      first, last, seen:false, incomplete:false,
      accept(date, weekday) {
        const dt = new Date(date + 'T00:00:00Z'), w = dt.getUTCDay();
        if (![jp[w], en[w]].includes(weekday) || dt.toISOString().slice(0,10) !== date) {
          if (date >= first && date <= last) c.incomplete = true;
          return false;
        }
        c.seen = true;
        return date >= first && date <= last;
      },
      add(date, name, value, label, place = venue, link = url) {
        const start = clock(value), at = start ? Date.parse(date + 'T' + start + ':00+09:00') : null;
        rows.set(JSON.stringify([date,name,start,place]), {venue:place,name,url:link,kind:'event',date,
          start,end:null,time:start,at,what:start ? label : '時刻未確認'});
      }
    };
    let state;
    try {
      parse(c, await readPage(url,fetcher,signal), month);
      state = !c.seen || c.incomplete ? 'unconfirmed' : rows.size ? 'ok' : 'empty';
    } catch { state = 'error'; }
    return {rows:[...rows.values()],source:{venue,url,state,count:rows.size}};
  }));
  const rows = results.flatMap(r => r.rows).sort((a,b) => a.date.localeCompare(b.date) ||
    (a.at ?? Infinity) - (b.at ?? Infinity) || a.venue.localeCompare(b.venue,'ja'));
  return {rows,sources:results.map(r => r.source)};
}
module.exports = {collectStages};
