'use strict';

// node --test gas/test/ride-sync.test.js
// スクリプトの関数だけを隔離して実行する。実際の通信・ファイル書き込みは行わない。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', '005-Updater.gs'), 'utf8');
const names = [
  'sbRidePages_', 'sbBookTabs_', 'sbSerializeWrite_', 'sbRideStamp_', 'sbRideNow_',
  'sbRideSave_', 'sbIngestReport_', 'webSyncTick_', 'webSyncPush_', 'webSyncRun_',
  'sbNkey_', 'sbDep_', 'sbNum_', 'updDayText_', 'sbSyncPlan_', 'sbSheetRows_', 'sbSheetDays_',
  'sbDayValue_', 'expDate_', 'expMoney_', 'expMin_', 'expTime_', 'webPullTick_'
];
const functions = names.map(name => {
  const start = source.indexOf('\nfunction ' + name + '(');
  const end = source.indexOf('\n}', start);
  assert.ok(start >= 0 && end > start, name);
  return source.slice(start, end + 2);
}).join('\n');

function sandbox() {
  const props = Object.create(null);
  const state = {
    props, posts: 0, releases: 0, busy: false, results: [], pages: [], log: [],
    tabs: ['ﾀﾞｲｽｹ','ｼｭﾝ','ｶｲﾄ','ｱﾅﾙ','ｼﾞﾝｷﾁ','ﾏｰｸ','ｼﾞｭﾝﾔ'], profiles: [{id: 'a', display_name: 'ダイスケ'}, {id: 'b', display_name: 'シュン'}],
    clock: '2200', csv: []
  };
  const services = {
    C_DATE:2, C_WAIT:4, C_TIME:5, C_MONEY:6, C_PLACE:7, C_METHOD:8, C_OTHER:9, C_LINK:10,
    LAST_COL:11, START_ROW:4, WEB_PULL_DONE:'WEB_PULL_DONE',
    WEB_SYNC_EVERY_MIN: 20, WEB_PULL_MAX: 200, PERSONAL_TABS: state.tabs,
    sbWakeConf_: () => ({}), sbToken_: () => true, sbUidOf_: () => 'a',
    updErrandLog_: s => state.log.push(s),
    updLineHookGet_: () => ({ok: true, active: true, endpoint: 'private-value'}),
    mainSS_: () => ({getSheets: () => state.tabs.map(name => ({getName: () => name}))}),

    Utilities: {

      formatDate: (d, tz, fmt) => fmt === 'HHmm' ? state.clock : '2000-01-01'
    },
    LockService: {getUserLock: () => ({
      tryLock: () => !state.busy, releaseLock: () => { state.releases++; }
    })},
    PropertiesService: {getScriptProperties: () => ({
      getProperty: k => props[k], setProperty: (k, v) => { props[k] = v; }
    })},
    sbGet_: query => {
      if (query.startsWith('profiles')) return state.profiles;
      state.query = query;
      return state.results.shift();
    },
    UrlFetchApp: {fetch: (url, options) => {
      if (options.method === 'post') {
        state.posts++;
        return {getResponseCode: () => 201};
      }
      const [range, items, code = 200] = state.pages.shift();
      return {
        getResponseCode: () => code, getHeaders: () => ({'content-range': range}),
        getContentText: () => JSON.stringify(items)
      };
    }}
  };
  vm.runInNewContext(functions, services, {timeout: 1000});
  const readSheet = services.sbSheetRows_;
  services.sbSheetRows_ = () => state.csv.map(c => ({
    day:c[0], time:c[2], money:c[5], tab:c[8], valid:true, cells:[,,,,,,,,,'1']
  }));
  return {f: services, state, readSheet};
}

const day = '2000-01-01';
const a = {id: 1, work_date: day, user_id: 'a', dep: 25, fare: 0};
const b = {...a, id: 2, user_id: 'b'};
const record = {bizDate: day, time: '01:00', money: 0, messageId: '1'};

