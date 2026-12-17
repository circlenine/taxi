'use strict';
// Offline model of the two read-only account queries. No credentials or live endpoints.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const load = file => fs.readFileSync(path.join(__dirname, '..', 'web', file), 'utf8');
const src = load('shared.js');
const shared = src.slice(src.indexOf('async function readWithTimeout_'), src.indexOf('async function signOut('));
assert.ok(shared.includes('async function readAccount_'));
const tick = () => new Promise(r=>setImmediate(r));
const user={id:'first',email:'first@example.invalid'};
const saved={data:{session:{user}}};
const profile={data:{id:user.id,is_admin:false}};
const offline={status:0,error:{message:'Failed to fetch'}};
const busy={status:503,error:{message:'Busy'}};
const blank={data:{session:null}};
function element(){
 const ev = new EventTarget();
 return Object.assign(ev,{dataset:{},style:{},textContent:'',value:'',children:[],
  setAttribute(){},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},
  querySelector(){return this.children.find(c=>c.dataset.reconnect)},
  send(k,props={}){this.dispatchEvent(Object.assign(new Event(k),props))}});
}
function fixture({sessions=[saved],profiles=[profile],login=false,rejected=false,previous=false}={}) {
 const timers=new Map(),routes=[],handlers=[],ids={},counts={session:0,profile:0,submit:0,logout:0};
 let id=0;
 const window=element(),navigator={onLine:true};
 const document=Object.assign(element(),{hidden:false,documentElement:element(),createElement:element,
   getElementById(n){return ids[n]??=element()},querySelector(s){return this.getElementById(s.slice(1))}});
 const location={replace:url=>routes.push(url),reload:()=>routes.push('reload')};
 const pop=async list=>{const next=list.length>1?list.shift():list[0]; if(next instanceof Error) throw next;return next};
 const db={auth:{
  getSession(){counts.session++;return pop(sessions)},
  signOut(){counts.logout++;return Promise.resolve({})},
  onAuthStateChange(cb){handlers.push(cb)},
  signInWithPassword(){counts.submit++;return Promise.resolve({error:new Error('no')})}},
  from(name){assert.equal(name,'profiles');return {select(){return this},eq(k,v){assert.equal(k,'id');assert.equal(v,user.id);return this},
   maybeSingle(){counts.profile++;return pop(profiles)}}}};
 const values=new Map(previous?[['tn.session.seen.v1','1']]:[]);
 const localStorage={getItem(k){return values.get(k)||null},setItem(k,v){values.set(k,v)},removeItem(k){values.delete(k)}};
 const ctx=vm.createContext({localStorage,document,window,navigator,db,location,rejectedAuthLink:rejected,AbortController,
  setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},clearTimeout(n){timers.delete(n)},jaError:()=> '再確認'});
 vm.runInContext(shared,ctx);
 const result=vm.runInContext(login?load('login.js'):'requireLogin()',ctx);
 function fire(ms){const match=[...timers.entries()].find(([i,a])=>a.ms===ms);assert.ok(match,'timer '+ms);
   timers.delete(match[0]);match[1].fn()}
 return {result,counts,ids,document,window,navigator,timers,fire,routes,auth:(e,s)=>handlers.forEach(cb=>cb(e,s))};
}
test('saved session uses the correct profile, no interactive login',async()=>{
 const f=fixture();assert.equal((await f.result).profile,profile.data);assert.deepEqual(f.routes,[]);
 assert.equal(f.counts.submit,0);assert.equal(f.timers.size,0);
});
test('no session goes to login',async()=>{
 const f=fixture({sessions:[blank]});assert.equal(await f.result,null);assert.deepEqual(f.routes,['/login']);assert.equal(f.counts.profile,0);
});
test('offline, reconnect, repeated network events: single read in flight',async()=>{
 const f=fixture({sessions:[offline,saved]}); f.navigator.onLine=false;await tick();f.fire(1200);await tick();
 assert.equal(f.counts.session,1);f.navigator.onLine=true;f.window.send('online');f.window.send('online');
 assert.ok(await f.result);assert.equal(f.counts.profile,1);assert.equal(f.counts.session,3);assert.equal(f.timers.size,0);
});
test('timeout, hidden, then foreground',async()=>{
 const f=fixture({profiles:[new Promise(()=>{}),profile]});await tick();f.fire(15000);await tick();
 f.document.hidden=true;f.fire(1200);await tick();assert.equal(f.counts.profile,1);
 f.document.hidden=false;f.document.send('visibilitychange');assert.ok(await f.result);assert.equal(f.counts.logout,0);
});
test('server outage slows down automatically',async()=>{
 const f=fixture({profiles:[busy,busy,busy,busy,busy,busy,profile]});
 for(const delay of [1200,3500,10000,30000,120000,120000]){await tick();f.fire(delay)}
 assert.ok(await f.result);assert.equal(f.counts.profile,7);assert.equal(f.counts.logout,0);
});
test('explicit permission denial never retried',async()=>{
 const f=fixture({profiles:[{status:403,error:{message:'Denied'}}]});assert.equal(await f.result,null);
 assert.equal(f.timers.size,0);assert.equal(f.counts.profile,1);assert.equal(f.counts.logout,0);
});
test('logout in another tab aborts recovery',async()=>{
 const f=fixture({profiles:[offline]});await tick();f.auth('SIGNED_OUT',null);f.window.send('online');
 assert.equal(await f.result,null);assert.equal(f.document.documentElement.style.visibility,'hidden');
 assert.deepEqual(f.routes,['/login']);assert.equal(f.counts.profile,1);assert.equal(f.timers.size,0);
});
test('identity changes during read without an event',async()=>{
 const f=fixture({sessions:[saved,{data:{session:{user:{id:'second'}}}}]});
 assert.equal(await f.result,null);assert.deepEqual(f.routes,['reload']);
});
test('same identity refresh does not interrupt work, other user hides previous view',async()=>{
 const f=fixture();await f.result;f.auth('TOKEN_REFRESHED',{user});f.auth('SIGNED_IN',{user});
 assert.deepEqual(f.routes,[]);f.auth('SIGNED_IN',{user:{id:'second'}});assert.deepEqual(f.routes,['reload']);
 assert.equal(f.document.documentElement.style.visibility,'hidden');
});
test('cached history restores only after revalidation',async()=>{
 const f=fixture();await f.result;f.window.send('pagehide',{persisted:true});
 assert.equal(f.document.documentElement.style.visibility,'hidden');f.window.send('pageshow',{persisted:true});assert.deepEqual(f.routes,['reload']);
});
test('session restored on login page on reconnect',async()=>{
 const f=fixture({login:true,sessions:[new TypeError('Load failed'),saved]});await tick();assert.ok(f.ids.msg.textContent);
 f.window.send('online');await tick();assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);
});
test('entering data cancels automatic navigation even when the network returns',async()=>{
 const f=fixture({login:true,sessions:[busy,saved]});await tick();f.ids.signin.send('input');f.window.send('online');f.auth('SIGNED_IN',{user});
 await tick();assert.deepEqual(f.routes,[]);assert.equal(f.timers.size,0);assert.equal(f.counts.submit,0);
});
test('a revoked session or a rejected link does not create a new login',async()=>{
 const f=fixture({login:true,sessions:[{error:{status:401}}]});await tick();assert.deepEqual(f.routes,[]);assert.equal(f.timers.size,0);
 const a=fixture({login:true,rejected:true});await tick();assert.equal(a.counts.session,0);assert.deepEqual(a.routes,[]);
});
test('login started elsewhere reuses the new session, without resubmitting a password',async()=>{
 const f=fixture({login:true,sessions:[blank]});await tick();f.auth('SIGNED_IN',{user});await tick();
 assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);
});

