/* CE-5 Beacon service worker.
   The console has to come up with no signal at all: the shell, the imagery, the dictionaries
   and the two data files are all held locally. Live things (the travellers board, the satellite
   tiles of your own roof) are tried on the network first and simply fall away when there is none. */

const VER = "ce5-v104";
const SHELL = VER + "-shell";
const LIVE = VER + "-live";

/* everything the experience needs to run alone */
const PRECACHE = [
  "./",
  "./index.html",
  "./stats.html",
  "./astral.js?v=2",
  "./lab.js?v=4",
  "./sense.js?v=1",
  "./styles.css?v=59",
  "./manifest.json",
  "./vendor/leaflet/leaflet.js?v=1",
  "./vendor/leaflet/leaflet.min.css?v=1",
  "./vendor/three/three.min.js?v=1",
  "./bridge.js?v=3",
  "./room.js?v=3",
  "./earthgl.js?v=2",
  "./vendor/peerjs/peerjs.min.js?v=1",
  "./audio/bridge.ogg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./earth/day.jpg",
  "./earth/night.jpg",
  "./earth/clouds.jpg",
  "./earth/moon.jpg",
  "./sky/hudf.jpg",
  "./species/greys-f.jpg", "./species/greys-m.jpg", "./species/nordics-f.jpg", "./species/nordics-m.jpg", "./species/sirians-f.jpg", "./species/sirians-m.jpg", "./species/arcturians-f.jpg", "./species/arcturians-m.jpg", "./species/lyrans-f.jpg", "./species/lyrans-m.jpg", "./species/orion-f.jpg", "./species/orion-m.jpg", "./species/andromedans-f.jpg", "./species/andromedans-m.jpg", "./species/reptilians-f.jpg", "./species/reptilians-m.jpg", "./species/eben-f.jpg", "./species/eben-m.jpg", "./species/archquloid-f.jpg", "./species/archquloid-m.jpg", "./species/quadloid-f.jpg", "./species/quadloid-m.jpg", "./species/trantaloid-f.jpg", "./species/trantaloid-m.jpg", "./species/trantmask-f.jpg", "./species/trantmask-m.jpg", "./species/plejaren-f.jpg", "./species/plejaren-m.jpg", "./species/oriongrey-f.jpg", "./species/oriongrey-m.jpg",
  "./voice/sys-zeta.mp3", "./voice/sys-plei.mp3", "./voice/sys-siri.mp3", "./voice/sys-arct.mp3", "./voice/sys-vega.mp3", "./voice/sys-orio.mp3", "./voice/sys-andr.mp3", "./voice/sys-proc.mp3", "./voice/sys-drac.mp3", "./voice/sys-erid.mp3", "./voice/sys-acen.mp3",
  "./voice/f/sys-zeta.mp3", "./voice/f/sys-plei.mp3", "./voice/f/sys-siri.mp3", "./voice/f/sys-arct.mp3", "./voice/f/sys-vega.mp3", "./voice/f/sys-orio.mp3", "./voice/f/sys-andr.mp3", "./voice/f/sys-proc.mp3", "./voice/f/sys-drac.mp3", "./voice/f/sys-erid.mp3", "./voice/f/sys-acen.mp3",
  ...["", "de/", "es/", "fr/", "ja/", "pt/", "ru/", "zh/", "hi/", "ar/"].flatMap(folder =>
    Array.from({ length: 20 }, (_, i) => "./voice/" + folder + "guide-" + (i + 1) + ".mp3")),
  "./pursue.json",
  "./uso.json",
  "./lang/es.json", "./lang/fr.json", "./lang/pt.json", "./lang/de.json", "./lang/zh.json",
  "./lang/ru.json", "./lang/ja.json", "./lang/hi.json", "./lang/ar.json",
  "./photos/mm3-launch-2019.jpg", "./photos/mm3-launch-2025.jpg", "./photos/mm3-reentry.jpg",
  "./photos/mm3-silo-1989.jpg", "./photos/mm3-silo-2012.jpg", "./photos/peacekeeper-cold.jpg",
  "./photos/peacekeeper-launch.jpg", "./photos/titan-silo.jpg",
  "./photos/trident-nebraska-2008.jpg", "./photos/trident-rhodeisland-2019.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => {
      /* four at a time, so the page's own requests (the splash portrait, the maps) are never queued behind a hundred of
         ours on a first visit; one bad file must not sink the whole install */
      const q = PRECACHE.slice();
      const worker = () => (q.length ? c.add(new Request(new URL(q.shift(), self.registration.scope), {cache:"reload"})).catch(() => null).then(worker) : Promise.resolve());
      return Promise.all([worker(), worker(), worker(), worker()]).then(async () => {
        // A failed essential download must not evict the last working offline version.
        for (const key of ["./", "./styles.css?v=59", "./astral.js?v=2", "./vendor/leaflet/leaflet.js?v=1"]) {
          if (!await c.match(key)) throw new Error("Incomplete offline install");
        }
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^ce5-v\d+-(shell|live)$/.test(k) && k !== SHELL && k !== LIVE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "skipWaiting") return self.skipWaiting();
  if (e.data && "remind" in e.data) e.waitUntil(e.data.remind
    ? (e.data.remind.keepLast ? remLoad().then((cur) => remSave({ la: e.data.remind.la, lo: e.data.remind.lo, last: (cur && cur.last) || "" }))
      : remSave({ la: e.data.remind.la, lo: e.data.remind.lo, last: "" }))
    : remSave(null));
});