test('分割応答を最後まで読む。部分失敗・件数変動・重複ページは未確認', () => {
  const {f, state} = sandbox();
  const read = () => f.sbRidePages_({}, true, false);
  state.pages = [['0-0/2', [a], 206], ['1-1/2', [b]]];
  assert.equal(read().length, 2);
  for (const last of [['1-1/2', [a]], ['1-1/3', [b]], ['1-1/2', [b], 403]]) {
    state.pages = [['0-0/2', [a]], last];
    assert.equal(read(), null);
  }
  for (const bad of [['0-0/*', [a]], ['*/0', []], ['1-1/2', [b]]]) {
    state.pages = [bad];
    assert.equal(read(), null);
  }
});

test('担当が曖昧なときや読取・排他制御に失敗したときは登録を保留', () => {
  const {f, state} = sandbox();
  assert.equal(f.sbBookTabs_(f.mainSS_(), state.profiles).length, 7);
  assert.throws(() => f.sbBookTabs_(f.mainSS_(), [...state.profiles, state.profiles[0]]));
  const last = state.tabs.pop();
  assert.throws(() => f.sbBookTabs_(f.mainSS_(), state.profiles));
  state.tabs.push(last);
  state.results = [null];
  assert.equal(f.sbRideNow_(record), false);
  assert.ok(state.props.TX_LINE_FAILED && state.props.TX_SYNC_RETRY);
  assert.match(state.query, /user_id=eq\.a&dep=eq\.25/);
  assert.equal(state.releases, 1);
  state.busy = true;
  assert.equal(f.sbRideNow_(record), false);
  assert.equal(state.posts, 0);
});

test('成功応答だけでは完了にしない。保存を確認した再配信では再登録しない', () => {
  const {f, state} = sandbox();
  state.results = [[], null, [a]];
  assert.equal(f.sbRideNow_(record), false);
  assert.equal(state.props.TX_LINE_SAVED, undefined);
  assert.equal(f.sbRideNow_(record), true);
  assert.ok(state.props.TX_LINE_SAVED);
  assert.equal(state.posts, 1);
  assert.ok(!state.log.some(s => s.includes('その場で入れました')));
});

test('同一担当の二重登録と別担当の取りこぼしを防ぐ。書込後も再読する', () => {
  const {f, state} = sandbox();
  const row = [day, '', '01:00', '', '', '0', '', '', 'ﾀﾞｲｽｹ'];
  state.csv = [row];
  state.pages = [['0-0/1', [a]]];
  assert.match(f.webSyncPush_(true), /移しました：0件/);
  state.csv.push(row.slice()); row[8] = 'ｼｭﾝ';
  state.pages = [['0-0/1', [a]]];
  assert.match(f.webSyncPush_(false), /下見：1件/);
  assert.equal(state.posts, 0);
  state.pages = [['0-0/1', [a]], ['0-0/1', [a]], ['0-1/2', [a, b]]];
  assert.match(f.webSyncPush_(true), /移しました：1件/);
  row[5] = '1';
  state.pages = [['0-1/2', [a, b]], ['0-1/2', [a, b]]];
  assert.doesNotMatch(f.webSyncPush_(true), /移しました/);
  assert.equal(state.posts, 1);
});

test('更新禁止時間を守り、同期の取得失敗を0件と表示しない', () => {
  const {f, state} = sandbox();
  state.props.TX_SYNC_RETRY = new Date().toISOString();
  state.clock = '1705';
  assert.equal(f.webSyncTick_(), false);
  state.clock = '1100';
  state.pages = [['0-0/1', [a], 500]];
  assert.equal(f.webSyncTick_(), true);
  assert.equal(JSON.parse(state.props.WEB_SYNC_LAST).n, null);
  assert.ok(state.props.TX_SYNC_FAIL);
  assert.equal(state.posts, 0);
});

test('手動取込・疎通確認をLINE乗務と混同しない。報告に転送先を出さない', () => {
  const {f, state} = sandbox();
  state.results = [[], [a]];
  assert.equal(f.sbRideNow_({...record, messageId: 'IMP-local'}), true);
  assert.equal(state.props.TX_LINE_SAVED, undefined);
  assert.equal(state.log.filter(s => s.includes('その場で入れました')).length, 1);
  const report = [];
  f.sbIngestReport_(s => report.push(s), 'private-value');
  assert.match(report[0], /記録なし/);
  assert.match(report.join('\n'), /有効・一致/);
  assert.doesNotMatch(report.join('\n'), /private-value/);
});

