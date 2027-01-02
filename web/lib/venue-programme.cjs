'use strict';
// Public, venue-published programmes. A published closing time is never a crew release time.
// No rides, chat content, client-provided URLs or external packages.
const DAY = 86400000, JST = 9 * 3600000;
const datestr = ms => new Date(ms + JST).toISOString().slice(0, 10);
const pad = n => String(+n).padStart(2, '0');
const wall = (date, time) => Date.parse(date + 'T' + time + ':00+09:00');
const dateOf = (y, m, d) => {
  const s = [y, pad(m), pad(d)].join('-'), t = wall(s, '00:00');
  return Number.isFinite(t) && datestr(t) === s ? s : null;
};
const clock = value => value && /^([01]?\d|2[0-3]):[0-5]\d$/.test(value) ?
  value.padStart(5,'0') : null;
const inactive = /中止|非公開|延期|取りやめ|見合わせ|振替前|開催見送り|休演/;
const cancelled = /(?:開催|公演|上演|イベント|催事)(?:を|は|の|が)?(?:中止|延期|取りやめ|見合わせ)|(?:中止|延期)のお知らせ/;
const maxBytes = 1600000;
function page(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template|noscript|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
}
function plain(s) {
  return String(s || '').replace(/<[^<>]*>/g, ' ').replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0*39;/g, "'")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, v) => {
      const n = +('0' + v);
      return n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
    }).normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .replace(/\s+/g, ' ').replace(/(\d)\s*:\s*(?=\d)/g, '$1:')
    .replace(/(\d)\s*([年月日])\s*(?=\d|\()/g,'$1$2').trim();
}
function usable(title) {
  return title && title.length <= 120 &&
    !/https?:|@|[<>]|\d{8}|\d{2,4}-\d{2,4}-\d{4}|問い合わせ|休館|設備点検/.test(title) &&
    !inactive.test(title);
}
function links(html, base, path) {
  const result = [];
  for (const m of html.matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"'<>]+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi)) {
    try {
      const u = new URL(m[1], base);
      if (u.origin === new URL(base).origin && !u.username && !u.password && path.test(u.pathname))
        result.push({url:u.origin + u.pathname, title:plain(m[2]), i:m.index});
    } catch { /* An invalid link does not validate an event. */ }
  }
  return result;
}
const media = [
  ['ホテルニューオータニ大阪', 'https://www.newotani.co.jp/osaka/event/', hotel],
  ['リーガロイヤルホテル大阪', 'https://www.rihga.co.jp/osaka/event/', hotel],
  ['インテックス大阪', 'https://www.intex-osaka.com/jp/', intex],
  ['グランキューブ大阪', 'https://www.gco.co.jp/event/', cube],
  ['フェスティバルホール', 'https://www.festivalhall.jp/events/calendar/', festival]
];
// The Osaka hotel renders its links from public JSON. Read only the event card markup,
// never execute scripts, and never mistake the website's publication window for a show.
function rihgaIndex(source, now) {
  const cards = [];
  for (const m of source.matchAll(/<script\b[^>]*\btype=["']application\/json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    if (!m[1].includes('media_objects') || m[1].length > 250000) continue;
    let items;
    try { items = JSON.parse(m[1]).media_objects; } catch { continue; }
    if (!Array.isArray(items)) continue;
    for (const item of items.slice(0,50)) {
      if (!Array.isArray(item?.text_contents) || item.is_edit_preview_page === true) continue;
      if (item.publish_period) {
        const period = [...plain(item.publish_period).matchAll(/(20\d\d)年(\d\d?)月(\d\d?)日(?:\(.{1,5}?\))?\s*(\d\d?:\d\d)/g)]
          .map(p=>wall(dateOf(p[1],p[2],p[3]), clock(p[4])));
        if (period.length !== 2 || !(period[0]<=now && now<period[1])) continue;
      }
      for (const part of item.text_contents) {
        if (typeof part === 'string' && part.includes('/osaka/event/')) cards.push(page(part));
      }
    }
  }
  return cards.join(' ');
}
async function bounded(url, fetcher, signal, now) {
  const r = await fetcher(url, {signal, redirect:'error', credentials:'omit',
    headers:{Accept:'text/html,application/xhtml+xml'}});
  const type = r.headers?.get('content-type') || '';
  if (!r.ok || (type && !/text\/html|application\/xhtml\+xml/i.test(type)) ||
      Number(r.headers?.get('content-length')) > maxBytes) throw Error('venue unavailable');
  let body = '';
  if (r.body?.getReader) {
    const reader = r.body.getReader(), decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if ((size += value.byteLength) > maxBytes) {
        await reader.cancel();
        throw Error('response too large');
      }
      body += decoder.decode(value, {stream:true});
    }
    body += decoder.decode();
  } else body = await r.text();
  if (!body || body.length > maxBytes) throw Error('bad response');
  return page(body) + (url === 'https://www.rihga.co.jp/osaka/event/' ? rihgaIndex(body,now) : '');
}
async function collectVenues({now = Date.now(), fetcher = globalThis.fetch, days = 7, timeout = 11000} = {}) {
  const first = datestr(now), last = datestr(now + (Math.max(1, Math.min(31, Math.trunc(days))) - 1) * DAY);
  const signal = AbortSignal.timeout(timeout);
  const results = await Promise.all(media.map(async ([venue, url, read]) => {
    const rows = new Map(), kind = read === hotel ? 'hotel' : 'event';
    const c = {
      first, last, venue, url, incomplete:false, failed:false, seen:false,
      async get(href, optional=false) {
        try {
          const limit = read === intex && !optional ? AbortSignal.any([signal,AbortSignal.timeout(7200)]) : signal;
          return await bounded(href, fetcher, limit, now);
        }
        catch { if(!optional)c.failed = true; return ''; }
      },
      add(name, date, start, end, link, label = '開始') {
        if (!date || !usable(name) || (start && !clock(start)) || (end && !clock(end))) {
          c.incomplete = true;
          return;
        }
        c.seen = true;
        if (date < first || date > last) return;
        start = clock(start);
        end = clock(end);
        if (end && start && end <= start) {
          c.incomplete = true;
          end = null; // No implicit midnight rollover.
        }
        if (end && wall(date, end) <= now) return;
        const ending = end && (!start || wall(date, start) <= now);
        const time = ending ? end : start;
        const what = ending ? '終了' : start ? label : '時刻未確認';
        const at = time ? wall(date, time) : null;
        const key = JSON.stringify([name, date, start, end]);
        rows.set(key, {venue, kind, name, date, start, end, time, at, what, url:link});
      }
    };
    try { await read(c); } catch { c.failed = true; }
    const count = rows.size;
    const state = c.failed && count ? 'unconfirmed' : c.failed ? 'error' : c.incomplete || !c.seen ? 'unconfirmed' : count ? 'ok' : 'empty';
    return {rows:[...rows.values()], source:{venue, url, state, count}};
  }));
  const rows = results.flatMap(r => r.rows).sort((a, b) => a.date.localeCompare(b.date) ||
    (a.at ?? Infinity) - (b.at ?? Infinity) || a.venue.localeCompare(b.venue));
  return {rows, sources:results.map(r => r.source)};
}

// Explicit dates only. Do not expand booking periods or infer one show per day of a hotel stay.
function hotelDates(value) {
  const m = value.match(/^(20\d\d)[年/.](\d\d?)[月/.](\d\d?)日?/);
  if (!m) return [];
  const result = [dateOf(m[1], m[2], m[3])];
  let month = m[2], tail = value.slice(m[0].length).replace(/\([^)]{1,10}\)/g, '').replace(/\s/g, '');
  while (tail) {
    const next = tail.match(/^[・、,](?:(\d\d?)[月/.])?(\d\d?)日?/);
    if (!next) return [];
    month = next[1] || month;
    result.push(dateOf(m[1], month, next[2]));
    tail = tail.slice(next[0].length);
  }
  return result.every(Boolean) ? result : [];
}
function hotelDetail(c, html, link) {
  const name = plain(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
    html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]).split(/[|｜]/)[0].trim();
  const s = plain(html);
  if (inactive.test(name) || cancelled.test(s)) {
    c.incomplete = true;
    return;
  }
  const dateField = s.match(/(?:開催日(?:時)?|開催期間|開催年月日)\s*:?\s*(20\d\d[年/.][\d月日/.,、・年月()土火木水金日祝振休元\s〜~\-]{2,90})/);
  const firstDate = dateField?.[1].match(/^(20\d\d)[年/.](\d\d?)[月/.](\d\d?)/);
  if (firstDate && dateOf(firstDate[1],firstDate[2],firstDate[3]) > c.last) { c.seen = true; return; }
  const dates = dateField ? hotelDates(dateField[1].trim().replace(/\s*([年/月.])\s*/g, '$1')) : [];
  if (!dates.length || !usable(name)) { c.incomplete = true; return; }
  // Only the event's labelled time field, never the phone desk, check-in, entry cutoff or ticket sale.
  const field = s.slice(dateField.index + dateField[0].length).slice(0, 1100).split(/お問い合わせ|ご予約|開催日|開催期間/)[0]
    .match(/(?:^|\s)(?:開催)?時間\s*:?\s*(.{1,300}?)(?=\s*(?:会場|料金|お問い合わ|ご予約|場所|出演|定員|※[^0-9]|$))/);
  if (!field) {
    for (const d of dates) c.add(name,d,null,null,link);
    return;
  }
  const z = field[1].replace(/\([^)]*\)/g,' ')
    .replace(/(?:受付(?:時間)?|開場|最終入場)\s*:?\s*\d\d?:\d\d(?:\s*[~〜-]\s*(?:\d\d?:\d\d)?)?/g,' ');
  if (/予約|申込|電話|発売|販売|問合|チェックイン|最終受付|休憩|中止|延期|\d+月\d+日|\d+日(?:のみ|は|\s)/.test(z)) {
    c.incomplete = true;
    for (const d of dates) c.add(name,d,null,null,link);
    return;
  }
  const explicitEnd = z.match(/(?:終演|終了)(?:予定)?\s*:?\s*(\d\d?:\d\d)/);
  if (explicitEnd) {
    // Do not turn an end-only notification into a start or apply one ending to several shows.
    const starts = [...z.matchAll(/(?:ショー|ステージ|開演|開始)\s*:?\s*(\d\d?:\d\d)/g)];
    if (starts.length > 1 || z.slice(explicitEnd.index + explicitEnd[0].length).includes(':')) {
      c.incomplete = true;
      return;
    }
    for (const d of dates) c.add(name,d,starts[0]?.[1],explicitEnd[1],link,/開演|ショー|ステージ/.test(z) ? '開演' : '開始');
    return;
  }
  // A published show time is more useful than dinner service. Never infer a finish from a seat duration.
  const hasShow = /(?:ショー|開演|ステージ)\s*:?\s*\d\d?:\d\d/.test(z);
  const slots = hasShow ?
    /(?:ショー|開演|ステージ)\s*:?\s*(\d\d?:\d\d)(?:\s*[~〜\-]\s*(\d\d?:\d\d))?/g :
    /(?<![\d:])(\d\d?:\d\d)(?:\s*[~〜\-]\s*(\d\d?:\d\d))?/g;
  const times = [...z.matchAll(slots)];
  for (const d of dates) {
    if (!times.length || /終演|終了|まで|頃|翌|未定/.test(z))
      c.add(name,d,null,null,link);
    else for (const [, start, end] of times.slice(0, 6))
      c.add(name,d,start,end,link,hasShow ? '開演' : '開始');
  }
}
async function hotel(c) {
  const index = await c.get(c.url);
  const refs = new Set(), withdrawn = new Set();
  for (const a of links(index, c.url, /^\/osaka\/event\/[a-z0-9_-]+\/?$/i)) {
    if (inactive.test(a.title)) withdrawn.add(a.url);
    else if (!/商品券|クーポン|予約期間|販売期間|有効期間|バス運行|宿泊プラン|大阪城公園\s*梅林|開業\d+周年記念企画$/.test(a.title))
      refs.add(a.url);
  }
  for (const url of withdrawn) refs.delete(url);
  if (refs.size > 6 || (!refs.size && !/現在.{0,10}イベントはありません/.test(plain(index)))) c.incomplete = true;
  else if (!refs.size && index) c.seen = true;
  await Promise.all([...refs].slice(0, 6).map(async link => {
    const html = await c.get(link);
    if (html) hotelDetail(c,html,link);
  }));
}

