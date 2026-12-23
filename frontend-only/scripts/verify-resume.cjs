const assert=require('node:assert/strict');
const path=require('node:path');
const [lesson]=require('../src/academy/course.json');

module.exports=async function verifyResume(browser,url,target){
 const context=await browser.newContext({viewport:{width:360,height:800},reducedMotion:'reduce'});
 context.setDefaultTimeout(6500);
 const errors=[];
 context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 const page=await context.newPage();
 const key='lingora.php.v1.guest.resume.v1';
 const button=(name,p=page)=>p.getByRole('button',{name,exact:true});
 const click=(name,p)=>button(name,p).click();
 const text=value=>page.getByText(value,{exact:true}).first();
 const evidence=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lingora.php.v1.guest')));
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const resume=async()=>{await page.reload();await click('Resume lesson')};
 const shot=async name=>{
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(target,'resume-'+name+'.png')});
 };
 try{
  await page.goto(url);
  const now=Date.UTC(2026,11,16,12);
  await page.clock.setFixedTime(new Date(now));
  await click('Start lesson');
  await click('Next');await click('Next');
  await button('Back').first().click();
  await text('Step 3 / 4').waitFor();
  await page.reload();await text('Step 3 / 4').waitFor();
  await shot('learn');
  await click('Resume lesson');
  await text(lesson.steps[2].note.en).waitFor();
  await click('Previous step');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))[0].line===1,key);
  await resume();await text(lesson.steps[1].note.en).waitFor();
  await click('Next');await click('Next');await click('Try it yourself');
  await page.getByRole('radio',{name:'Milk',exact:true}).click();
  await click('Hint 1 / 2');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))[0].hints===1,key);
  await resume();
  await page.getByRole('radio',{name:'Milk',exact:true,checked:true}).waitFor();
  await text(lesson.exercises[0].hints[0].en).waitFor();
  assert.equal((await evidence())['label.v1'].attempts,0);
  await click('Check answer');
  await button('Try again').waitFor();
  await click('Back');await resume();
  await text(lesson.exercises[0].choices[0].feedback.en).waitFor();
  await click('Try again');await page.getByRole('radio',{name:'Tea',exact:true}).click();
  await click('Check answer');await button('Next').waitFor();
  await click('Back');await resume();
  await text('Correct').waitFor();
  assert.equal((await evidence())['label.v1'].attempts,2);
  assert.equal(await button('Check answer').count(),0);
  await click('Next');
  const field=page.getByRole('textbox');
  await field.waitFor();
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))[0].question==='literal.v1',key);
  await page.evaluate(k=>{
   const original=Storage.prototype.setItem;
   Storage.prototype.setItem=function(name,value){
    if(name===k){Storage.prototype.setItem=original;throw new DOMException('Test limit','QuotaExceededError')}
    return original.call(this,name,value);
   };
  },key);
  await field.fill('B$');
  await page.getByRole('alert').waitFor();
  await click('Back');
  assert.equal(await field.inputValue(),'B$');
  assert.equal((await saved())[0].input,'');
  await click('Try again');
  await page.getByRole('alert').waitFor({state:'hidden'});
  await field.press('End');
  await field.pressSequentially('se  ');
  assert.equal(await field.inputValue(),'B$se  ');
  await click('Back');await resume();
  assert.equal(await field.inputValue(),'B$se  ');
  assert.equal((await evidence())['literal.v1'],undefined);
  await shot('answer');

  // Recall must start blank and leave a different exercise's draft intact.
  await click('Back');
  const beforeReview=await saved();
  await page.clock.setFixedTime(new Date(now+600000));
  await page.reload();await click('Ready for review');
  await page.getByRole('radio',{name:'Tea',exact:true,checked:false}).waitFor();
  assert(await button('Check answer').isDisabled());
  assert.equal(await text(lesson.exercises[0].hints[0].en).count(),0);
  await page.getByRole('radio',{name:'Tea',exact:true}).click();
  await click('Check answer');await click('Next');
  await click('Resume lesson');
  assert.equal(await field.inputValue(),'B$se  ');
  assert.deepEqual(await saved(),beforeReview);

  const other=await context.newPage();
  await other.goto(url);await click('Resume lesson',other);
  assert.equal(await other.getByRole('textbox').inputValue(),'B$se  ');
  await Promise.all([field.fill('draft A'),other.getByRole('textbox').fill('draft B')]);
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).length===2,key);
  await other.close();
  await page.reload();
  await page.getByRole('button',{name:/^Open version 1/}).click();
  const copy=await field.inputValue();
  await click('Back');await click('Resume lesson');
  assert.deepEqual([copy,await field.inputValue()].sort(),['draft A','draft B']);
  const progress=await evidence();
  await page.evaluate(k=>localStorage.setItem(k,'{bad'),key);
  await page.reload();await page.getByRole('alert').waitFor();
  await click('Try again');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'{bad');
  assert.deepEqual(await evidence(),progress);
  assert.deepEqual(errors,[]);
  console.log('Walkthrough, feedback, input, failed save, concurrent drafts and corrupt data passed');
 }finally{await context.close()}
};
