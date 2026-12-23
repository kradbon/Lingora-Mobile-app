// The mobile app ships localized questions. Freeze the exact set used by its grading endpoint.
require('../tests/load.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {units} = require('../src/data/units.ts');
const {lessons} = require('../src/data/lessons.ts');
const original = require('../../backend/app/data/units.json');
const curriculum = require('../../backend/app/data/curriculum.json');
const directory = path.resolve(__dirname,'../../backend/app/data');
const snapshot = path.join(directory,'mobile_v1.json');
const report = path.resolve(__dirname,'../../docs/genesis/LEGACY.md');

function render(){
  const online = new Map(original.map(u=>[u.id,u.quiz]));
  assert.equal(online.size,original.length);
  assert.equal(new Set(units.map(u=>u.id)).size,units.length);
  assert.deepEqual(units.map(u=>u.id).sort(),[...online.keys()].sort());
  assert.deepEqual(lessons.map(l=>[l.id,l.quizIds]),curriculum.units.map(l=>[l.id,l.lessons]));
  assert.deepEqual(lessons.flatMap(l=>l.quizIds),units.map(u=>u.id));
  const rows = [];
  const keys = {};
  const totals = {question:0,choices:0,index:0,answer:0};
  const languages = ['en','ru','tg'];
  for(const {id,quiz,lessonId} of units){
    const old=online.get(id);
    assert(lessons.find(l=>l.id===lessonId).quizIds.includes(id));
    for(const lang of languages){
      assert(quiz.question[lang]?.trim(),id);
      const values=quiz.choices.map(c=>c[lang]?.trim());
      assert(values.every(Boolean),id);
      assert.equal(new Set(values).size,values.length,id+' '+lang);
    }
    const choices=quiz.choices.map(c=>c.en);
    assert(Number.isInteger(quiz.answer)&&choices[quiz.answer],id);
    assert(Number.isInteger(old.answer)&&old.choices[old.answer],id);
    keys[id]=quiz;
    const diff={
      question:quiz.question.en!==old.question,
      choices:JSON.stringify(choices)!==JSON.stringify(old.choices),
      index:quiz.answer!==old.answer,
      answer:choices[quiz.answer]!==old.choices[old.answer],
    };
    const changes=Object.keys(diff).filter(k=>diff[k]);
    for(const kind of changes)totals[kind]++;
    rows.push('| '+[id,choices.length+' / '+old.choices.length,quiz.answer+' / '+old.answer,
      changes.join(', ')||'identical','EN, RU, TG'].join(' | ')+' |');
  }
  const md=[
    '# HTML and CSS quiz comparison','',
    'Run `node scripts/legacy.cjs` from frontend-only. The test compares the current mobile course with the original API data by ID. It checks lesson order, translations, distinct options and answer bounds. Text differences are literal. They can reflect wording or different questions.','',
    lessons.length+' lessons and '+rows.length+' IDs match. '+totals.question+' English prompts, '+totals.choices+' ordered option lists, '+totals.index+' answer indices and '+totals.answer+' English answer strings differ. The server’s original set only provides English.','',
    'Use [mobile v1](../../backend/app/data/mobile_v1.json) for the app and [original units](../../backend/app/data/units.json) for the original API. Deploy the mobile endpoint before upgrading the client. Preserve progress by ID and never regrade old attempts. Prior aggregate counts cannot identify which wording was shown. Any future change to the frozen set needs a new version.','',
    'Counts and zero-based indices show mobile / original. Translation checks cover presence and distinct options. Human language review remains open.','',
    '| Quiz ID | Choice count | Answer index | Differences | Mobile translations |',
    '|---|---|---|---|---|',...rows,'',
  ].join('\n');
  return {data:JSON.stringify(keys,null,2)+'\n',md,totals};
}
function check(){
  const {data,md,totals}=render();
  if(process.argv.includes('--initialize')){
    fs.writeFileSync(snapshot,data,{flag:'wx'});
    fs.writeFileSync(report,md,{flag:'wx'});
  }
  assert.equal(fs.readFileSync(snapshot,'utf8').replaceAll('\r\n','\n'),data,'Mobile v1 changed. Version the next release.');
  assert.equal(fs.readFileSync(report,'utf8').replaceAll('\r\n','\n'),md,'Review the legacy quiz comparison.');
  return totals;
}
if(require.main===module)console.log(check());
module.exports=check;