const logoutSrc=src.slice(src.indexOf('async function signOut('),src.indexOf('/* ---- 書式・計算'));
function logoutFixture(signOut) {
 const routes=[],alerts=[],button={disabled:false},style={};
 const ctx=vm.createContext({document:{documentElement:{style}},window:{alert:msg=>alerts.push(msg)},
  location:{replace:path=>routes.push(path)},db:{auth:{signOut}}});
 vm.runInContext(logoutSrc,ctx);
 return {routes,alerts,button,style,click:()=>ctx.signOut({currentTarget:button})};
}
test('unsuccessful sign-out is visible and never redirects to automatic login',async()=>{
 let n=0;
 const f=logoutFixture(async()=>{
  if (++n===1) return {error:new Error('offline')};
  if (n===2) throw new Error('network');
  return {error:null};
 });
 await f.click();await f.click();
 assert.equal(f.alerts.length,2);assert.equal(f.button.disabled,false);assert.deepEqual(f.routes,[]);
 await f.click();assert.deepEqual(f.routes,['/login']);assert.equal(n,3);
});
test('repeated sign-out taps and signed-out callback do not duplicate requests or redirects',async()=>{
 let release,attempts=0;
 const f=logoutFixture(()=>{attempts++;return new Promise(resolve=>{release=resolve})});
 const first=f.click();await f.click();
 assert.equal(f.button.disabled,true);assert.equal(attempts,1);
 f.style.visibility='hidden';release({error:null});await first;
 assert.deepEqual(f.alerts,[]);assert.deepEqual(f.routes,[]);
});

