'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const src=fs.readFileSync(path.join(__dirname,'../web/slot-data.js'),'utf8');

// No game assets are needed to exercise the storage layer. The real
// integrity verifier and production pins are unchanged.
function cache(){
  const rows=new Map();
  const state={closed:0,blocked:false,stall:false,failWrite:false};
  const db={
    close(){state.closed++},
    transaction(){
      const tx={
        objectStore(){
          function run(key,action,value){
            const req={};
            const index=JSON.stringify(key);
            queueMicrotask(()=>{
              if(state.failWrite && action==='put' && Array.isArray(key)){
                tx.error=Error('Test write failure');tx.onabort();return
              }
              if(action==='put')rows.set(index,value);
              if(action==='delete')rows.delete(index);
              if(action==='get')req.result=rows.get(index);
              tx.oncomplete()
            });
            return req
          }
          return {
            put:(value,key)=>run(key,'put',value),
            get:key=>run(key,'get'),
            delete:key=>run(key,'delete')
          }
        }
      };
      return tx
    }
  };
  const indexedDB={
    open(){
      const req={result:db};
      state.last=req;
      queueMicrotask(()=>{
        if(state.blocked)req.onblocked();
        if(!state.stall)req.onsuccess()
      });
      return req
    }
  };
  return {state,indexedDB}
}
function load(indexedDB,storage,timer=setTimeout){
  const window={};
  vm.runInNewContext(src,{window,indexedDB,Blob,crypto:webcrypto,TextEncoder,navigator:{storage},setTimeout:timer,clearTimeout});
  return window.TNSlotData
}
const key='driver/game';
const bytes=new Blob(['tiny inert fixture']);
function denial(name){return async()=>{throw Object.assign(Error(name),{name})}}
for(const err of ['NotAllowedError','QuotaExceededError']){
  test('file writer '+err+' still allows IndexedDB reopen without network',async()=>{
    const {indexedDB}=cache();
    const directory={getFileHandle:async()=>({
      createWritable:denial(err),
      getFile:async()=>new Blob([])
    })};
    await load(indexedDB,{getDirectory:async()=>directory}).storage(key,'write',bytes);
    const reloaded=load(indexedDB,{getDirectory:denial(err)});
    assert.equal(await reloaded.storage(key,'probe'),true);
    assert.equal(await (await reloaded.storage(key,'read')).text(),await bytes.text());
    assert.equal(await reloaded.storage('other/game','read'),null)
  })
}
test('partial writes never replace the last complete IndexedDB edition',async()=>{
  const {state,indexedDB}=cache();
  const data=load(indexedDB);
  await data.storage(key,'write',bytes);
  state.failWrite=true;
  await assert.rejects(data.storage(key,'write',new Blob(['interrupted'])),/write failure/);
  assert.equal(await (await data.storage(key,'read')).text(),await bytes.text())
});
test('a delayed connection is closed after a blocked request or timeout',async()=>{
  for(const reason of ['blocked','stall']){
    const {state,indexedDB}=cache();
    state[reason]=true;
    const data=load(indexedDB,undefined,cb=>setTimeout(cb,2));
    await assert.rejects(data.storage(key,'read'),/保存領域/);
    if(reason==='stall')state.last.onsuccess();
    assert.equal(state.closed,1)
  }
});
