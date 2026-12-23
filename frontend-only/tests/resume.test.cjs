require('./load.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {lessons,keyOf,record,reveal}=require('../src/academy/engine.ts');
const {startAnswer,lessonKey,readBookmarks,restore,revise}=require('../src/academy/resume.ts');
const lesson=lessons[0],q=lesson.exercises[0];
const first={lesson:lessonKey(lesson),line:2};
const choice={lesson:first.lesson,...startAnswer(q,{},100),input:'Tea'};
const saved=b=>readBookmarks(JSON.stringify([b]))[0];

test('walkthrough, answer and hint restoration cannot create evidence or unlock lessons',()=>{
 const p={};
 assert.equal(restore(saved(first),p).bookmark.line,2);
 assert.equal(restore(saved(choice),p).index,0);
 assert.equal(restore({...first,lesson:lessonKey(lessons[1])},p),null);
 assert.equal(restore({...first,lesson:'php.output.v2'},p),null);
 assert.equal(restore({...choice,question:'label.v2'},p),null);
 assert.equal(restore({...choice,question:keyOf(lesson.exercises[1])},p),null);
 assert.deepEqual(p,{});
 p[keyOf(q)]=reveal(undefined,2,100);
 const answer=startAnswer(q,p,101);
 assert.equal(answer.hints,2);
 assert.equal(answer.attempts,0);
 assert.equal(startAnswer(q,p,600100).hints,0);
});

test('stale drafts and mismatched feedback cannot replay a graded event',()=>{
 const e=record(undefined,true,false,100);
 const p={[keyOf(q)]:{...e,events:[{id:'abc',at:100,correct:true,assisted:false}]}};
 assert.equal(restore(choice,p),null);
 const checked={...choice,event:'abc',attempts:1};
 assert.equal(restore(saved(checked),p).bookmark.input,q.answer);
 assert.equal(restore({...checked,event:'wrong'},p),null);
 assert.equal(restore({...checked,input:'Milk'},p),null);
 assert.equal(restore({...choice,event:'abc'},{}),null);
 assert.equal(p[keyOf(q)].attempts,1);
});

test('invalid steps, choices, ordered lines and oversized output are rejected',()=>{
 const order={lesson:lessonKey(lessons[2]),...startAnswer(lessons[2].exercises.at(-1),{},0)};
 const text={...choice,question:keyOf(lesson.exercises[1])};
 for(const b of [{...first,line:-1},{...first,line:4},{...choice,hints:3},{...choice,input:'invalid'},
   {...choice,attempts:-1},{...text,input:'a'.repeat(129)},...['1,1','0','2,5','02','1,'].map(input=>({...order,input}))]){
   assert.throws(()=>saved(b));
 }
 assert.equal(saved({...order,input:'4,2'}).input,'4,2');
 assert.equal(saved({...text,input:' B$seat  '}).input,' B$seat  ');
 for(const raw of ['null','{}','[false]','[null]','[1]',''])assert.throws(()=>readBookmarks(raw));
 assert.deepEqual(readBookmarks(null),[]);
});

test('divergent edits are retained, identical drafts coalesce and finishing removes only that session',()=>{
 const other={...choice,input:'Milk'};
 let list=revise([first],first,choice,{});
 list=revise(list,first,other,{});
 assert.deepEqual(list,[other,choice]);
 assert.deepEqual(revise(list,first,other,{}),list);
 assert.deepEqual(revise(list,other,null,{}),[choice]);
 assert.deepEqual(revise(list,null,first,{[keyOf(q)]:record(undefined,true,false,1)}),[first]);
 assert.deepEqual(revise(list,choice,other,{[keyOf(q)]:record(undefined,true,false,1)}),[]);
});