test('空タブもヘッダー必須。年見出しのシリアル値と本物の元日を区別する', () => {
  const {f} = sandbox();
  const n = Date.UTC(2027,0,1) / 86400000 + 25569;
  let labels = [['営'], ['2027年'], ['1/1(金)'], ['']];
  const range = {getValues:()=>[['営'],[n],[n],['']],getDisplayValues:()=>labels};
  const sh = {getRange:()=>range};
  assert.deepEqual([...f.sbSheetDays_(sh,6)], ['', '2027-01-01', '']);
  labels[2] = ['1/2(土)']; assert.throws(()=>f.sbSheetDays_(sh,6));
  labels.pop(); assert.throws(()=>f.sbSheetDays_(sh,6));
  range.getValues = () => [['営']]; labels = [['営']];
  assert.equal(f.sbSheetDays_(sh,3).length,0);
  labels = [['']]; assert.throws(()=>f.sbSheetDays_(sh,3));
});

test('過去の未確定差は残し、新しい一意の候補だけを再読・保存・再照合する', () => {
  const {f,state} = sandbox();
  const have = [a];
  const sheet = [[day, '', '01:00', '', '', '0', '', '', 'ﾀﾞｲｽｹ']];
  for(let i = 1; i <= 7; i++) {
    const d = '1999-12-' + (32-i);
    have.push({...a,id:i+3,work_date:d});
    sheet.push([d,'','01:00','','',i===7?'1':'0','','','ﾀﾞｲｽｹ']);
  }
  sheet.push([day,'','01:00','','','0','','','ｼｭﾝ']);
  state.csv=sheet;
  state.pages=[['0-7/8',have],['0-7/8',have],['0-8/9',[...have,b]]];
  assert.match(f.webSyncPush_(true),/過去差分/);
  assert.equal(state.posts,1);
  assert.ok(state.props.TX_SYNC_WINDOW_OK && state.props.TX_SYNC_DIFF && state.props.TX_SYNC_READ);
  assert.equal(state.props.TX_SYNC_OK, undefined);
  assert.match(state.props.TX_SYNC_REASON, /シート側 1件／台帳側 1件/);
});

test('重複数・未対応担当・片側のみを区別し、同時刻の別記録を追加しない', () => {
  const {f} = sandbox();
  const row = {tab:'ｱ', day, time:'01:00', money:'0', cells:[,,,,,,,,,'1'], valid:true};
  const check = (lines,app) => f.sbSyncPlan_(lines,app,{'ア':'a','イ':'b'},day);
  assert.deepEqual([...check([row,row],[a]).diff],[1,0]);
  assert.deepEqual([...check([row],[a,a]).diff],[0,1]);
  assert.equal(check([row,row],[b]).rows.length,0);
  assert.equal(check([{...row,money:'1'}],[a]).rows.length,0);
  assert.equal(check([{...row,tab:'ｳ'}],[a]).unassigned,1);
  assert.equal(check([{...row,day:'1999-01-01'}],[b]).rows.length,0);
  assert.equal(check([{...row,valid:false}],[b]).rows.length,0);
  assert.equal(check([row],[{...a,dep:null}]).rows.length,0);
});

test('更新中に解消した差、再読失敗、下見時には書かない', () => {
  const {f,state} = sandbox();
  state.csv=[ [day,'','01:00','','','0','','','ﾀﾞｲｽｹ'], [day,'','01:00','','','0','','','ｼｭﾝ'] ];
  state.pages=[['0-0/1',[a]]]; f.webSyncPush_(false);
  assert.equal(state.log.length,0); assert.equal(Object.keys(state.props).length,0);
  state.pages=[['0-0/1',[a]],['0-0/1',[],500]]; f.webSyncPush_(true);
  assert.equal(state.props.TX_SYNC_OK,undefined);
  state.pages=[['0-0/1',[a]],['0-1/2',[a,b]]]; f.webSyncPush_(true);
  assert.ok(state.props.TX_SYNC_OK); assert.equal(state.posts,0);
});

