// Optional server-side board writer. Never load this module in the page.
const origin = "https://pizzy00.github.io";
const endpoint = "https://api.github.com/repos/pizzy00/ce5-board/issues";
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
export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store"
    };
    const reply = status => new Response(null, {status, headers});
    if (request.headers.get("Origin") !== origin || new URL(request.url).pathname !== "/board") return reply(403);
    if (request.method === "OPTIONS") return reply(204);
    if (request.method !== "POST") return reply(405);
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reply(415);
    const ip = request.headers.get("CF-Connecting-IP");
    if (!env.BOARD_SECRET || !env.BOARD_LIMIT || !ip) return reply(503);
    if (!(await env.BOARD_LIMIT.limit({key: ip})).success) return reply(429);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > 2048) return reply(413);
    const payload = issue(await request.json().catch(() => null));
    if (!payload) return reply(422);
    try {
      const response = await fetch(endpoint, {
        method: "POST", redirect: "error",
        headers: {Authorization: "Bearer " + env.BOARD_SECRET, "Content-Type": "application/json",
          "User-Agent": "CE5-Beacon-Board", Accept: "application/vnd.github+json"},
        body: JSON.stringify(payload)
      });
      return reply(response.status === 201 ? 201 : 502);
    } catch { return reply(502); }
  }
};
