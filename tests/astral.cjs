const assert=require('node:assert/strict');

module.exports=async function testAstral(p,url,shot=async()=>{}) {
  await p.setViewportSize({width:390,height:844});
  await p.goto(url+'?noopen&astral=1&lang=en',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#astralPick:not(.hide)');
  await p.waitForTimeout(600);
  const original=await p.evaluate(()=>[TARGET,phase,wakeWant]);
  await shot('start');
  assert.equal(await p.inputValue('#astralDest'),'saturn');
  await p.locator('#astralListen').tap();
  await p.waitForFunction(()=>voiceEl?.src.endsWith('/voice/guide-20.mp3') && voiceEl.currentTime>0);
  await p.locator('#astralStart').tap();
  await p.waitForTimeout(800);
  await shot('saturn');
  assert.equal(await p.evaluate(()=>window.astral.viewing && !voiceEl),true);
  await p.locator('#astralPause').tap();
  const pixels=()=>p.evaluate(()=>$('astralScene').toDataURL());
  const still=await pixels();
  await p.waitForTimeout(280);
  assert.ok(still===await pixels());
  await p.locator('#astralPause').tap();
  await p.waitForTimeout(700);
  assert.ok(still!==await pixels());
  await p.locator('#astralReturn').tap();
  for(const name of ['mercury','venus','earth','moon','mars','jupiter','uranus','neptune','site-giza','point']){
    await p.selectOption('#astralDest',name);
    assert.ok(await p.evaluate(()=>{
      const c=$('astralScene');
      const [r,g,b]=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
      return r+g+b>30;
    }),name);
    if (name==='jupiter') await shot(name);
  }
  await p.fill('#astralLat','95');
  await p.locator('#astralStart').tap();
  assert.ok(await p.textContent('#astralError'));
  assert.ok(!await p.evaluate(()=>window.astral.viewing));
  await p.locator('#astralMap').tap();
  assert.ok(Math.abs(Number(await p.inputValue('#astralLon')))<2);
  await p.fill('#astralLat','35.68');
  await p.fill('#astralLon','139.69');
  await shot('point');
  await p.locator('#astralStart').tap();
  await p.waitForTimeout(750);
  await shot('earth');
  await p.keyboard.press('Escape');
  assert.ok(!await p.evaluate(()=>window.astral.viewing));
  await p.keyboard.press('Escape');
  assert.ok(await p.isHidden('#astralPick'));
  assert.deepEqual(await p.evaluate(()=>[TARGET,phase,wakeWant]),original);
  await p.locator('#bInfo').tap();
  await p.locator('#bAstralInfo').tap();
  assert.ok(await p.isVisible('#astralPick'));
  await p.locator('#astralClose').tap();
  await p.setViewportSize({width:320,height:640});
  await p.locator('#bAstral').tap();
  for(const lang of ['es','ja','ar','hi','pt','zh','de','ru','fr']){
    const layout=await p.evaluate(lang=>{
      uiLang=lang;applyLang();
      const card=$('astralCard');
      return [card.scrollWidth-card.clientWidth,$('astralTitle').textContent];
    },lang);
    assert.equal(layout[0],0,lang);
    assert.notEqual(layout[1],'Astral projection');
  }
  await p.locator('#astralClose').tap();
  console.log('Astral loop, map, pause, exit and ten language layouts passed');
};
