const assert = require('node:assert/strict');
module.exports = async function verifyTabs(browser, url) {
  const context = await browser.newContext({viewport:{width:360,height:800},reducedMotion:'reduce'});
  context.setDefaultTimeout(6000);
  const pages = await Promise.all([context.newPage(),context.newPage()]);
  const errors=[];
  const button = (page,name)=>page.getByRole('button',{name,exact:true});
  const tab = (page,name)=>page.getByRole('tab',{name,exact:true}).click();
  const textbox = page=>page.getByRole('textbox',{name:'main.php'});
  const read = ()=>pages[0].evaluate(()=>JSON.parse(localStorage.getItem('lingora.php.v1.guest')));
  try {
    await Promise.all(pages.map(async page=>{
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);
      await button(page,'Start lesson').click();
      await page.getByText('Execution Lens',{exact:true}).waitFor();
    }));
    // Both tabs must be inside the walkthrough before either publishes a step.
    await Promise.all(pages.map(async page=>{
      for(let i=0;i<3;i++)await button(page,'Next').click();
      await button(page,'Try it yourself').click();
      await page.getByRole('radio',{name:'Tea',exact:true}).click();
    }));
    await Promise.all(pages.map(page=>button(page,'Check answer').dblclick()));
    await Promise.all(pages.map(page=>page.getByText(/^(Correct|Another tab recorded)/).waitFor()));
    const winner=await button(pages[0],'Next').isVisible()?pages[0]:pages[1];
    const loser=pages.find(p=>p!==winner);
    await loser.getByText(/Another tab recorded/).waitFor();
    const first=Object.values(await read())[0];
    assert.equal(first.attempts,1);
    assert.equal(first.events.length,1);
    assert.match(first.events[0].id,/^[0-9a-f-]{36}$/);
    await button(loser,'Try again').click();
    await loser.getByRole('radio',{name:'Tea',exact:true}).click();
    await button(winner,'Next').click();
    await winner.getByRole('textbox').fill('B$seat');
    await Promise.all(pages.map(page=>button(page,'Check answer').click()));
    await Promise.all(pages.map(page=>page.getByText('Correct',{exact:true}).waitFor()));
    const records=Object.values(await read());
    assert.deepEqual(records.map(e=>e.attempts).sort(),[1,2]);
    assert.equal(new Set(records.flatMap(e=>e.events.map(a=>a.id))).size,3);
    await Promise.all(pages.map(async(page,i)=>{
      await button(page,'Back').click();
      await tab(page,'Studio');
      await textbox(page).fill('version '+i);
    }));
    await Promise.all(pages.map(page=>button(page,'Save draft').click()));
    await Promise.all(pages.map(page=>page.getByText(/^(Saved locally|This draft changed elsewhere)/).waitFor()));
    const conflict=await button(pages[0],'Load latest draft').isVisible()?pages[0]:pages[1];
    await button(conflict,'Load latest draft').waitFor();
    const copy=await textbox(conflict).inputValue();
    await conflict.reload();
    await tab(conflict,'Studio');
    const primary=await textbox(conflict).inputValue();
    assert.deepEqual([primary,copy].sort(),['version 0','version 1']);
    await button(conflict,'Saved versions · 1').click();
    await conflict.getByRole('button',{name:/Open version 1/}).click();
    assert.equal(await textbox(conflict).inputValue(),copy);
    assert.equal(await conflict.evaluate(()=>localStorage.getItem('lingora.php.v1.guest.main.php')),primary);
    assert.deepEqual(errors,[]);
    console.log('Concurrent answers, double tap and Studio recovery passed');
  } finally {await context.close()}
};
