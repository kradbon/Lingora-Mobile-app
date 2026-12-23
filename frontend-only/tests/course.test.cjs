require('./load.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {lessons,questions,grade,record,reveal,keyOf,finished,dueQuestions,day,decode}=require('../src/academy/engine.ts');
const {palette,icons}=require('../src/theme.ts');
const glyphs=require('../node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');

function validate(course){
 const ids=new Set(),visited=new Set();
 function unique(id){assert.match(id,/^[a-z][.a-z0-9-]*$/);assert(!ids.has(id),'duplicate '+id);ids.add(id)}
 function localized(obj){for(const lang of ['en','ru','tg'])assert(obj?.[lang]?.trim(),'missing '+lang)}
 for(const l of course){
  unique(l.id);
  assert(l.requires.every(id=>visited.has(id)),'unreachable or cyclic lesson');
  assert(l.version>0&&l.minutes>0&&l.steps.length>1&&l.references.length);
  [l.title,l.goal,l.concept,l.recall,l.summary].forEach(localized);
  assert.equal(l.steps[0].line,'<?php');
  for(const step of l.steps){assert(step.line);localized(step.note)}
  assert.deepEqual(l.exercises.slice(0,3).map(q=>q.kind),['choice','predict','transfer']);
  for(const q of l.exercises){
   unique(q.id);assert(q.version>0&&q.code.startsWith('<?php\n')&&q.answer.length&&q.hints.length>=2);
   [q.prompt,q.why,...q.hints].forEach(localized);
   assert(['choice','predict','transfer','order'].includes(q.kind));
   if(q.kind==='order'){
    const lines=q.code.split('\n').slice(1);
    const expected=lines.map((_,i)=>i+1);
    assert.equal(new Set(lines).size,lines.length);
    assert.deepEqual([...q.order].sort((a,b)=>a-b),expected);
    assert.notDeepEqual(q.order,expected);
   }
   if(q.kind==='choice'){
    const values=q.choices.map(c=>c.value);
    assert.equal(new Set(values).size,values.length);assert(values.includes(q.answer));
    q.choices.filter(c=>c.value!==q.answer).forEach(c=>localized(c.feedback));
   }
  }
  visited.add(l.id);
 }
}
test('localized content, references, reachable prerequisites and unambiguous rubrics',()=>{
 validate(lessons);
 for(const mutate of [c=>c[0].requires.push(c[1].id),c=>c[1].id=c[0].id,c=>delete c[0].title.tg,c=>c[0].exercises[0].answer='none']){
 const bad=structuredClone(lessons);mutate(bad);assert.throws(()=>validate(bad))}
});
test('exact output preserves case, whitespace and punctuation',()=>{
 for(const q of questions.filter(q=>q.kind!=='order')){assert(grade(q,q.answer));assert(!grade(q,q.answer+' '));assert(!grade(q,q.code))}
});
test('only the complete dependency order earns credit for the receipt',()=>{
 const q=questions.find(q=>q.id==='php.types.receipt');
 function permutations(rest,order=[]){
  if(!rest.length)assert.equal(grade(q,order.join(',')),order.join(',')==='1,2,3,4');
  for(const n of rest)permutations(rest.filter(i=>i!==n),[...order,n]);
 }
 permutations(q.order);
 for(const invalid of ['','1,2,3','1,2,2,4',q.answer,q.code])assert(!grade(q,invalid));
 const bad=structuredClone(lessons);
 bad.at(-1).exercises.at(-1).order=[2,1,4,4];
 assert.throws(()=>validate(bad));
});
test('previously completed foundations open the types lesson with no lost evidence',()=>{
 const previous=Object.fromEntries(['label','literal','ticket','join','copy','cart'].map(id=>[id+'.v1',record(undefined,true,false,100)]));
 const progress=decode(JSON.stringify(previous));
 assert.deepEqual(lessons.filter(l=>finished(l,progress)).map(l=>l.id),['php.output','php.totals']);
 assert.deepEqual(lessons.find(l=>!finished(l,progress)).requires,['php.totals']);
 assert.equal(dueQuestions(progress,day+100).length,6);
});
test('retries, hints and immediate repetition do not create independent or delayed evidence',()=>{
 let e=record(undefined,false,false,100);assert.equal(e.due,600100);
 e=record(e,true,false,200);assert(e.completed);assert(!e.independent);
 e=record(e,true,false,300);assert(!e.independent);assert.equal(e.retained,0);assert.equal(e.due,600100);
 assert(!record(undefined,true,true,100).independent);
});
test('elapsed intervals span daylight saving, early replay, a lapse and time-zone changes',()=>{
 const t=Date.parse('2026-03-08T01:30:00-05:00');
 let e=record(undefined,true,false,t);assert.equal(e.due,t+day);
 const p={[keyOf(questions[0])]:e};
 assert(!finished(lessons[0],p));assert.deepEqual(dueQuestions(p,t+day-1),[]);
 assert.deepEqual(dueQuestions(p,t+day),[questions[0]]);
 e=record(e,true,false,t+1000);assert.equal(e.due,t+day);
 e=record(e,true,false,t+day);assert.equal(e.due,t+4*day);assert.equal(e.retained,1);
 e=record(e,false,false,t+4*day);assert.equal(e.level,0);assert.equal(e.missed,1);assert(e.completed);
});
test('invalid local data is rejected rather than reset',()=>{
 for(const raw of ['','null','[1]','{"key":{"due":1}}'])assert.throws(()=>decode(raw));
 assert.deepEqual(decode(null),{});
});
test('help survives restart without counting an attempt or rewarding a quick replay',()=>{
 const opened=reveal(undefined,1,100);
 const saved=decode(JSON.stringify({q:reveal(opened,2,200)})).q;
 assert.equal(saved.hints,2);assert.equal(saved.attempts,0);assert.equal(saved.due,600100);
 assert.throws(()=>decode(JSON.stringify({q:{...saved,hints:-1}})));
 const solved=record(saved,true,false,300);
 assert(solved.completed);assert(!solved.independent);assert.equal(solved.hints,undefined);
 const replay=record(solved,true,false,600099);
 assert.equal(replay.level,0);assert(!replay.independent);assert.equal(replay.due,600100);
 const reviewed=record(replay,true,false,600100);
 assert(reviewed.independent);assert.equal(reviewed.retained,0);assert.equal(reviewed.due,600100+day);
 assert.equal(record(reviewed,true,false,reviewed.due).retained,1);
 assert(!record(saved,true,true,saved.due).independent);
});
test('a fresh scheduled attempt after an abandoned error can earn independent credit',()=>{
 const miss=record(undefined,false,false,0);
 assert(!record(miss,true,false,599999).independent);
 assert(record(miss,true,false,600000).independent);
});
test('semantic icons exist and core text pairings reach 4.5:1',()=>{
 for(const v of Object.values(icons))assert(Object.hasOwn(glyphs,v),v);
 function y(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)}
 for(const c of Object.values(palette))for(const [fg,bg] of [[c.ink,c.canvas],[c.sub,c.canvas],[c.accent,c.soft],[c.ok,c.panel],[c.error,c.panel],['#FFFFFF',c.action],['#F1EFFF','#4931AD']]){
 assert((Math.max(y(fg),y(bg))+.05)/(Math.min(y(fg),y(bg))+.05)>=4.5,fg+' on '+bg)}
});
