const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const times = ['2026-01-18T21:00','2026-01-18T22:00','2026-01-18T23:00','2026-01-19T00:00','2026-01-19T01:00'];
const now = new Date(2026,0,18,15);
let spot = {la:40,lo:-86}, alerts = 0, cover = [5,null,null,null,null], cancel = false;
const worker = vm.createContext({
  self: {addEventListener(){},registration:{async showNotification(){ alerts++; }}},
  fetch: async () => {
    if (cancel) spot = null;
    return {ok:true, json:async()=>({hourly:{time:times,cloud_cover:cover}})};
  }
});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'), worker);
worker.remLoad = async () => spot && {...spot};
worker.remSave = async value => { spot = value; };
(async()=>{
  await worker.remCheck(now);
  assert.equal(alerts,0);
  cancel = true;
  cover = [10,12,14,10,12];
  await worker.remCheck(now);
  assert.equal(alerts,0);
  assert.equal(spot,null);
  cancel = false;
  spot = {la:40,lo:-86};
  await worker.remCheck(now);
  await worker.remCheck(now);
  assert.equal(alerts,1);
  console.log('Reminder tests passed for partial forecasts, cancellation and repeat checks.');
})().catch(e => { console.error(e); process.exitCode=1; });
