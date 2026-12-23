require('./load.cjs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initialPlan,readPlan,recommendation,dailyPractice}=require('../src/academy/plan.ts');
const {questions,keyOf}=require('../src/academy/engine.ts');

test('plans reject missing or invalid values and distinguish a saved skip',()=>{
 assert.equal(readPlan(null),null);
 assert.equal(readPlan('"skipped"'),'skipped');
 assert.deepEqual(readPlan(JSON.stringify(initialPlan)),initialPlan);
 for(const raw of ['null','{}','',...[
  {minutes:0},{goal:'other'},{experience:'expert'},{focus:'unknown'},{minutes:'5'}
 ].map(p=>JSON.stringify({...initialPlan,...p}))])assert.throws(()=>readPlan(raw));
});

test('recommendations use the goal, experience and optional check',()=>{
 assert.equal(recommendation(initialPlan),'traceTip');
 assert.equal(recommendation({...initialPlan,experience:'someCode'}),'predictTip');
 assert.equal(recommendation({...initialPlan,goal:'buildCode'}),'draftTip');
 assert.equal(recommendation({...initialPlan,goal:'buildCode',focus:'apply'}),'applyTip');
 assert.equal(recommendation({...initialPlan,focus:'output'}),'outputTip');
 assert.equal(recommendation({...initialPlan,focus:'strings'}),'stringsTip');
});

test('daily practice counts distinct correct exercises since local midnight only',()=>{
 const start=new Date(2026,10,1).getTime();
 const now=start+60000;
 const event=(at,correct=true)=>({at,correct});
 const progress={
  [keyOf(questions[0])]:{events:[event(start-1)]},
  [keyOf(questions[1])]:{events:[event(start),event(now)]},
  [keyOf(questions[2])]:{events:[event(now,false)]},
  [keyOf(questions[3])]:{events:[event(now+1)]},
  [keyOf(questions[4])]:{completed:true},
  [keyOf(questions[5])]:{events:[event(now)]},
 };
 assert.deepEqual(dailyPractice(initialPlan,progress,now),{solved:2,target:2});
 assert.deepEqual(dailyPractice({...initialPlan,minutes:15},progress,new Date(2026,10,2).getTime()),{solved:0,target:7});
});