test('previously signed-in user tolerates a transient empty session at boot',async()=>{
 const f=fixture({previous:true,sessions:[blank,saved]});await tick();
 assert.deepEqual(f.routes,[]);f.fire(250);await tick();
 assert.equal((await f.result).profile,profile.data);
 assert.equal(f.counts.submit,0);assert.equal(f.counts.logout,0);assert.deepEqual(f.routes,[]);
});
test('missing session after the grace period returns to sign-in without a loop',async()=>{
 const f=fixture({previous:true,sessions:[blank]});await tick();f.fire(250);await tick();f.fire(950);
 assert.equal(await f.result,null);assert.equal(f.counts.session,3);assert.deepEqual(f.routes,['/login']);
});
test('resume after a suspended tab coalesces events and refreshes profile',async()=>{
 const f=fixture({sessions:[saved,saved,offline,saved]});await f.result;
 f.document.hidden=true;f.document.send('visibilitychange');await tick();assert.equal(f.counts.session,2);
 f.document.hidden=false;f.document.send('visibilitychange');f.window.send('online');await tick();
 assert.equal(f.counts.session,3);f.fire(1200);await tick();
 /* Includes the post-profile identity check. */
 assert.equal(f.counts.session,5);assert.equal(f.counts.profile,2);assert.equal(f.counts.submit,0);assert.deepEqual(f.routes,[]);
});
test('on foreground a removed profile or changed account never reuses the old view',async()=>{
 const f=fixture({profiles:[profile,{data:null}]});await f.result;
 f.document.send('visibilitychange');await tick();
 assert.equal(f.document.documentElement.style.visibility,'hidden');assert.deepEqual(f.routes,['reload']);
 const g=fixture({sessions:[saved,saved,{data:{session:{user:{id:'second'}}}}]});
 await g.result;g.window.send('online');await tick();
 assert.deepEqual(g.routes,['reload']);assert.equal(g.counts.profile,1);
});
test('login page automatically resumes after fast refresh, never resends a password',async()=>{
 const f=fixture({login:true,sessions:[blank]});await tick();
 f.auth('TOKEN_REFRESHED',{user});await tick();
 assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);
});
test('manual logout affects only this session across its tabs',async()=>{
 let scope;const f=logoutFixture(async opts=>{scope=opts.scope;return {error:null}});
 await f.click();assert.equal(scope,'local');assert.deepEqual(f.routes,['/login']);
});