/* v92: the good-night reminder. The spot comes from the page already rounded to a tenth of a degree and is kept here only. */
const REM = "ce5-remind", REM_URL = "ce5-remind-spot";
function remLoad() { return caches.open(REM).then((c) => c.match(REM_URL)).then((r) => (r ? r.json() : null)).catch(() => null); }
function remSave(o) {
  return caches.open(REM).then((c) => (o ? c.put(REM_URL, new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } })) : c.delete(REM_URL)));
}
function remDay(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function remMoon(ms) {                                           // how much of the Moon is lit, 0 to 1, from the mean month: near enough for "dim or bright"
  const age = (((ms / 86400000 - 10962.76) % 29.530589) + 29.530589) % 29.530589;   // days since the new Moon of 2000-01-06 18:14 UTC
  return (1 - Math.cos(2 * Math.PI * age / 29.530589)) / 2;
}
async function remCheck(now) {
  const o = await remLoad(); if (!o) return null;
  const d = now || new Date(), h = d.getHours();
  if (o.last === remDay(d) || h < 12 || h > 21) return null;     // once a day, and only between noon and 9 PM
  const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + o.la + "&longitude=" + o.lo +
    "&hourly=cloud_cover&timezone=auto&forecast_days=2", { cache: "no-store" });
  if (!r.ok) return null;
  const j = await r.json(), T = (j.hourly && j.hourly.time) || [], C = (j.hourly && j.hourly.cloud_cover) || [];
  const today = T.length ? T[0].slice(0, 10) : "", vals = [];
  T.forEach((t, i) => { const hh = +t.slice(11, 13); if (((t.slice(0, 10) === today && hh >= 21) || (t.slice(0, 10) !== today && hh <= 1 && vals.length < 5)) && typeof C[i] === "number" && isFinite(C[i])) vals.push(C[i]); });
  if (vals.length !== 5 || vals.some(v => v < 0 || v > 100)) return null;
  const cloud = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), lit = remMoon(d.getTime());
  if (cloud > 25 || lit > 0.6) return { ok: false, cloud, lit };
  const current = await remLoad();
  if (!current || current.la !== o.la || current.lo !== o.lo || current.last === remDay(d)) return null;
  await self.registration.showNotification("TONIGHT LOOKS GOOD", {
    body: "Clear sky after dark (about " + cloud + "% cloud) and " + (lit < 0.15 ? "almost no Moon" : "a dim Moon") + ". A good night for the beacon.",
    icon: "icon-192.png", badge: "icon-192.png", tag: "ce5-goodnight", data: { url: "./" } });
  const latest = await remLoad();
  if (latest && latest.la === o.la && latest.lo === o.lo) await remSave({...latest, last: remDay(d)});
  return { ok: true, cloud, lit };
}
self.addEventListener("periodicsync", (e) => { if (e.tag === "ce5-goodnight") e.waitUntil(remCheck().catch(() => null)); });
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((L) => (L.length ? L[0].focus() : self.clients.openWindow("./"))));
});