// The static home page contains the featured event's hours. The search page's calendar
// checkboxes are not evidence for an event time, and a blank dynamic list is not "none".
async function intex(c) {
  // Independent monthly calendar for this venue. Do not follow listings' outgoing links.
  const regional = 'https://www.cosmosquare-djc.jp/eventinfo/';
  const [html, schedule] = await Promise.all([c.get(c.url),c.get(regional, true)]);
  const parts = html.split(/<h3\b[^>]*>/i);
  for (let j=1; j<Math.min(100,parts.length); j++) {
    const part = parts[j];
    const [h, body] = part.split(/<\/h3\s*>/i);
    const name = plain(h), s = plain(body);
    // Calendar badges directly before this event's heading. Never borrow dates from an earlier card.
    const header = plain(parts[j-1].slice(-1400)).match(/(?:20\d\d\s*\d\d?\/\d\d?\s*[A-Z]{3}\.?(?:\s*[-~〜]?\s*)){1,2}$/i)?.[0] || '';
    const dates = [...header.matchAll(/(20\d\d)\s*(\d\d?)\/(\d\d?)\s*([A-Z]{3})/gi)].map(m=>{
      const d = dateOf(m[1],m[2],m[3]);
      if (!d || ['SUN','MON','TUE','WED','THU','FRI','SAT'][new Date(d).getUTCDay()] !== m[4].toUpperCase()) return null;
      return d;
    });
    if (dates.length && dates.every(Boolean) && (dates[0]>c.last || dates.at(-1)<c.first)) {
      c.seen = true;
      continue;
    }
    const hours = s.match(/開催時間\s*:?\s*(.{1,460}?)(?=※|料金|ホームページ|入場料|お問い合わせ|$)/)?.[1];
    if (!hours || !usable(name)) continue;
    if (inactive.test(hours) || cancelled.test(s)) { c.incomplete = true; continue; }
    let parsed = false;
    for (const m of hours.matchAll(/(20\d\d)\s*[年/.]\s*(\d\d?)\s*[月/.]\s*(\d\d?)日?\s*(?:\([^)]{1,12}\))?\s*(\d\d?:\d\d)\s*[~〜\-]\s*(\d\d?:\d\d)/g)) {
      c.add(name, dateOf(m[1],m[2],m[3]), m[4], m[5], c.url);
      parsed = true;
    }
    if (!parsed && dates.length === 1 && dates[0]) {
      const slot = hours.match(/^(\d\d?:\d\d)\s*[-~〜]\s*(\d\d?:\d\d)(?!\d)/);
      if (slot) c.add(name,dates[0],slot[1],slot[2],c.url);
      else c.add(name,dates[0],null,null,c.url);
    } else if (!parsed) c.incomplete = true;
  }
  // Only use the council fallback if the primary page did not load. A removed,
  // postponed or cancelled event on a working venue page must not come back.
  if (!html && schedule) council(c, schedule, regional);
  // Only selected listings, never evidence that the entire venue is closed.
  if (!c.seen) c.incomplete = true;
}