test('lost online event after a network change recovers without offline requests',async()=>{
 const f=fixture({sessions:[offline,saved]});f.navigator.onLine=false;
 await tick();f.fire(1200);await tick();f.fire(30000);await tick();
 assert.equal(f.counts.session,1);assert.equal(f.counts.profile,0);
 f.navigator.onLine=true;f.fire(30000);
 assert.ok(await f.result);assert.equal(f.counts.profile,1);
 assert.equal(f.counts.logout,0);assert.equal(f.timers.size,0);
});
test('foreground focus wakes a lost connection without submitting credentials',async()=>{
 const f=fixture({login:true,sessions:[offline,saved]});f.navigator.onLine=false;
 await tick();f.fire(1200);await tick();
 f.navigator.onLine=true;f.window.send('focus');await tick();
 assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);assert.equal(f.timers.size,0);
});
test('a contended SDK session lock recovers through the read queue',async()=>{
 for(const err of [{isAcquireTimeout:true},{name:'NavigatorLockAcquireTimeoutError'}]){
  const f=fixture({sessions:[{error:err},saved]});await tick();f.fire(1200);
  assert.ok(await f.result);assert.equal(f.counts.session,3);
  assert.equal(f.counts.submit,0);assert.equal(f.counts.logout,0);
 }
});
test('refresh refusal is not retried as a transport failure or forcibly signed out',async()=>{
 const f=fixture({sessions:[{status:0,error:{code:'session_not_found',message:'Load failed'}}]});
 assert.equal(await f.result,null);assert.equal(f.counts.session,1);
 assert.equal(f.timers.size,0);assert.equal(f.counts.logout,0);
 assert.match(f.ids.boot.children[0].textContent,/利用権限/);
 assert.match(f.ids.boot.children[2].textContent,/ログアウト/);
});
test('a role change on a token refresh hides admin content before navigation',async()=>{
 const f=fixture({profiles:[{data:{id:'first',is_admin:true}},profile]});
 const access=await f.result;
 f.auth('TOKEN_REFRESHED',{user});f.auth('TOKEN_REFRESHED',{user});
 assert.equal(f.counts.profile,1);assert.equal(f.timers.size,1);
 f.fire(0);await tick();assert.equal(f.counts.profile,2);
 assert.equal(access.accountSignal.aborted,true);
 assert.equal(f.document.documentElement.style.visibility,'hidden');assert.deepEqual(f.routes,['reload']);
});
test('revocation while waiting for the connection cancels the old view',async()=>{
 const f=fixture({profiles:[profile,offline,{status:401,error:{message:'Denied'}}]});
 const access=await f.result;f.window.send('online');await tick();
 f.window.send('online');await tick();assert.equal(access.accountSignal.aborted,true);
 assert.deepEqual(f.routes,['reload']);assert.equal(f.counts.logout,0);assert.equal(f.timers.size,0);
});
test('an account switch without a broadcast during a slow foreground check is caught',async()=>{
 const other={data:{session:{user:{id:'second',email:'second@example.invalid'}}}};
 const f=fixture({profiles:[profile,busy,profile],sessions:[saved,saved,saved,other]});
 const access=await f.result;f.window.send('online');await tick();
 f.fire(1200);await tick();
 assert.deepEqual(f.routes,['reload']);assert.equal(access.accountSignal.aborted,true);
});
test('storage signal invalidates a stale tab even without an auth event',async()=>{
 for(const ev of [{key:'tn.session.change.v1',newValue:'changed'},{key:null}]){
  const f=fixture();const access=await f.result;
  f.window.send('storage',{key:'unrelated'});assert.equal(access.accountSignal.aborted,false);
  f.window.send('storage',ev);f.window.send('storage',ev);
  assert.equal(access.accountSignal.aborted,true);assert.deepEqual(f.routes,['reload']);
 }
});
test('login page rechecks a cross-tab signal but respects a user typing',async()=>{
 const ev={key:'tn.session.change.v1',newValue:'changed'};
 const f=fixture({login:true,sessions:[blank,saved]});await tick();
 f.window.send('storage',ev);await tick();assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);
 const g=fixture({login:true,sessions:[blank,saved]});await tick();
 g.ids.signin.send('input');g.window.send('storage',ev);await tick();
 assert.equal(g.counts.session,1);assert.deepEqual(g.routes,[]);
});
test('a login page can follow a new sign-in after discarding a delayed pre-logout read',async()=>{
 let release;
 const f=fixture({login:true,sessions:[new Promise(resolve=>release=resolve),saved]});
 f.auth('SIGNED_OUT',null);release(saved);await tick();assert.deepEqual(f.routes,[]);
 f.auth('SIGNED_IN',{user});await tick();assert.deepEqual(f.routes,['/']);assert.equal(f.counts.submit,0);
});