/* v100: phones ask for sound in pieces (a Range request). The cache holds whole files, so cut the piece here; a clip not held yet is fetched
   whole once, kept, and then cut. Safari will not play a whole file where it asked for a piece. */
async function ranged(req) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (!m || (!m[1] && !m[2])) return fetch(req);
  const shell = await caches.open(SHELL);
  let hit = await shell.match(req.url);
  if (!hit) {
    try {
      const res = await fetch(req.url);
      if (res.status !== 200) return res;
      hit = res.clone(); await shell.put(req.url, res).catch(() => {});
    } catch (e) { hit = await shell.match(req.url, { ignoreSearch: true }); if (!hit) return Response.error(); }
  }
  const type = hit.headers.get("content-type") || "application/octet-stream", b = await hit.blob(), size = b.size;
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size || from > to) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  return new Response(b.slice(from, to + 1, type), { status: 206, headers: { "Content-Type": type, "Accept-Ranges": "bytes",
    "Content-Length": String(to - from + 1), "Content-Range": "bytes " + from + "-" + to + "/" + size } });
}

function isLive(url) {                                           // the board and the maps: always try the sky first
  return /api\.github\.com|raw\.githubusercontent\.com|nominatim|arcgisonline|tile\./.test(url);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("X-CE5-Refresh")) return;
  const url = req.url;

  if (isLive(url)) {
    // The board's cache-buster changes on every visit. Keep one snapshot for offline use.
    const key = new URL(url);
    const board = key.origin === "https://raw.githubusercontent.com" && key.pathname === "/pizzy00/ce5-board/main/board.json";
    if (!board && !["api.github.com", "raw.githubusercontent.com"].includes(key.hostname)) return;
    if (board) key.search = "";
    e.respondWith(fetch(req).then(async res => {
      if (res.ok) {
        const copy = res.clone();
        await caches.open(LIVE).then(c => c.put(key.href, copy)).catch(() => {});
      }
      if (res.status >= 500 || res.status === 429) {
        const saved = await (await caches.open(LIVE)).match(key.href);
        if (saved) return saved;
      }
      return res;
    }).catch(async () => (await (await caches.open(LIVE)).match(key.href)) || Response.error()));
    return;
  }

  if (req.mode === "navigate") {
    // Keep the app and logbook independent. Shared session URLs may contain private parameters.
    const page = new URL(url);
    page.search = page.hash = "";
    const root = self.registration.scope;
    const home = page.href === root || page.href === new URL("index.html", root).href;
    const stats = page.href === new URL("stats.html", root).href;
    if (!home && !stats) return;
    const key = home ? root : page.href;
    const response = fetch(req).then(async res => {
      if (res.ok && !res.redirected && (res.headers.get("content-type") || "").includes("text/html")) {
        const copy = res.clone();
        await caches.open(SHELL).then(c => c.put(key, copy)).catch(() => {});
      }
      if (res.status >= 500 || res.status === 429) {
        const saved = await (await caches.open(SHELL)).match(key);
        if (saved) return saved;
      }
      return res;
    }).catch(async () => {
      const c = await caches.open(SHELL);
      return (await c.match(key)) || (home && await c.match("./index.html")) || Response.error();
    });
    e.respondWith(response);
    return;
  }

  if (url.startsWith(self.registration.scope) && req.headers.has("range")) { e.respondWith(ranged(req)); return; }
  if (url.startsWith(self.registration.scope)) {
    e.respondWith(
      caches.open(SHELL).then(async (shell) => {
        const hit = await shell.match(req);
        const net = fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => shell.match(req, { ignoreSearch: true }));
        return hit || net;
      })
    );
  }
});
