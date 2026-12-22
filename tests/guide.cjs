const assert = require('node:assert/strict');

// Run in the offline context created by smoke.cjs, with the guide previously seen.
module.exports = async function checkGuide(p, url) {
  await p.setViewportSize({width:390, height:844});
  await p.goto(url+'?noopen&guide=10&lang=en', {waitUntil:'domcontentloaded'});
  await p.waitForSelector('#guide:not(.hide)');
  assert.equal(await p.textContent('#guideStep'), '10 / 19');
  await p.evaluate(()=>{ S.voiceSex='f'; S.voice=true; S.guideAuto=false; });
  await p.locator('#guideListen').tap();
  await p.waitForFunction(()=>voiceEl && voiceEl.currentTime>0);
  await p.evaluate(()=>{window.lastClip=voiceEl;});
  await p.setViewportSize({width:375,height:720});
  await p.waitForTimeout(200);
  assert.ok(await p.evaluate(()=>voiceEl===window.lastClip));
  await p.locator('#guideLang').tap();
  assert.equal(await p.evaluate(()=>voiceEl),null);
  await p.locator('#langList .langRow').filter({hasText:'日本語'}).tap();
  await p.waitForFunction(()=>voiceEl?.src.endsWith('/voice/ja/guide-10.mp3') && voiceEl.currentTime>0);
  assert.ok(await p.isHidden('#langPick'));
  await p.locator('#guideBack').tap();
  assert.equal(await p.textContent('#guideStep'),'9 / 19');
  await p.locator('#guideNext').tap();
  const failures=await p.evaluate(()=>{
    const errors=[];
    $('guideSpot').style.transition=$('guideCard').style.transition='none';
    for (const [code] of LANGS) {
      uiLang=code;
      for (let i=0;i<19;i++) {
        guideShow(i);
        const step=GUIDE[i],r=guideRect(step),card=$('guideCard');
        const path='/voice/'+(code==='en'?'':code+'/')+'guide-'+(i+1)+'.mp3';
        if (!voiceEl?.src.endsWith(path)) errors.push(path);
        if (!$('guideHd').textContent || !$('guideTx').textContent) errors.push('missing text '+code+i);
        if (r.w<=14 || r.h<=14 || r.x>innerWidth || r.y>innerHeight) errors.push('missing target '+i);
        if (card.scrollWidth>card.clientWidth || card.getBoundingClientRect().bottom>innerHeight) errors.push('overflow '+code+i);
        if (step.preview && $('guideDemo').children.length!==3) errors.push('preview '+i);
      }
    }
    return errors;
  });
  assert.deepEqual(failures,[]);
  await p.locator('#guideNext').tap();
  assert.deepEqual(await p.evaluate(()=>[guideAt,phase,coverOpen,voiceEl]),[-1,'chart',false,null]);
  assert.deepEqual(await p.evaluate(()=>{
    muted=true;guideStart(true);
    const state=[voiceEl,$('guideListen').hidden];
    muted=false; S.voice=false; guideShow(1);
    state.push(voiceEl,$('guideListen').hidden);
    guideEnd();
    return state;
  }), [null,true,null,true]);
  const checked = await p.evaluate(async()=>{
    const audio=new OfflineAudioContext(1,1,24000);
    let count=0;
    for (const [code] of LANGS) {
      for (let n=1;n<=20;n++) {
        const path='voice/'+(code==='en'?'':code+'/')+'guide-'+n+'.mp3';
        const response=await caches.match(path);
        if (!response?.ok) throw Error('Missing offline recording '+path);
        const decoded=await audio.decodeAudioData(await response.arrayBuffer());
        if (decoded.duration<1 || !decoded.getChannelData(0).some(s=>Math.abs(s)>0.01)) throw Error('Invalid audio '+path);
        count++;
      }
    }
    return count;
  });
  assert.equal(checked,200);
  console.log('All 200 guide recordings decoded offline');
};
