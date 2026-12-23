// Development only. Never accept input or code from a learner, network or draft.
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const course=require('../src/academy/course.json');
const fixtures=course.flatMap(l=>[[l.steps.map(x=>x.line).join('\n'),l.steps.at(-1).output],...l.exercises.map(q=>[q.code,q.answer])]);
assert.equal(createHash('sha256').update(JSON.stringify(fixtures.map(f=>f[0]))).digest('hex'),'12ec151e7b65bca84cd30fb75b4aacae2ee31dbe4e9a7ab05373f16240e02188','Review changes to PHP examples before approving a new digest.');
for(const [code,answer] of fixtures){
 const proc=spawnSync('php',['-n'],{input:code,encoding:'utf8',timeout:2000,maxBuffer:4096});
 if(proc.error)throw proc.error;
 assert.equal(proc.status,0);assert.equal(proc.stderr,'');assert.equal(proc.stdout,answer);
}
console.log(fixtures.length,'reviewed PHP outputs match');