test('逆同期の失敗日は完了印を残さず、連続実行も防ぐ', () => {
  const {f,state} = sandbox();
  f.Utilities.formatDate = (d,tz,fmt) => fmt==='HH'?'07':day;
  let count=0;
  f.webPullPush_=()=>{ count++; return '🔁 要確認'; };
  f.webPullTick_(); f.webPullTick_();
  assert.equal(count,1); assert.ok(state.props.TX_PULL_FAIL);
  assert.equal(state.props.WEB_PULL_DONE,undefined);
  state.props.WEB_PULL_AT='0';
  f.webPullPush_=()=> '🔁 照合済み：修正 0行';
  f.webPullTick_(); assert.equal(state.props.WEB_PULL_DONE,day);
});

test('担当タブの保存を再読。分類タブの失敗は分離し、手動取込は記録対象外', () => {
  const code = fs.readFileSync(path.join(__dirname,'..','001-Code.gs'),'utf8');
  const {f,state} = sandbox();
  const part = code.slice(code.indexOf('function writeRecord_(rec)'),code.indexOf('function ensureOpuchaTab_'));
  let actual;
  const sh = {
    appendRow(row){actual=row.slice();},getLastRow:()=>4,
    getRange:()=>({getValues:()=>[actual]})
  };
  Object.assign(f,{
    mainSS_:()=>({getSheetByName:n=>n==='A'?sh:null}), sbRideNow_:()=>false, touchStamp_:()=>{},
    formatTab_:()=>{}, logErr_:()=>{}, categoryOf_:()=>'B', SpreadsheetApp:{flush(){}},
    buildRow_:rec=>['',day,'','','01:00',0,'','','',rec.messageId,'']
  });
  vm.runInNewContext(part, f, {timeout:1000});
  f.writeRecord_({...record,ownerTab:'A'});
  assert.ok(state.props.TX_SHEET_SAVED); assert.equal(state.props.TX_SHEET_FAILED,undefined);
  delete state.props.TX_SHEET_SAVED;
  sh.appendRow=row=>{actual=row.slice();actual[9]='';};
  f.writeRecord_({...record,ownerTab:'A'});
  assert.ok(state.props.TX_SHEET_FAILED); assert.equal(state.props.TX_SHEET_SAVED,undefined);
  delete state.props.TX_SHEET_FAILED;
  f.writeRecord_({...record,ownerTab:'A',messageId:'IMP-local'});
  assert.equal(state.props.TX_SHEET_FAILED,undefined);
});

test('管理画面は照合差分・取得失敗・全件一致を区別し、同じ差の控えを繰り返さない', () => {
  const {f,state} = sandbox(), pr=state.props;
  const row=[day,'','01:00','','','0','','','ﾀﾞｲｽｹ'];
  const run = pages => {
    pr.WEB_SYNC_AT='0'; state.pages=pages;
    assert.ok(f.webSyncTick_());
    return JSON.parse(pr.WEB_SYNC_LAST);
  };
  state.csv=[row,row];
  const mismatch=()=>run([['0-0/1',[a]],['0-0/1',[a]]]);
  const first=mismatch();
  assert.equal(first.state,'review'); assert.equal(first.review,1); assert.equal(first.n,0);
  assert.equal(first.lastSuccessAt,null); assert.equal(pr.TX_SYNC_OK,undefined);
  assert.ok(pr.TX_SYNC_DIFF && pr.TX_SYNC_READ); assert.equal(pr.TX_SYNC_FAIL,undefined);
  mismatch(); assert.equal(state.log.length,1);
  assert.deepEqual(Object.keys(first).sort(),['at','lastSuccessAt','n','review','state']);
  const error=run([['0-0/1',[],500]]);
  assert.equal(error.state,'error'); assert.equal(error.n,null); assert.ok(pr.TX_SYNC_FAIL);
  state.csv=[row];
  const ok=run([['0-0/1',[a]]]);
  assert.equal(ok.state,'ok'); assert.equal(ok.n,0); assert.ok(pr.TX_SYNC_OK);
  assert.equal(ok.lastSuccessAt,ok.at);
  assert.equal(state.posts,0);
});
