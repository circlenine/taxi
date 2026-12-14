/* 日報の再読み込み・二重計上・回線断を架空の台帳で検証する。外部通信なし。 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const source = fs.readFileSync(path.join(__dirname, '../../web/app.js'), 'utf8');
const part = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const scan = { id: 'scan1', state: 'read', user_id: 'owner', work_date: '2026-12-11',
  rows_json: JSON.stringify([{ time: '20:00', dep: 20, fare: 1300, place: '架空' }]) };
let answer, statusFailure = false, timeOut = false, pendingRequests = 0, reads = 0, renders = 0;
const rides = new Map();
const ui = [];
const query = function (table) {
  let result;
  const q = {
    select(){ reads++; return q; }, order(){return q;}, limit(){return q;}, eq(){return q;},
    upsert(rows, opts){
      assert.equal(opts.ignoreDuplicates,true);
      rows.forEach(r=>{if(!rides.has(r.id)) rides.set(r.id,r);});
      result = {error:null}; return q;
    },
    update(){result={error:statusFailure ? {code:'network'} : null}; return q;},
    then(ok, fail){
      if(result) return Promise.resolve(result).then(ok,fail);
      return Promise.resolve(answer).then(ok,fail);
    }
  };
  return q;
};
const box = vm.createContext({ crypto:webcrypto, TextEncoder, Date, Promise, AbortController,
  document:{getElementById:()=>null,querySelectorAll:()=>[]}, db:{from:query}, ME:{user:{id:'owner'},profile:{is_admin:false}},
  tab:'nippo', render:()=>{renders++;}, reload:async()=>{}, ok:t=>ui.push(t), bad:t=>ui.push(t),
  setTimeout:(fn,ms)=>{if(ms===45000){pendingRequests++;return 12345;} return setTimeout(fn, timeOut?6:ms);},
  clearTimeout:(id)=>{if(id!==12345)clearTimeout(id);}
});
vm.runInContext(part('let nippos =', '/** 写真を小さくして')+part('async function nippoAdd','function nippoRowsHTML'), box);
const run = code => vm.runInContext(code, box);
async function main(){
  answer={data:[],error:null}; await run('nippoLoad()');
  assert.equal(run('nippoState'),'ready');assert.equal(run('nippos.length'),0);
  answer={data:[scan],error:null}; await run('nippoLoad()');
  answer={error:{code:'PGRST205'}};await run('nippoLoad()');
  assert.equal(run('nippoState'),'error');assert.match(run('nippoProblem'),/保存先/);
  assert.equal(run('nippos.length'),1);
  let release;answer=new Promise(r=>{release=r;});
  const stale=run('nippoLoad()');run("tab='map'; nippoWireLoad(); tab='nippo'");
  answer={data:[],error:null};await run('nippoLoad()');release({data:[scan],error:null});await stale;
  assert.equal(run('nippos.length'),0);
  timeOut=true;answer=new Promise(()=>{});await run('nippoLoad()');timeOut=false;
  assert.equal(run('nippoState'),'error');
  answer={data:[scan],error:null};await run('nippoLoad()');
  run("nippoPick['scan1:0']=true");
  statusFailure=true; await run("nippoAdd('scan1')");
  assert.equal(rides.size,1);assert.match(ui.at(-1),/再度/);
  statusFailure=false; await run("nippoAdd('scan1')");assert.equal(rides.size,1);
  assert.match(ui.at(-1),/1件/);
  scan.state='done';assert.equal(run("nippoCanImport(nippos[0])"),false);
  scan.state='read';box.ME.user.id='other';assert.equal(run("nippoCanImport(nippos[0])"),false);
  box.ME.profile.is_admin=true;assert.equal(run("nippoCanImport(nippos[0])"),true);
  scan.state='new';run("nippoOwner='other';nippoRead=true;nippoWireLoad();nippoWireLoad()");
  assert.equal(pendingRequests,1);run("tab='map';nippoWireLoad()");assert.equal(run('nippoPoll_'),null);
  assert.ok(reads>1&&renders>0);
  // Execute the production GAS queue worker with synthetic OCR, isolated from its services.
  const gas = fs.readFileSync(path.join(__dirname,'../005-Updater.gs'),'utf8');
  const block = (a,b)=>gas.slice(gas.indexOf(a),gas.indexOf(b,gas.indexOf(a)));
  const scans = [], inspected = [];
  let ocrFails = false, persistScan = true;
  const worker = vm.createContext({sbWakeConf_:()=>true,sbToken_:()=>true,
    sbGet_(url){
      inspected.push(url);
      if(url.startsWith('nippo_scan?')) return [{id:'one',user_id:'owner',work_date:'2026-12-10',img:'data:image/jpeg;base64,AA=='}];
      assert.match(url,/user_id=eq.owner/);
      return [{user_id:'owner',fare:1300,dep:20,place:'架空地点'}];
    },
    nippoRead_(){
      if(ocrFails) throw Error('読み取りに失敗しました');
      return [{date:'2026/12/09',time:'20:00',place:'架空地点',money:1300},{time:'20:30',place:'架空地点',money:2600}];
    },
    sbPatch_:(url,data)=>{scans.push(data);return persistScan;},updErrandLog_:()=>{},logErr_:()=>{}
  });
  vm.runInContext(block('function nippoDate_','function nippoRead_')+
    block('function nippoOne_','/** おつかいの控えに'),worker);
  assert.equal(vm.runInContext('nippoOne_()',worker),true);
  assert.equal(scans[0].state,'read');assert.equal(scans[0].work_date,'2026-12-09');
  const ocr=JSON.parse(scans[0].rows_json);assert.ok(ocr[0].dup);assert.equal(ocr[1].dup,null);
  assert.ok(inspected.some(s=>s.startsWith('rides?')));
  ocrFails=true;assert.equal(vm.runInContext('nippoOne_()',worker),true);
  assert.equal(scans[1].state,'read');assert.match(scans[1].note,/失敗/);
  assert.equal(vm.runInContext("nippoDate_([{date:'2026/02/30'}],'2026-12-10')",worker),'');
  assert.equal(vm.runInContext("nippoDep_('20:63')",worker),null);
  ocrFails=false;persistScan=false;assert.equal(vm.runInContext('nippoOne_()',worker),false);
  console.log('PASS 日報の空・失敗・再取得・タイムアウト・遅延応答・権限・自動確認・二重計上防止');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
