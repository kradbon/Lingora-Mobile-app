require('./load.cjs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createSessionStore:makeStore,academyOwner} = require('../src/sessionStore.ts');
const createSessionStore=(local,secure)=>makeStore(local,secure,'https://one.test');
function vault() {
  const data = new Map();
  return {get:async k=>data.get(k)??null, put:async(k,v)=>{data.set(k,v)}, remove:async k=>{data.delete(k)}};
}
const key='lingora_auth_token', users='lingora_offline_users';
test('Interrupted profile migration can resume without loss or touching progress',async()=>{
  const local=vault(), secure=vault();
  const source=JSON.stringify([{id:1,email:'a@test.invalid',password:'fixture'}]);
  await local.put(users,source);
  await local.put('lingora_offline_progress','unchanged');
  await assert.rejects(createSessionStore(local,{...secure,put:async()=>{}}).migrate());
  assert.equal(await local.get(users),source);
  const store=createSessionStore(local,secure);
  await store.migrate();await store.migrate();
  assert.equal(await store.legacyPassword(1),'fixture');
  assert.deepEqual(JSON.parse(await local.get(users)),[{id:1,email:'a@test.invalid'}]);
  assert.equal(await local.get('lingora_offline_progress'),'unchanged');
});
test('Unbound tokens are quarantined and logout survives restart',async()=>{
 const local=vault(), secure=vault(), store=createSessionStore(local,secure);
 await local.put(key,'fixture');await store.migrate();
 assert.equal(await local.get(key),null);assert.equal(await secure.get(key),'fixture');
 assert.equal(await store.token(),null);
 await store.save('bound');
 await local.put(key,'stale');await store.migrate();assert.equal(await store.token(),'bound');
 await store.clear(); await store.migrate(); assert.equal(await store.token(),null);
});
test('server, account, offline profile and guest scopes stay separate',async()=>{
 const local=vault(), secure=vault(), a=createSessionStore(local,secure);
 await a.save('bound');
 assert.equal(await makeStore(local,secure,'https://two.test').token(),null);
 assert.equal(await makeStore(local,secure,'https://one.test/').token(),'bound');
 const keys=[academyOwner(undefined,false,'a'),academyOwner(1,true,'a'),academyOwner(1,false,'a'),
             academyOwner(2,false,'a'),academyOwner(1,false,'b')];
 assert.equal(new Set(keys).size,5);
});
test('a failure at each storage operation can be retried with a large profile',async()=>{
 const profiles=[{id:1,email:'a',password:'x'.repeat(8192)},{id:2,email:'b',password:'y'}];
 for(let step=1;step<=30;step++){
  const local=vault(), secure=vault();
  await local.put(key,'old');await local.put(users,JSON.stringify(profiles));
  await local.put('lingora_offline_progress','unchanged');
  let calls=0;
  function failing(store){
   return Object.fromEntries(Object.entries(store).map(([k,fn])=>[k,async(...args)=>{
    if(++calls===step)throw Error('Interrupted');
    return fn(...args);
   }]));
  }
  const first=makeStore(failing(local),failing(secure),'a');
  try{await first.migrate()}catch(error){assert.equal(error.message,'Interrupted')}
  const retry=makeStore(local,secure,'a');
  await retry.migrate();await retry.migrate();
  assert.equal(await secure.get(key),'old');
  assert.deepEqual(JSON.parse(await local.get(users)),profiles.map(({id,email})=>({id,email})));
  for(const user of profiles)assert.equal(await retry.legacyPassword(user.id),user.password);
  assert.equal(await local.get('lingora_offline_progress'),'unchanged');
  if(calls<step)return;
 }
 assert.fail('did not exhaust migration operations');
});
test('duplicate IDs and conflicting restored credentials cannot overwrite the vault',async()=>{
 const local=vault(),secure=vault(),store=createSessionStore(local,secure);
 const profile={id:1,email:'a',password:'backup'};
 await local.put(users,JSON.stringify([profile,profile]));
 await assert.rejects(store.migrate());assert.equal(await store.legacyPassword(1),null);
 await secure.put('legacy.1','current');
 await local.put(users,JSON.stringify([profile]));
 await assert.rejects(store.migrate());assert.equal(await store.legacyPassword(1),'current');
 assert.equal(await local.get(users),JSON.stringify([profile]));
});
test('Legacy local sessions never become bearer credentials',async()=>{
 const local=vault(), store=createSessionStore(local,vault());
 await local.put(key,'offline:42');await store.migrate();assert.equal(await store.token(),null);
 await local.put(users,'bad-json');await assert.rejects(store.migrate());assert.equal(await local.get(users),'bad-json');
});