function council(c, html, link) {
  // Only the Intex table. ATC and hotel tables on this page are independent.
  for (const block of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    const period = plain(block[1].match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i)?.[1] || '')
      .replace(/\s/g,'').match(/^インテックス大阪(20\d\d)年(\d{1,2})月(?:[~〜-](?:(20\d\d)年)?(\d{1,2})月)?分?予定表$/);
    if(!period)continue;
    const y=+period[1], m=+period[2], last=+(period[4]||m);
    const endYear=+(period[3]||(last<m?y+1:y));
    if (!dateOf(y,m,1)||!dateOf(endYear,last,1)||!([0,1].includes(12*(endYear-y)+last-m)))continue;
    let activeMonth=m;
    for (const row of block[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const fields=Array.from(row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),a=>plain(a[1]));
      if(fields.length<3)continue;
      const [title,span,when]=fields;
      const match=span.replace(/\s/g,'').match(/^(?:(\d{1,2})月)?(\d{1,2})日\(([日月火水木金土])(?:[・祝休]*)\)(?:[~〜-](?:(\d{1,2})月)?(\d{1,2})日\(([日月火水木金土])(?:[・祝休]*)\))?$/);
      if (!match)continue;
      const a=+(match[1]||activeMonth), b=+(match[4]||a);
      if(![m,last].includes(a)||![m,last].includes(b))continue;
      activeMonth=b;
      if(!usable(title)||inactive.test(fields.join(''))||/一般非公開|関係者限定|招待者のみ/.test(fields.join('')))continue;
      const start=dateOf(a===m?y:endYear,a,match[2]),end=dateOf(b===m?y:endYear,b,match[5]||match[2]);
      if(!start||!end||end<start||wall(end,'00:00')-wall(start,'00:00')>14*DAY)continue;
      const weekday=d=>'日月火水木金土'[new Date(d).getUTCDay()];
      if(weekday(start)!==match[3]||weekday(end)!==(match[6]||match[3]))continue;
      const hours=when.replace(/\s/g,'').match(/^(\d{1,2}:\d\d)[~〜-](\d{1,2}:\d\d)(?:\(最終日は(\d{1,2}:\d\d)まで\))?$/);
      for(let t=wall(start,'00:00');t<=wall(end,'00:00');t+=DAY){
        const d=datestr(t);
        c.add(title,d,hours?.[1]||null,hours?.[d===end&&hours[3]?3:2]||null,link);
      }
    }
  }
}

