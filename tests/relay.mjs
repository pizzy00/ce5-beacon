import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import worker, {issue, BoardBox} from "../relay/worker.mjs";
const trip = {id:"test-123", n:"LUNAR PILOT", d:"SIRIUS"};
assert.deepEqual(JSON.parse(issue({...trip, note:"private", lat:5}).body), trip);
assert.equal(issue({...trip, d:"UNKNOWN"}), null);
assert.equal(issue({id:"visit-2", v:1, l:"fr", day:"2026-12-21"}).title, "VISIT");
assert.equal(issue({id:"test-1", n:"STAR PILOT", txt:"MORE STARS"}).title, "IDEA");
const run = {id:"lab-1", lab:1, p:"0123456789abcdef", q:Array(6).fill([3,1]), one:[5,0], two:[5,5]};
assert.deepEqual(JSON.parse(issue({...run, note:"private", n:"NAME"}).body), run);
for (const bad of [{p:"x"}, {q:[[3,1]]}, {q:Array(6).fill([3,4])}, {one:[5,"1"]}, {two:null}]) assert.equal(issue({...run, ...bad}), null);
assert.equal(issue({id:"lab-2", lab:2, k:"a".repeat(32)}).title, "LAB");
assert.equal(issue({id:"lab-2", lab:2, k:"short"}), null);
// the letterbox, on a real SQLite table
const db = new DatabaseSync(":memory:");
const sql = {exec: (q, ...a) => { const st = db.prepare(q); const rows = /^SELECT/.test(q) ? st.all(...a) : (st.run(...a), []); return {toArray: () => rows}; }};
const theBox = new BoardBox({storage: {sql}});
const env = {PULL_KEY:"mock", BOARD_LIMIT:{limit:async()=>({success:true})},
  BOARD_BOX:{idFromName:n=>n, get:()=>({fetch:(u,o)=>theBox.fetch(new Request(u,o))})}};
const send = async (bindings, origin = "https://pizzy00.github.io", data = trip) => {
  const body = JSON.stringify(data);
  const headers = {origin, "Content-Type":"application/json", "Content-Length":String(body.length), "CF-Connecting-IP":"192.0.2.1"};
  return worker.fetch(new Request("https://example.invalid/board",{method:"POST",headers,body}),bindings);
};
const collect = (path, key, data) => worker.fetch(new Request("https://example.invalid"+path,
  {method:data?"POST":"GET", headers:key?{Authorization:"Bearer "+key}:{}, body:data?JSON.stringify(data):undefined}), env);
globalThis.fetch = async () => { throw new Error("the relay must not call out"); };
assert.equal((await send({})).status,503);
assert.equal((await send(env,"https://example.invalid")).status,403);
assert.equal((await send({...env, BOARD_LIMIT:{limit:async()=>({success:false})}})).status,429);
assert.equal((await send(env,undefined,{...trip,d:"UNKNOWN"})).status,422);
assert.equal((await send(env)).status,201);
assert.equal((await send(env)).status,201);                    // the same trip sent twice is held once
assert.equal((await send(env,undefined,run)).status,201);
const seen = await worker.fetch(new Request("https://example.invalid/board",{headers:{origin:"https://pizzy00.github.io"}}),env), shown = (await seen.json()).trips;
assert.equal(seen.status,200); assert.equal(seen.headers.get("Access-Control-Allow-Origin"),"https://pizzy00.github.io");
assert.equal(shown.length,1); assert.deepEqual(Object.keys(shown[0]).sort(),["d","n","t"]); assert.equal(shown[0].d,"SIRIUS");   // trips only: no ids, no visits, no lab rows
assert.equal((await worker.fetch(new Request("https://example.invalid/board"),env)).status,403);
for (const key of ["", "wrong", "undefined"]) for (const path of ["/pull","/ack"]) assert.equal((await collect(path,key)).status,403);
assert.equal((await worker.fetch(new Request("https://example.invalid/pull",{headers:{Authorization:"Bearer undefined"}}),{...env,PULL_KEY:undefined})).status,403);
const got = (await (await collect("/pull","mock")).json()).posts;
assert.deepEqual(got.map(x=>x.title),["TRIP · SIRIUS","LAB"]);
assert.deepEqual(JSON.parse(got[0].body),trip);
for (const bad of [{}, {upto:"9"}, {upto:0}, {upto:1.5}]) assert.equal((await collect("/ack","mock",bad)).status,422);
assert.deepEqual(await (await collect("/ack","mock",{upto:got[0].seq})).json(),{left:1});
assert.deepEqual((await (await collect("/pull","mock")).json()).posts.map(x=>x.title),["LAB"]);
db.exec("WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM c WHERE i<5000) INSERT INTO box (id,t,title,body) SELECT 'fill'||i,0,'VISIT','{}' FROM c");
assert.equal((await send(env,undefined,{...trip,id:"over"})).status,503);   // a full box refuses, and the phone keeps the post
console.log("Relay checks passed: posting, refusing, collecting and emptying the box.");
