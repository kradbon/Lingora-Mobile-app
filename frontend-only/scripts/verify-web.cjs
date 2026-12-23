// Exercise the production Expo bundle in an isolated local Chrome context.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const accounts=process.argv.includes('--accounts');
const root=path.resolve(accounts?'dist-accounts':'dist');
const target=path.resolve('../docs/genesis/screens');
const types={'.html':'text/html','.js':'text/javascript','.ttf':'font/ttf','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const filename=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 const file=filename===root?path.join(root,'index.html'):filename;
 if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)
});
async function run(){
 fs.mkdirSync(target,{recursive:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>{console.error(e.message.slice(0,300));errors.push(e.message)});
 const url='http://127.0.0.1:'+server.address().port;
 if(process.argv.includes('--keyboard')){
  await require('./verify-keyboard.cjs')(page,url,target);
  assert.deepEqual(errors,[]);
  return;
 }
 if(process.argv.includes('--layouts')){
  await require('./verify-layout.cjs')(browser,url,target);
  return;
 }
 if(accounts){
  await require('./verify-accounts.cjs')(page,url,target);
  assert.deepEqual(errors,[]);
  console.log('Account journeys passed');
  return;
 }
 const text=t=>page.getByText(t,{exact:true}).filter({visible:true}).first();
 const click=async t=>text(t).click();
 const tab=async name=>page.getByRole('tab',{name,exact:true}).click();
 const button=name=>page.getByRole('button',{name,exact:true});
 const shot=async name=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(160);await page.screenshot({path:path.join(target,name+'.png')})};
 await page.goto(url);
 await text('Start lesson').waitFor();
 console.log('Browser',browser.version(),'first Learn render at',Math.round(await page.evaluate(()=>performance.now())),'ms (local web)');
 for(const [width,height] of [[360,800],[390,844],[412,915],[768,1024]]){
  await page.setViewportSize({width,height});
  for(const lang of ['en','ru','tg'])for(const theme of ['light','dark']){
   await page.evaluate(([l,t])=>{localStorage.setItem('lingora_language',l);localStorage.setItem('lingora.theme',t)},[lang,theme]);
   await page.reload();
   await text({en:'Start lesson',ru:'Начать урок',tg:'Оғози дарс'}[lang]).waitFor();
   await shot('learn-'+width+'-'+lang+'-'+theme);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
 }
 await page.setViewportSize({width:390,height:844});
 const start=Date.UTC(2026,11,15,15);
 await page.clock.setFixedTime(new Date(start));
 await page.evaluate(()=>{localStorage.setItem('lingora_language','en');localStorage.setItem('lingora.theme','light')});
 await page.reload();
 await click('Start lesson'); await text('Execution Lens').waitFor();
 await click('Next');await click('Next');await shot('lens');
 await click('Next');await click('Try it yourself');
 await click('Milk');await click('Check answer');await text('Try again').waitFor();await shot('feedback');
 await click('Try again');await click('Tea');await click('Check answer');await click('Next');
 await page.reload();await click('Resume lesson');
 await page.getByRole('textbox').fill('B$seat');await click('Check answer');await click('Next');
 await page.getByRole('textbox').fill('A2-7');await click('Check answer');await click('Finish lesson');
 await text('Lesson complete').waitFor();
 await page.getByRole('button',{name:'Learn',exact:true}).click();
 await text('Solved · 3 / 10').waitFor();
 await page.getByRole('button',{name:'Start lesson',exact:true}).waitFor();
 await page.getByText(/^Next review · /).waitFor();
 await tab('Skills');await text('2 / 3').waitFor();await shot('skills');
 await tab('Review');await text('Ready for review · 0').waitFor();
 await tab('Learn');await button('Start lesson').click();
 await text('Build a running total').waitFor();
 for(let step=1;step<4;step++)await button('Next').click();
 await click('Try it yourself');
 const help='Read the operator between the variables.';
 // Simulate a quota failure. No hint should be disclosed without a successful write.
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key==='lingora.php.v1.guest'){
    Storage.prototype.setItem=set;
    throw new DOMException('Test storage limit','QuotaExceededError');
   }
   return set.call(this,key,value);
  };
 });
 await click('Hint 1 / 2');await page.getByRole('alert').waitFor();
 assert.equal(await text(help).count(),0);
 await click('Hint 1 / 2');await text(help).waitFor();
 await button('Back').click();await button('Resume lesson').waitFor();
 await page.reload();await click('Resume lesson');await text(help).waitFor();
 await shot('restored-hint');
 await click('32');await click('Check answer');await click('Next');
 await page.getByRole('textbox').fill('5');await click('Check answer');await click('Next');
 await page.getByRole('textbox').fill('Pay 13');await click('Check answer');await click('Finish lesson');
 await button('Learn').click();await text('Solved · 6 / 10').waitFor();
 await tab('Skills');await text('2 / 3').waitFor();
 assert.equal(await page.getByText('2 / 3',{exact:true}).count(),2);
 await page.clock.setFixedTime(new Date(start+599999));
 await page.reload();await tab('Review');await text('Ready for review · 0').waitFor();
 await page.clock.setFixedTime(new Date(start+600000));
 await page.reload();await tab('Review');await text('Ready for review · 2').waitFor();
 await text('Try again without the earlier feedback.').waitFor();
 await shot('review-due');
 await button('Review').last().click();await text('32').waitFor();
 assert.equal(await text(help).count(),0);
 await click('32');await click('Check answer');await click('Next');
 await text('Ready for review · 1').waitFor();
 await tab('Skills');await text('3 / 3').waitFor();
 assert.equal(await page.getByText('3 / 3',{exact:true}).count(),3);
 assert.equal(await page.getByText('0 / 3',{exact:true}).count(),2);
 await tab('Studio');await page.getByRole('textbox').fill('<?php\necho 42;');await click('Save draft');await text('Saved locally').waitFor();
 await page.reload();await tab('Studio');await text('Saved locally').waitFor();
 assert.equal(await page.getByRole('textbox').inputValue(),'<?php\necho 42;');await shot('studio');
 const tabKey=await button('Tab').boundingBox();
 const braces=await button('{}').boundingBox();
 assert.equal(tabKey.y,braces.y);
 assert(tabKey.width>=48 && tabKey.height>=48);
 await page.getByRole('textbox').fill('<?php\necho 17;');
 await click('Undo');assert.equal(await page.getByRole('textbox').inputValue(),'<?php\necho 42;');
 await click('Redo');assert.equal(await page.getByRole('textbox').inputValue(),'<?php\necho 17;');
 await click('Reset draft');await click('Cancel');
 assert.equal(await page.getByRole('textbox').inputValue(),'<?php\necho 17;');
 await button('Dark').click();
 await page.waitForFunction(()=>localStorage.getItem('lingora.editor.theme')==='dark');
 assert.equal(await page.evaluate(()=>localStorage.getItem('lingora.theme')),'light');
 await page.reload();await tab('Studio');
 assert.equal(await page.getByRole('textbox').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(21, 26, 42)');
 await button('Use app theme').click();
 await tab('Profile');await click('Dark');await click('Тоҷикӣ');await text('Меҳмон').waitFor();await shot('profile-tg');
 await page.reload();await text('Меҳмон').waitFor();
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('lingora_language'),localStorage.getItem('lingora.theme')]),['tg','dark']);
 await require('./verify-layout.cjs')(browser,url,target);
 await require('./verify-resume.cjs')(browser,url,target);
 await require('./verify-tabs.cjs')(browser,url);
 await require('./verify-plan.cjs')(browser,url,target);
 await require('./verify-course.cjs')(browser,url,target);
 const keyboardPage=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 keyboardPage.setDefaultTimeout(6000);
 keyboardPage.on('pageerror',e=>errors.push(e.message));
 await require('./verify-keyboard.cjs')(keyboardPage,url,target);
 assert.deepEqual(errors,[]);console.log('Browser journeys passed');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
