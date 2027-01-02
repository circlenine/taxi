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
  'sbNkey_', 'sbDep_', 'sbNum_', 'updDayText_'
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
    tabs: ['ｱ', 'ｲ'], profiles: [{id: 'a', display_name: 'ア'}, {id: 'b', display_name: 'イ'}],
    clock: '2200', csv: []
  };
  const services = {
    WEB_SYNC_EVERY_MIN: 20, WEB_PULL_MAX: 200, PERSONAL_TABS: state.tabs,
    sbWakeConf_: () => ({}), sbToken_: () => true, sbUidOf_: () => 'a',
    updErrandLog_: s => state.log.push(s),
    updLineHookGet_: () => ({ok: true, active: true, endpoint: 'private-value'}),
    mainSS_: () => ({getSheets: () => state.tabs.map(name => ({getName: () => name}))}),
    expLedgerCsv_: () => ({text: '', n: state.csv.length}),
    Utilities: {
      parseCsv: () => [[], ...state.csv],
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
  return {f: services, state};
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
  assert.equal(f.sbBookTabs_(f.mainSS_(), state.profiles).length, 2);
  assert.throws(() => f.sbBookTabs_(f.mainSS_(), [...state.profiles, state.profiles[0]]));
  assert.throws(() => f.sbBookTabs_(f.mainSS_(), state.profiles.slice(1)));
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
  const row = [day, '', '01:00', '', '', '0', '', '', 'ｱ'];
  state.csv = [row];
  state.pages = [['0-0/1', [a]]];
  assert.match(f.webSyncPush_(true), /移しました：0件/);
  row[8] = 'ｲ';
  state.pages = [['0-0/1', [a]]];
  assert.match(f.webSyncPush_(false), /下見：1件/);
  assert.equal(state.posts, 0);
  state.pages = [['0-0/1', [a]], ['0-1/2', [a, b]]];
  assert.match(f.webSyncPush_(true), /移しました：1件/);
  row[5] = '1';
  state.pages = [['0-1/2', [a, b]]];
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
