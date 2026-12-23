const {test}=require('node:test');
const check=require('../scripts/legacy.cjs');
test('localized HTML/CSS quizzes match the mobile API snapshot and audit by ID',()=>{check()});
