'use strict';

// Read the public calendar embeds on the company site. Never follow a URL
// supplied by an event, a browser request or an individual calendar owner.
const SITE = 'https://onetoone-jp.com/schedule.php';
const DAY = 86400000, JST = 9 * 3600000;
const dateOf = ms => new Date(ms + JST).toISOString().slice(0, 10);
const timeOf = ms => new Date(ms + JST).toISOString().slice(11, 16);
const dayOf = ms => Math.floor((ms + JST) / DAY) * DAY - JST;
const pad = n => String(n).padStart(2, '0');
const EXPECTED = 5; // public group calendars, excluding holidays and personal accounts

function calendars(html) {
  const found = new Set();
  const page = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  for (const tag of page.matchAll(/<iframe\b[^>]*?\ssrc\s*=\s*["']([^"'<>]+)["']/gi)) {
    let u;
    try { u = new URL(tag[1].replace(/&(?:amp|#38|#x26);/gi, '&'), SITE); }
    catch { continue; }
    if (!['https://www.google.com','https://calendar.google.com'].includes(u.origin) ||
        u.pathname !== '/calendar/embed' || u.username || u.password) continue;
    for (const id of u.searchParams.getAll('src')) {
      if (/^[a-z0-9_-]{3,100}@group\.calendar\.google\.com$/i.test(id))
        found.add('https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics');
    }
  }
  return [...found];
}

async function fetchText(fetcher, url, signal, limit) {
  const res = await fetcher(url, {signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'});
  if (!res.ok || Number(res.headers?.get('content-length')) > limit) throw Error('unavailable');
  if (!res.body?.getReader) {
    const body = await res.text();
    if (body.length > limit) throw Error('oversize');
    return body;
  }
  const reader = res.body.getReader(), decoder = new TextDecoder('utf-8', {fatal:true});
  let size = 0, body = '';
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > limit) {
      await reader.cancel();
      throw Error('oversize');
    }
    body += decoder.decode(value, {stream:true});
  }
  return body + decoder.decode();
}

// Only the following public fields are read. Do not retain calendar IDs,
// staff instructions, contacts, addresses, organisers or attendees.
function field(block, key) {
  const m = block.match(new RegExp('^' + key + '(?:;[^:\\r\\n]*)?:(.*)$', 'mi'));
  return (m?.[1] || '').replace(/\\[nN]|<br\b[^>]*>|<\/(?:p|div)>/gi, '\n')
    .replace(/<[^>]*>/g, '').replace(/\\([,;\\])/g, '$1').replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&').normalize('NFKC').replace(/[ \t]+/g, ' ').trim();
}
function dateField(block, key) {
  const m = block.match(new RegExp('^' + key +
    '((?:;[^:\\r\\n]*)?):(\\d{4})(\\d\\d)(\\d\\d)(?:T(\\d\\d)(\\d\\d)(\\d\\d)(Z)?)?$', 'mi'));
  if (!m || (/TZID=/i.test(m[1]) && !/TZID=Asia\/Tokyo(?:;|$)/i.test(m[1]))) return null;
  const date = m[2] + '-' + m[3] + '-' + m[4];
  const timed = !!m[5], clock = timed ? m[5] + ':' + m[6] + ':' + m[7] : '00:00:00';
  const at = Date.parse(date + 'T' + clock + (m[8] ? 'Z' : '+09:00'));
  if (!Number.isFinite(at) || dateOf(at - (m[8] ? JST : 0)) !== date) return null;
  return {at, timed};
}

// Match the existing Osaka service area and the existing large-venue rule
// for dismantling. A generic name like "Zepp" alone cannot identify Osaka.
const area = /大阪市|堺市|豊中市|吹田市|守口市|門真市|大東市|東大阪市|八尾市|松原市|摂津市/;
const large = /大阪城ホール|なんば(?:hatch|ハッチ)|オリックス劇場|京セラドーム|大阪ドーム|asueアリーナ|アスエアリーナ|大阪市中央体育館|丸善インテックアリーナ|インテックス大阪|万博記念公園|ヤンマースタジアム|ヨドコウ桜|パナソニックスタジアム|エディオンアリーナ大阪|大阪府立体育会館|舞洲アリーナ|東和薬品|ractab|花園ラグビー|グランキューブ大阪|大阪国際会議場|zepp(?:osaka|namba|なんば)|フェスティバルホール/i;
const privateText = /@|https?:|[<>]|\d{8}|\d{2,4}[-ー]\d{2,4}[-ー]\d{4}|連絡先|担当者|住所|電話|受付番号|スタッフ氏名|〒/i;
const loading = /搬入|設営|仕込/;
const removing = /搬出|撤去|バラシ|ばらし|解体/;
const showing = /公演|本番/;
function roleName(label) {
  if (loading.test(label)) return 'load';
  if (removing.test(label)) return 'remove';
  if (showing.test(label)) return 'show';
}

// Day-only dates belong to the event's civil span, even over New Year.
// Match against real dates to avoid normalising an invalid date into March.
function roleDates(text, first, last) {
  const dates = new Set();
  let prev = null, pos = 0;
  for (const m of text.matchAll(/(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*日|(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/g)) {
    const month = m[1] || m[3], day = m[2] || m[4];
    const matches = [];
    for (let d = first; d <= last; d += DAY) {
      const s = dateOf(d);
      if ((!month || +s.slice(5, 7) === +month) && +s.slice(8) === +day) matches.push(d);
    }
    if (matches.length !== 1) return null;
    const at = matches[0];
    if (prev !== null && /[~〜-]/.test(text.slice(pos, m.index))) {
      if (prev > at) return null;
      for (let d = prev; d < at; d += DAY) dates.add(d);
    }
    dates.add(at);
    prev = at;
    pos = m.index + m[0].length;
  }
  return dates;
}

function classify(desc, title, first, last, start, end) {
  const dated = {load:new Map(), remove:new Map(), show:new Map()};
  const lines = desc.replace(/([^\n])\s*(?=(?:公演日|本番日|搬入日|搬出日|設営日|撤去日|バラシ日)\s*:)/g, '$1\n');
  let doubtful = false;
  for (const line of lines.split('\n')) {
    const m = line.trim().match(/^[◆○●・※■\s]*(搬入|搬出|設営|仕込|撤去|解体|バラシ|ばらし|公演|本番)(?:日|日時)?\s*[: ]\s*(.+)$/);
    const old = !m && line.trim().match(/^(.{1,50}日(?:\s*\([月火水木金土日祝・]+\))?)\s*:\s*(搬入|搬出|設営|撤去|バラシ|公演|本番)日?$/);
    if (!m && !old) continue;
    const kind = roleName(m ? m[1] : old[2]);
    const value = m ? m[2] : old[1];
    const dates = roleDates(value, first, last);
    if (dates && !dates.size && first === last && /^\d\d?:[0-5]\d/.test(value)) dates.add(first);
    if (!dates?.size) { doubtful = true; continue; }
    const range = dates.size === 1 && !/公演|開演|終演|集合|受付|休憩|未定|予定変更/.test(value) &&
      value.match(/(?:^|\D)([01]?\d|2[0-3]):([0-5]\d)\s*[~〜-]\s*([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    for (const date of dates) {
      const unique = !dated[kind].has(date);
      dated[kind].set(date, unique && range ?
        [pad(range[1]) + ':' + range[2], pad(range[3]) + ':' + range[4]] : [null, null]);
    }
  }
  // A calendar timestamp on its own can be the performance time. Only attach
  // it to a job explicitly named in the title, never to a final-show estimate.
  const empty = !dated.load.size && !dated.remove.size && !dated.show.size;
  if (empty && !doubtful && loading.test(title) !== removing.test(title) && !showing.test(title)) {
    const kind = loading.test(title) ? 'load' : 'remove';
    if (first === last || (start.timed && end?.timed && end.at - start.at < DAY)) {
      dated[kind].set(first, [start.timed ? timeOf(start.at) : null, end?.timed ? timeOf(end.at) : null]);
    }
  }
  const denied = /(?:搬出|撤去|バラシ|ばらし)(?:作業)?[は:\s]*(?:なし|無し|ありません|未定|中止)/.test(desc + '\n' + title);
  const target = [];
  for (const [date, times] of dated.load) target.push({date, times, kind:'hanyu', what:'搬入'});
  if (!denied) {
    for (const [date, times] of dated.remove) target.push({date, times, kind:'barashi', what:'搬出'});
    if (!dated.remove.size && dated.show.size && !doubtful) {
      target.push({date:Math.max(...dated.show.keys()), times:[null, null], kind:'barashi', what:'搬出候補（公演最終日）'});
    }
  }
  return {target, doubtful:doubtful || (!target.length && !denied)};
}

function parseCrew(body, now, days = 7) {
  if (!/^BEGIN:VCALENDAR\s*$/mi.test(body) || !/END:VCALENDAR\s*$/i.test(body))
    throw Error('unrecognised response');
  const today = dayOf(now), through = today + (Math.min(7, Math.max(1, Math.floor(days) || 1)) - 1) * DAY;
  const rows = [];
  let odd = false, found = false, current = false;
  // Discard historical entries before unpacking titles and descriptions.
  let cursor = 0;
  for (;;) {
    const i = body.indexOf('BEGIN:VEVENT', cursor);
    if (i < 0) break;
    const j = body.indexOf('END:VEVENT', i);
    if (j < 0) throw Error('truncated calendar');
    cursor = j + 10;
    found = true;
    if (j - i > 65536) { odd = true; continue; }
    const block = body.slice(i, j).replace(/\r?\n[ \t]/g, '');
    if (block.indexOf('BEGIN:VEVENT', 1) >= 0) throw Error('malformed calendar');
    if (/^(?:STATUS:CANCELLED|CLASS:(?:CONFIDENTIAL|PRIVATE))\s*$/mi.test(block)) continue;
    const start = dateField(block, 'DTSTART'), end = dateField(block, 'DTEND');
    if (!start || (!end && /^DTEND[;:]/mi.test(block)) || (end && end.at <= start.at)) {
      odd = true; continue;
    }
    const first = dayOf(start.at), last = end ? dayOf(end.at - 1) : first;
    if (last < today) continue;
    current = true;
    if (first > through) continue;
    const location = field(block, 'LOCATION');
    const venue = location.split(/[,、]/)[0].trim();
    if (!venue || venue.length > 60 || privateText.test(venue)) { odd = true; continue; }
    const big = large.test(venue.replace(/\s+/g, ''));
    if ((!big && !area.test(location)) || /兵庫県|京都府|神戸市|京都市|奈良県|和歌山県|滋賀県|東京都/.test(location)) continue;
    if (last - first > 62 * DAY || /^(?:RRULE|EXDATE|RDATE)[;:]/mi.test(block)) {
      odd = true; continue;
    }
    const name = field(block, 'SUMMARY'), desc = field(block, 'DESCRIPTION');
    if (/公演中止|開催中止|非公開|公演延期|振替前|公演見合わせ/.test(desc) ||
        /中止|延期|非公開|振替前|見合わせ/.test(name)) continue;
    if (!name || name.length > 120 || privateText.test(name) || name.includes('\n')) {
      odd = true; continue;
    }
    const {target, doubtful} = classify(desc, name, first, last, start, end);
    odd ||= doubtful;
    for (const item of target) {
      if (item.date < today || item.date > through || (!big && item.what.includes('候補'))) continue;
      const date = dateOf(item.date), [time, until] = item.times;
      rows.push({venue, name, date, kind:item.kind, what:item.what, url:SITE, start:time, end:until,
        time, at:time ? Date.parse(date + 'T' + time + ':00+09:00') : null});
    }
  }
  return {rows, uncertain:odd || (found && !current)};
}

async function collectCrew({now = Date.now(), fetcher = globalThis.fetch, days = 7, timeout = 11000, signal} = {}) {
  const deadline = AbortSignal.timeout(Math.min(timeout, 11000));
  signal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const source = {venue:'ワントゥワン', url:SITE, state:'error', count:0};
  const result = {rows:[], sources:[source]};
  let pages;
  try {
    const html = await fetchText(fetcher, SITE, signal, 1200000);
    pages = calendars(html);
  } catch { return result; }
  if (!pages.length || pages.length > 10) { source.state = 'unconfirmed'; return result; }
  const collected = await Promise.allSettled(pages.map(async url =>
    parseCrew(await fetchText(fetcher, url, signal, 14000000), now, days)));
  let successes = 0, uncertain = pages.length < EXPECTED;
  const unique = new Map();
  for (const item of collected) {
    if (item.status !== 'fulfilled') { uncertain = true; continue; }
    successes++;
    uncertain ||= item.value.uncertain;
    for (const row of item.value.rows) {
      const key = JSON.stringify([row.date, row.venue, row.name, row.kind]);
      const prev = unique.get(key);
      if (!prev || (prev.what.includes('候補') && row.what === '搬出')) unique.set(key, row);
      else if (prev.what === row.what && (prev.start !== row.start || prev.end !== row.end)) {
        // Conflicting times on duplicate schedules cannot support an alert.
        prev.start = prev.end = prev.at = prev.time = null;
        uncertain = true;
      }
    }
  }
  result.rows = [...unique.values()].sort((a, b) => a.date.localeCompare(b.date) ||
    (a.time || '99').localeCompare(b.time || '99') || a.venue.localeCompare(b.venue, 'ja'));
  source.count = result.rows.length;
  source.state = !successes ? 'error' : uncertain ? 'unconfirmed' : source.count ? 'ok' : 'empty';
  return result;
}

module.exports = {collectCrew, parseCrew};