function months(c) {
  const list = new Set();
  for (let d=wall(c.first,'00:00'); d<=wall(c.last,'00:00'); d+=DAY) list.add(datestr(d).slice(0,7));
  return [...list];
}
async function cube(c) {
  await Promise.all(months(c).map(async (month, i) => {
    const suffix = i ? '?date=' + month.replace('-', '') : '';
    const [y, m] = month.split('-');
    for (let p = 1; p <= 4; p++) {
      const link = c.url + (p === 1 ? '' : 'page/' + p + '/') + suffix;
      const html = await c.get(link);
      if (!html) return;
      const s = plain(html);
      const header = s.match(/開催月.{0,45}?(20\d\d)年\s*(\d\d?)月/);
      if (!header || header[1] !== y || +header[2] !== +m) { c.incomplete = true; return; }
      const entries = s.replace(/[−–―]/g, '-').split(/開催日\s*/);
      if (entries.length < 2) {
        if (/催事はございません|イベントはありません/.test(s)) c.seen = true;
        else c.incomplete = true;
        return;
      }
      let stop = false;
      for (let n = 1; n < entries.length; n++) {
        const date = entries[n].match(/^(\d\d?)\s*\/\s*(\d\d?)\s*[A-Z]{3}\s*-?\s*(?:(\d\d?)\s*\/\s*(\d\d?)\s*[A-Z]{3}\s*-?)?\s*参加対象\s*/i);
        if (!date || +date[1] !== +m) { c.incomplete = true; continue; }
        const begin = dateOf(y,m,date[2]);
        const end = date[3] ? dateOf(y,date[3],date[4]) : begin;
        if (!begin || !end || begin > end || (date[3] && +date[3] !== +m)) { c.incomplete = true; continue; }
        c.seen = true;
        if (begin > c.last) { stop = true; continue; }
        if (!entries[n].slice(date[0].length).startsWith('一般向け')) continue;
        const title = entries[n-1].slice(-200).match(/(?:コンサート|イベント|会議・その他|展示会|講演会|学会)\s+(.{1,120})$/)?.[1]?.trim();
        if (!usable(title)) { c.incomplete = true; continue; }
        // Telephone hours belong to the organizer. Only the date is advertised by this calendar.
        for (let day = wall(begin,'00:00'); day <= wall(end,'00:00'); day += DAY)
          c.add(title, datestr(day), null, null, link);
      }
      if (stop || !html.includes('/event/page/' + (p+1) + '/')) return;
      if (p === 4) c.incomplete = true;
    }
  }));
}
async function festival(c) {
  await Promise.all(months(c).map(async month => {
    const [y,m] = month.split('-'), link = c.url + y + '/' + m + '/';
    const html = await c.get(link);
    if (!html) return;
    if (!plain(html).includes(y+'年'+(+m)+'月') && !plain(html).includes(y+'年'+m+'月')) {
      c.incomplete = true;
      return;
    }
    for (const td of html.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td\s*>/gi)) {
      const cell = td[1], day = plain(cell).match(/^(\d\d?)(?!\d)/)?.[1];
      if (!day) continue;
      const shows = links(cell,link,/^\/events\/\d+\/?$/);
      if (/開演/.test(cell) && !shows.length) c.incomplete = true;
      for (let i=0;i<shows.length;i++) {
        const x = shows[i], chunk = plain(cell.slice(x.i,shows[i+1]?.i));
        if (!usable(x.title) || inactive.test(chunk)) { c.incomplete = true; continue; }
        const start = chunk.match(/開演\s*[/:]?\s*(\d\d?:\d\d)/)?.[1];
        const end = chunk.match(/終演(?:予定)?\s*[/:]?\s*(\d\d?:\d\d)/)?.[1];
        c.add(x.title.replace(/\s*開演\s*[/:].*$/, ''),dateOf(y,m,day),start,end,x.url,'開演');
      }
    }
  }));
}
module.exports = {collectVenues};
