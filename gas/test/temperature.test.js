/* 車の気温欄を、取得中・観測値ゼロ・欠測・通信失敗・位置変更で検証します。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '../../web/app.js'), 'utf8');
function section(start, end){ return app.slice(app.indexOf(start), app.indexOf(end, app.indexOf(start))); }
const now = Date.now();
const current = new Date(now + 9 * 3600000).toISOString().slice(0, 16);
const observation = current + ':00+09:00';
const cell = {innerHTML:''};
let om, jma, count = 0;
const cx = vm.createContext({
  setTimeout, clearTimeout, AbortController, Date, console,
  BN_OSAKA:{la:34.70, lo:135.49}, tab:'in',
  refreshDriveSky_(){}, bnPosRough_(){return false;}, esc:s=>s, wcIcon:()=>({e:'☀'}),
  document:{querySelector:()=>cell}, bnRainLine_:()=>'', async fetch(url){
    count++;
    if (url.includes('open-meteo')) {
      if (typeof om === 'function') return om(url);
      return {ok:!!om,json:async()=>om};
    }
    if (url.endsWith('latest_time.txt')) return {ok:true,text:async()=>observation};
    return {ok:!!jma,json:async()=>({'62078':{temp:jma}})};
  }
});
vm.runInContext([
  section('let bnWx =', '/* 場所を、いつ'),
  section('function bnWxUrl', '/** 走る前の'),
  section('function bannerWeatherHTML', 'function paneInNew'),
  section('let hotAmd =', 'async function loadWx()')
].join('\n'),cx);
const run = expression=>vm.runInContext(expression,cx);
function forecast(t){return {current:{temperature_2m:t,time:current}, hourly:{time:[]}};}
(async function(){
  assert.match(run('bannerWeatherHTML()'),/取得中/);
  om=forecast(0);
  await run('bnTick(true)');
  assert.match(cell.innerHTML,/0℃/); assert.match(cell.innerHTML,/大阪市の推定気温/);
  const last = count;
  await run('bnTick(false)'); assert.equal(count,last);
  om=forecast(null); jma=[-2.3,0];
  await run('bnTick(true)');
  assert.match(cell.innerHTML,/-2℃/); assert.match(cell.innerHTML,/気象台の観測値/);
  run('bnPos={la:35.8,lo:139.7}');
  om=forecast(null); jma=null;
  await run('bnTick(true)');
  assert.match(cell.innerHTML,/気温を取得できません/); assert.match(cell.innerHTML,/再取得/);
  assert.doesNotMatch(cell.innerHTML,/℃/);
  let finishOld;
  om=()=>new Promise(resolve=>{ finishOld=resolve; });
  const old=run('bnTick(true)');
  run('bnPos={la:35.9,lo:138.9}');
  om=forecast(8.4);
  await run('bnTick(true)');
  finishOld({ok:true,json:async()=>forecast(25)}); await old;
  assert.match(cell.innerHTML,/8℃/); assert.doesNotMatch(cell.innerHTML,/25℃/);
  om=null;
  await run('bnTick(true)');
  assert.match(cell.innerHTML,/前回/);
  run('bnWx.observedAt=Date.now()-120*60000');
  assert.doesNotMatch(run('bannerWeatherHTML()'),/8℃/);
  om=forecast(null); run('hotAmd=null; bnPos=null;');
  jma=[0,8];
  await run('bnTick(true)');
  assert.match(cell.innerHTML,/気温を取得できません/);
  console.log('OK 気温欄の取得・再試行・欠測・位置変更・観測時刻');
})().catch(error=>{console.error(error);process.exitCode=1;});
