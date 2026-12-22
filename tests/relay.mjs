import assert from "node:assert/strict";
import worker, {issue} from "../relay/worker.mjs";
const trip = {id:"test-123", n:"LUNAR PILOT", d:"SIRIUS"};
assert.deepEqual(JSON.parse(issue({...trip, note:"private", lat:5}).body), trip);
assert.equal(issue({...trip, d:"UNKNOWN"}), null);
assert.equal(issue({id:"visit-2", v:1, l:"fr", day:"2026-12-21"}).title, "VISIT");
assert.equal(issue({id:"test-1", n:"STAR PILOT", txt:"MORE STARS"}).title, "IDEA");
const env = {BOARD_SECRET:"mock", BOARD_LIMIT:{limit:async()=>({success:true})}};
const send = async (bindings, origin = "https://pizzy00.github.io") => {
  const body = JSON.stringify(trip);
  const headers = {origin, "Content-Type":"application/json", "Content-Length":String(body.length), "CF-Connecting-IP":"192.0.2.1"};
  return worker.fetch(new Request("https://example.invalid/board",{method:"POST",headers,body}),bindings);
};
let posts = 0;
globalThis.fetch = async (url, options) => {
  posts++;
  assert.equal(url, "https://api.github.com/repos/pizzy00/ce5-board/issues");
  assert.deepEqual(JSON.parse(options.body), issue(trip));
  return new Response(null,{status:201});
};
assert.equal((await send({})).status,503);
assert.equal((await send(env,"https://example.invalid")).status,403);
assert.equal((await send({...env, BOARD_LIMIT:{limit:async()=>({success:false})}})).status,429);
assert.equal((await send(env)).status,201);
assert.equal(posts,1);
console.log("Relay checks passed using a simulated GitHub response.");
