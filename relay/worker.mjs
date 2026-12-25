// The board's letterbox. The page drops a post in; the board's own GitHub Action collects the posts and empties the box.
// No GitHub credential lives here or in the page. Never load this module in the page.
const origin = "https://pizzy00.github.io";
const BOX_MAX = 5000, PAGE = 1000, SHOW = 20;      // posts held at most, handed over at once, and trips shown while they wait
const destinations = new Set([
  "ZETA RETICULI", "PLEIADES · TAYGETA", "SIRIUS", "ARCTURUS", "VEGA · LYRA",
  "ORION · RIGEL", "ANDROMEDA", "PROCYON", "THUBAN · DRACO", "40 ERIDANI A",
  "ALPHA CENTAURI B", "LUNA · FAR SIDE", "DEEP OCEAN", "BERMUDA TRIANGLE"
]);
const languages = new Set("en es fr pt de zh ru ja hi ar".split(" "));
const words = s => typeof s === "string" && /^[A-Z0-9 .'\u2019\u2014·À-ɏ-]+$/u.test(s);
export function issue(data) {
  if (!data || typeof data.id !== "string" || !/^[a-zA-Z0-9.-]{1,80}$/.test(data.id)) return null;
  const {id, v, day, l, n, d, txt, lab, p, q, one, two, k} = data;
  const format = (title, fields) => ({title, body: JSON.stringify(fields)});
  if (v === 1 && languages.has(l) && typeof day === "string" && /^\d{4}-\d\d-\d\d$/.test(day))
    return format("VISIT", {id, v, day, l});
  // Light Lab study: counts only, from people who said yes. lab 2 asks for a phone's own rows to be taken off.
  const pair = c => Array.isArray(c) && c.length === 2 && c.every(x => Number.isInteger(x) && x >= 0 && x <= 5) && c[1] <= c[0];
  if (lab === 1) return /^[0-9a-f]{16}$/.test(p) && Array.isArray(q) && q.length === 6 && q.every(c => pair(c) && c[0] === 3) && pair(one) && one[0] === 5 && pair(two) && two[0] === 5
    ? format("LAB", {id, lab, p, q, one, two}) : null;
  if (lab === 2) return /^[0-9a-f]{32}$/.test(k) ? format("LAB", {id, lab, k}) : null;
  if (!words(n) || n.trim().length < 2 || n.length > 24) return null;
  if (destinations.has(d)) return format("TRIP · " + d, {id, n, d});
  if (words(txt) && txt.trim().length >= 3 && txt.length <= 240)
    return format("IDEA", {id, n, txt});
  return null;
}
const same = async (a, b) => {          // compare digests, so the time taken says nothing about the key
  const h = async x => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
};
export class BoardBox {                 // one small table: posts in the order they arrived
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS box (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, t INTEGER, title TEXT, body TEXT)");
  }
  async fetch(request) {
    const path = new URL(request.url).pathname, q = (s, ...a) => this.sql.exec(s, ...a).toArray();
    if (path === "/add") {
      const {id, title, body} = await request.json();
      if (q("SELECT COUNT(*) AS n FROM box")[0].n >= BOX_MAX) return new Response(null, {status: 503});
      q("INSERT OR IGNORE INTO box (id, t, title, body) VALUES (?, ?, ?, ?)", id, Date.now(), title, body);
      return new Response(null, {status: 201});
    }
    if (path === "/pull") return Response.json({posts: q("SELECT seq, t, title, body FROM box ORDER BY seq LIMIT ?", PAGE)});
    if (path === "/recent") return Response.json({trips: q("SELECT t, body FROM box WHERE title LIKE 'TRIP%' ORDER BY seq DESC LIMIT ?", SHOW).map(x => { const {n, d} = JSON.parse(x.body); return {n, d, t: x.t}; })});
    const {upto} = await request.json().catch(() => ({}));
    if (!Number.isSafeInteger(upto) || upto < 1) return new Response(null, {status: 422});
    q("DELETE FROM box WHERE seq <= ?", upto);
    return Response.json({left: q("SELECT COUNT(*) AS n FROM box")[0].n});
  }
}
const box = (env, path, data) => env.BOARD_BOX.get(env.BOARD_BOX.idFromName("board"))
  .fetch("https://box" + path, data ? {method: "POST", body: JSON.stringify(data)} : undefined);
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/pull" || path === "/ack") {          // the board's Action only
      const key = request.headers.get("Authorization") || "";
      if (!env.PULL_KEY || !(await same(key, "Bearer " + env.PULL_KEY))) return new Response(null, {status: 403});
      if (path === "/pull" && request.method === "GET") return box(env, "/pull");
      if (path === "/ack" && request.method === "POST") return box(env, "/ack", await request.json().catch(() => ({})) || {});
      return new Response(null, {status: 405});
    }
    const headers = {
      "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store"
    };
    const reply = status => new Response(null, {status, headers});
    if (request.headers.get("Origin") !== origin || path !== "/board") return reply(403);
    if (request.method === "OPTIONS") return reply(204);
    if (request.method === "GET") {                     // trips not on the board yet: call-sign, destination and time, all public anyway
      try { return new Response(await (await box(env, "/recent")).text(), {headers: {...headers, "Content-Type": "application/json"}}); } catch { return reply(502); }
    }
    if (request.method !== "POST") return reply(405);
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reply(415);
    const ip = request.headers.get("CF-Connecting-IP");
    if (!env.BOARD_BOX || !env.BOARD_LIMIT || !ip) return reply(503);
    if (!(await env.BOARD_LIMIT.limit({key: ip})).success) return reply(429);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > 2048) return reply(413);
    const data = await request.json().catch(() => null), post = issue(data);
    if (!post) return reply(422);
    try { return reply((await box(env, "/add", {id: data.id, ...post})).status === 201 ? 201 : 503); }
    catch { return reply(502); }
  }
};
