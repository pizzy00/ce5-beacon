/* CE-5 Beacon · the light lab (v101). Small honest experiments on your own mind, kept on this device.
   NO FAST FLASHING, ON PURPOSE. Flicker near 10 a second gives the strongest visions in the lab (Amaya 2023), and it sits inside the band that
   can set off a seizure (Fisher 2022: 3 to 60 a second). About half of light-sensitive people do not know they are, so a warning on a public
   page cannot protect them. The rules this file keeps, checked by t_lab.py:
     - the screen never swells more than once in ten seconds
     - its brightest is a tenth of full white (LUM), and it is never red
     - patterns drift slowly, with fewer than eight bright bands across
     - Ghost Flash shows one small dim dot, once or twice, then waits: never three flashes in a second
   The first, second and last of these are also proven for the formulas, in Lean 4: proofs/SafeLight.lean */
window.lab = (() => {
  const still = reduced || reducedPref;                          // someone who asked their phone for less motion gets the pattern standing still
  const KEY = "ce5.lab.v1", LUM = 0.10, SWELL = 10, FADE_IN = 4, BEAT = 10;
  const pick = $("labPick"), body = $("labBody"), card = $("labCard");
  const rows = () => storedList(KEY).filter((r) => r.t > 0 && r.s > 0 && r.f > 0);
  const save = (L) => { try { localStorage.setItem(KEY, JSON.stringify(L.slice(-200))); return true; } catch (e) { return false; } };
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");
  const KINDS = { tunnel: "TUNNEL", spiral: "SPIRAL", rays: "RAYS", web: "WEB", cells: "CELLS" };
  const SAW = { none: "NOTHING", colour: "COLOURS", snow: "SPECKS OR SNOW", shape: "SHAPES OR PATTERNS", scene: "A SCENE OR A FACE" };
  const HUES = [[38, "AMBER"], [65, "GOLD"], [140, "GREEN"], [185, "TEAL"], [225, "BLUE"], [275, "VIOLET"]];
  const EXP = {
    glow: { n: "SLOW GLOW", d: "The screen breathes one soft swell every ten seconds. Breathe with it: in as it grows, out as it fades. Eyes open or closed." },
    beat: { n: "BLIND BEAT", d: "Eyes closed, screen dark, a soft tone pulsing ten times a second. It is either perfectly steady or secretly uneven, and even the app does not tell you which until you have guessed." }
  };
  let EXT = null;                                                // sense.js plugs in here: camera, microphone, buzz
  let step = "home", st = {}, run = null, raf0 = 0, pat = { k: "tunnel", d: 2, w: 0, h: 225 }, patFor = 0, mapSel = 0;

  /* ---- colour: any hue, brought down to the same gentle brightness ---- */
  function linear(h) {                                           // a soft tint of the hue in linear light, scaled so its luminance is exactly LUM
    const f = (n) => { const k = (n + h / 30) % 12; return 0.5 - 0.38 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    const c = [f(0), f(8), f(4)].map((v) => Math.pow(v, 2.2)), l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return c.map((v) => v * LUM / l);
  }
  const enc = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  const tint = (h, k) => linear(h).map((v) => enc(v * k));
  /* ---- the swell: up for four seconds, down for six, no corners ---- */
  function swell(t) { const p = ((t % SWELL) + SWELL) % SWELL; return p < FADE_IN ? (1 - Math.cos(Math.PI * p / FADE_IN)) / 2 : (1 + Math.cos(Math.PI * (p - FADE_IN) / (SWELL - FADE_IN))) / 2; }

  /* ---- the pattern: plain stripes on the brain's own map of the eye. That map stretches the middle (a logarithm), so stripes there
          look like tunnels, rays and spirals out here (Ermentrout and Cowan 1979; Bressloff and Cowan 2001) ---- */
  const N = 176; let LR = null, TH = null, MK = null;
  function field() {
    if (LR) return; LR = new Float32Array(N * N); TH = new Float32Array(N * N); MK = new Float32Array(N * N);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const X = (x + 0.5) / N * 2 - 1, Y = (y + 0.5) / N * 2 - 1, r = Math.hypot(X, Y);
      LR[i] = Math.log(Math.max(0.06, r)); TH[i] = Math.atan2(Y, X);
      MK[i] = Math.max(0, Math.min(1, (r - 0.05) / 0.12)) * Math.max(0, Math.min(1, (1 - r) / 0.18));
    }
  }
  function wave(p, lr, th, ph) {                                 // the numbers keep every pattern under eight bright bands across (t_lab.py counts them)
    const a = 1.15 * p.d, q = th + p.w * lr * (p.k === "web" ? 0.3 : p.k === "cells" ? 0.25 : 0.9);
    if (p.k === "tunnel") return Math.cos(a * lr - ph + (p.w ? Math.sin(3 * th) * 0.8 * p.w : 0));
    if (p.k === "rays") return Math.cos((p.d + 2) * q + ph);
    if (p.k === "spiral") return Math.cos(a * lr + (p.w < 0 ? -1 : 1) * Math.min(4, p.d) * th - ph);
    if (p.k === "web") return Math.max(Math.pow(Math.abs(Math.cos((p.d + 2) * q / 2)), 10), Math.pow((1 + Math.cos(1.05 * p.d * lr - ph)) / 2, 5)) * 2 - 1;
    const n = p.d < 3 ? 4 : 6, k = n * 0.75;
    return ((Math.cos(n * q) + Math.cos(k * lr + n / 2 * q - ph) + Math.cos(k * lr - n / 2 * q - ph)) / 3 + 0.5) / 0.75 - 1;
  }
  function paint(cv, p, ph) {
    field(); if (cv.width !== N) cv.width = cv.height = N;
    const g = cv.getContext("2d"), im = g.createImageData(N, N), D = im.data, pal = []; for (let i = 0; i < 64; i++) pal.push(tint(p.h, i / 63));
    for (let i = 0, j = 0; i < N * N; i++, j += 4) {
      const v = (wave(p, LR[i], TH[i], ph) + 1) / 2, c = pal[Math.max(0, Math.min(63, Math.round(v * Math.sqrt(v) * MK[i] * 63)))];
      D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = c[2]; D[j + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  function patLoop() {
    cancelAnimationFrame(raf0); const cv = $("labPat"); if (!cv) return; let last = 0; const t0 = performance.now();
    const go = (now) => {
      if (!$("labPat") || step !== "mirror") return;
      if (now - last > 48) { last = now; paint(cv, pat, still ? 0 : (now - t0) / 1000 * 0.6); }
      if (!still) raf0 = requestAnimationFrame(go);
    }; go(performance.now());
  }

  /* ---- sound ---- */
  function beatTimes(secs, steady, rnd) {                        // ten a second on average either way; uneven gaps run from a quarter to one and three quarters
    const T = []; let t = 0.4; while (t < secs - 0.2) { T.push(t); t += (steady ? 1 : 0.25 + 1.5 * (rnd || Math.random)()) / BEAT; } return T;
  }
  function soundOn(exp, secs, steady) {
    if (muted) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume();
      const g = ac.createGain(), out = ac.createGain(), t0 = ac.currentTime + 0.1; g.gain.value = 0; out.gain.value = 1; g.connect(out); out.connect(master()); const os = [];
      for (const f of exp === "beat" ? [200] : [110, 164.8]) { const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(g); o.start(); os.push(o); }
      if (exp === "beat") for (const t of beatTimes(secs, steady)) {
        g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(0.09, t0 + t + 0.006); g.gain.setValueAtTime(0.09, t0 + t + 0.012); g.gain.linearRampToValueAtTime(0, t0 + t + 0.022);
      } else for (let t = 0; t < secs; t += 0.5) g.gain.linearRampToValueAtTime(0.004 + 0.03 * swell(t), t0 + t);
      return () => { try { out.gain.setTargetAtTime(0, ac.currentTime, 0.15); setTimeout(() => { os.forEach((o) => { try { o.stop(); } catch (e) {} }); out.disconnect(); }, 900); } catch (e) {} };
    } catch (e) { return null; }
  }
  function chime() {
    if (muted || !ac) return;
    try { [523.2, 784].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + 0.3 + i * 0.35; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0004, t + 1.6); o.connect(g); g.connect(master()); o.start(t); o.stop(t + 1.7); }); } catch (e) {}
  }

  /* ---- a session: its length is secret, so the time you feel is a real measurement ---- */
  function begin() {
    const secs = Math.round(90 + Math.random() * 120), steady = Math.random() < 0.5;
    ambStop(); step = "run"; run = { exp: st.exp, secs, steady, t0: Date.now(), h: st.h, off: soundOn(st.exp, secs, steady) }; wakeOn(); render();
    const face = $("labFace"); clearTimeout(run.t); run.t = setTimeout(() => end(true), secs * 1000);
    if (st.exp === "glow") { const go = () => { if (!run) return; const k = swell((Date.now() - run.t0) / 1000), c = tint(run.h, k); face.style.background = "rgb(" + c + ")"; raf0 = requestAnimationFrame(go); }; go(); if (st.bz) breathBuzz(); }
  }
  function breathBuzz() {                                        // eyes closed, you can still follow: it grows for the four seconds in, one tick turns you, then quiet for the way out
    const P = []; for (let i = 0; i < 10; i++) { const on = 12 + i * 12; P.push(on, 400 - on); } P.push(30);
    const go = () => { if (!run) return; buzzRaw(P); run.bt = setTimeout(go, SWELL * 1000 - ((Date.now() - run.t0) % (SWELL * 1000))); }; go();
  }
  function halt() { if (!run) return null; const r = run; run = null; clearTimeout(r.t); if (r.bt) { clearTimeout(r.bt); buzzRaw(0); } cancelAnimationFrame(raf0); if (r.off) r.off(); wakeOff(); ambStart(); return r; }
  function end(full) {
    const r = halt(); if (!r) return; const s = Math.round((Date.now() - r.t0) / 1000);
    if (!full && s < 30) { step = "home"; st = { say: "STOPPED. NOTHING SAVED: IT NEEDS AT LEAST HALF A MINUTE." }; return render(); }
    if (full) chime(); step = "after"; st = { exp: r.exp, s, steady: r.steady, c0: st.c0, saw: [], f: 0, c1: 0, g: "" }; render();
  }

  /* ---- numbers ---- */
  const mean = (L) => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0);
  function tail(n, k) { let p = 0, c = 1; for (let i = 0; i <= n; i++) { if (i) c = c * (n - i + 1) / i; if (i >= k) p += c; } return p / Math.pow(2, n); }   // chance of k or more right out of n coin tosses
  function reading(L) {
    const out = [], g = L.filter((r) => r.e === "glow"), b = L.filter((r) => r.e === "beat"), x = (Q) => mean(Q.map((r) => r.f / r.s));
    if (g.length) out.push("SLOW GLOW, " + g.length + ": A MINUTE FELT LIKE " + mmss(60 * x(g)));
    if (b.length) {
      const S1 = b.filter((r) => r.b === "steady"), U = b.filter((r) => r.b === "uneven"), ok = b.filter((r) => r.g === r.b).length;
      out.push("BLIND BEAT, " + b.length + ": YOU TOLD STEADY FROM UNEVEN " + ok + " TIME" + (ok === 1 ? "" : "S") + " (GUESSING GETS HALF)" + (b.length >= 6 ? ". THE ODDS OF DOING THAT WELL BY LUCK: " + Math.round(100 * tail(b.length, ok)) + "%" : ""));
      if (S1.length > 2 && U.length > 2) out.push("A MINUTE FELT LIKE " + mmss(60 * x(S1)) + " WITH THE STEADY BEAT AND " + mmss(60 * x(U)) + " WITH THE UNEVEN ONE");
    }
    const c = L.filter((r) => r.c0 && r.c1); if (c.length > 2) { const d = mean(c.map((r) => r.c1 - r.c0)); out.push("CALM MOVED " + (d >= 0 ? "UP " : "DOWN ") + Math.abs(d).toFixed(1) + " OF 5 ON AVERAGE"); }
    if (L.length < 10) out.push("TEN SESSIONS OR MORE AND THESE START TO MEAN SOMETHING");
    return out;
  }
  function forAI() {
    return "These are my own sessions from a phone app that runs small experiments on perception. Look for patterns I may have missed. Be honest, not flattering: say what is likely chance, what this data cannot show, and suggest one better test I could run on myself. Do not suggest strobe or flashing lights.\n" +
      "Columns: date, experiment, real seconds, felt seconds, what I saw with eyes closed, pattern, beat (steady or uneven, hidden from me), my guess, calm before and after (1 to 5), note.\n" +
      rows().map((r) => [new Date(r.t).toISOString().slice(0, 16), r.e, r.s, r.f, (r.saw || []).join("+"), r.p ? r.p.k : "", r.b || "", r.g || "", r.c0 || "", r.c1 || "", (r.note || "").replace(/[\r\n,]+/g, " ")].join(", ")).join("\n") +
      (ghosts().length ? "\nGhost Flash (one dot with two beeps, times I saw two dots, by gap in ms): " + pool(ghosts()).q.map((c, i) => GAPS[i] + " ms " + c[1] + "/" + c[0]).join(", ") + "; one beep " + pool(ghosts()).one.reverse().join("/") + "; real doubles " + pool(ghosts()).two.reverse().join("/") : "") + (EXT ? EXT.lines() : "");
  }

  /* ---- ghost flash: one dim dot, two beeps, and many brains see two dots (Shams 2000). A laptop version matched the lab (2025) ---- */
  const GKEY = "ce5.labghost.v1", GAPS = [50, 80, 110, 150, 200, 250];
  const ghosts = () => storedList(GKEY).filter((r) => r.t > 0 && Array.isArray(r.q) && r.q.length === GAPS.length);
  function deck() {                                              // gap of the second beep, or a check: [flashes, beeps, gap]
    const D = []; for (const g of GAPS) for (let i = 0; i < 3; i++) D.push([1, 2, g]); for (let i = 0; i < 5; i++) D.push([1, 1, 0]); for (let i = 0; i < 5; i++) D.push([2, 2, 110]);
    for (let i = D.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [D[i], D[j]] = [D[j], D[i]]; } return D;
  }
  let gh = null;
  function ghostBegin() {
    if (muted) return; ambStop(); step = "ghost"; gh = { D: deck(), i: 0, q: GAPS.map(() => [0, 0]), one: [0, 0], two: [0, 0], log: [] }; wakeOn(); render(); gh.t = setTimeout(ghostTrial, 1500);
  }
  function ghostHalt() { if (!gh) return; clearTimeout(gh.t); cancelAnimationFrame(gh.raf); gh = null; wakeOff(); ambStart(); }
  function ghostTrial() {
    if (!gh || !$("labDot")) return; const [fl, be, gap] = gh.D[gh.i], dot = $("labDot"), on = [];
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume();
      const T = ac.currentTime + 0.3, late = Math.min(0.4, ac.outputLatency || ac.baseLatency || 0), t0 = performance.now() + (T - ac.currentTime + late) * 1000;   // the dot waits for the sound to leave the speaker
      for (let i = 0; i < be; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = T + i * gap / 1000; o.frequency.value = 1000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.002); g.gain.setValueAtTime(0.16, t + 0.008); g.gain.linearRampToValueAtTime(0, t + 0.011); o.connect(g); g.connect(master()); o.start(t); o.stop(t + 0.02); }
      let k = 0, off = 0; const go = (now) => {
        if (!gh) return;
        if (off && now >= off) { dot.style.opacity = 0; off = 0; }
        if (!off && k < fl && now >= t0 + k * gap) { dot.style.opacity = 1; off = now + 14; on.push(now); k++; }
        if (k < fl || off || now < t0 + 400) { gh.raf = requestAnimationFrame(go); return; }
        gh.log.push(...on); $("labAsk").classList.remove("wait"); $("labAsk").querySelectorAll("button").forEach((b) => { b.disabled = false; });
      }; gh.raf = requestAnimationFrame(go);
    } catch (e) { ghostHalt(); step = "home"; st = { say: "THE SOUND WOULD NOT START ON THIS PHONE." }; render(); }
  }
  function ghostSay(n) {
    if (!gh || $("labAsk").classList.contains("wait")) return; const [fl, be, gap] = gh.D[gh.i], two = n === 2 ? 1 : 0;
    const c = fl === 2 ? gh.two : be === 1 ? gh.one : gh.q[GAPS.indexOf(gap)]; c[0]++; c[1] += two;
    $("labAsk").classList.add("wait"); $("labAsk").querySelectorAll("button").forEach((b) => { b.disabled = true; }); gh.i++; $("labCount").textContent = gh.i + " / " + gh.D.length;
    if (gh.i < gh.D.length) { gh.t = setTimeout(ghostTrial, 900); return; }
    const r = { t: Date.now(), q: gh.q, one: gh.one, two: gh.two }; ghostHalt(); try { localStorage.setItem(GKEY, JSON.stringify(ghosts().concat(r).slice(-60))); } catch (e) {} if (live() && study()) queue({ lab: 1, p: study().p, q: r.q, one: r.one, two: r.two }); chime(); step = "ghosted"; st = { g: r }; render();
  }
  const pool = (L) => { const o = { q: GAPS.map(() => [0, 0]), one: [0, 0], two: [0, 0] }; for (const r of L) { r.q.forEach((c, i) => { o.q[i][0] += c[0]; o.q[i][1] += c[1]; }); for (const k of ["one", "two"]) { o[k][0] += r[k][0]; o[k][1] += r[k][1]; } } return o; };
  function ghostRead(r) {
    const n = r.q.reduce((a, c) => a + c[0], 0), k = r.q.reduce((a, c) => a + c[1], 0), sh = (c) => (c[0] ? c[1] / c[0] : 0), f = k / n, base = sh(r.one);
    if (sh(r.two) < 0.4 && r.two[0]) return "HARD TO CALL: YOU OFTEN MISSED THE REAL DOUBLES TOO. TRY A DARKER ROOM, EYES ON THE CROSS.";
    if (base > 0.4) return "HARD TO CALL: YOU SAW DOUBLES EVEN WITH ONE BEEP. TRY AGAIN WHEN RESTED.";
    return f - base > 0.25 ? "SOUND CHANGED WHAT YOUR BRAIN SAW" : f - base > 0.1 ? "A LITTLE. SOUND NUDGED YOUR EYES" : "YOUR EYES HELD FIRM AGAINST THE SOUND";
  }
  function luck(r) {                                             // Fisher's exact test, one sided: this many doubles or more with the second beep, if the beep did nothing
    const n = r.q.reduce((a, c) => a + c[0], 0), k = r.q.reduce((a, c) => a + c[1], 0), m = r.one[0], K = k + r.one[1], N = n + m, lf = [0]; for (let i = 1; i <= N; i++) lf[i] = lf[i - 1] + Math.log(i);
    const C = (a, b) => (b < 0 || b > a ? -Infinity : lf[a] - lf[b] - lf[a - b]); let p = 0; for (let i = k; i <= Math.min(n, K); i++) p += Math.exp(C(n, i) + C(m, K - i) - C(N, K)); return Math.min(1, p);
  }
  const PLAN = 4, pct = (p) => (p < 0.001 ? "UNDER 1 IN 1,000" : p < 0.01 ? "ABOUT 1 IN " + Math.round(1 / p) : Math.round(100 * p) + "%");

  /* ---- the group study: only for adults who say yes, only runs made after that, only the counts. Hidden while the board has no relay ---- */
  const SKEY = "ce5.labstudy.v1"; let live = () => BOARD_HOME;
  const study = () => { try { const o = JSON.parse(localStorage.getItem(SKEY) || "null"); return o && /^[0-9a-f]{32}$/.test(o.k) && /^[0-9a-f]{16}$/.test(o.p) ? o : null; } catch (e) { return null; } };
  const hex = (b) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
  const queue = (o) => { const P = readPending(); P.push(Object.assign({ id: "lab-" + hex(crypto.getRandomValues(new Uint8Array(8))) }, o)); writePending(P.slice(-50)); flushPending(); };
  async function join() {                                        // the public code is a fingerprint of a secret kept here, so only this phone can ask for its rows to go
    const k = hex(crypto.getRandomValues(new Uint8Array(16))), p = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(k))).slice(0, 16);
    try { localStorage.setItem(SKEY, JSON.stringify({ k, p, t: Date.now() })); } catch (e) { st.err = "THIS BROWSER COULD NOT REMEMBER YOUR YES, SO NOTHING WILL BE SENT."; return render(); }
    go("ghostready", { say: "YOU ARE IN. RUNS FROM NOW ON JOIN THE STUDY." });
  }
  function leave() { const s = study(); if (!s) return; writePending(readPending().filter((x) => x.lab !== 1)); if (live()) queue({ lab: 2, k: s.k }); try { localStorage.removeItem(SKEY); } catch (e) {} go("home", { say: "YOU HAVE LEFT THE STUDY. NOTHING MORE IS SENT, AND YOUR ROWS COME OFF THE RESULTS." }); }
  const studyBox = () => (!live() ? "" : study() ? '<p class="labNote">YOU ARE IN THE GROUP STUDY. THIS RUN\'S COUNTS JOIN IT.</p>' + btn("leave", "LEAVE THE STUDY") : "<h3>HELP FIND OUT</h3><p>Nobody has checked whether this works the same on phones. You can add your runs, without your name.</p>" + btn("consent", "TELL ME MORE"));

  const bars = (o) => '<div class="labBars">' + GAPS.map((g, i) => '<div><i style="height:' + Math.round(100 * (o.q[i][0] ? o.q[i][1] / o.q[i][0] : 0)) + '%"></i><span>' + g + "</span></div>").join("") + '</div><p class="labNote">HOW OFTEN ONE DOT LOOKED LIKE TWO, BY THE GAP BETWEEN THE BEEPS (THOUSANDTHS OF A SECOND)</p>';

  /* ---- the map: five regions of pattern, one for everything else. Out from the middle = time felt longer ---- */
  const REG = ["tunnel", "spiral", "rays", "web", "cells", "open"], regOf = (r) => (r.p && KINDS[r.p.k] ? r.p.k : "open");
  const spot = (r, R) => { const i = REG.indexOf(regOf(r)), j = Math.abs(Math.sin(r.t / 977)) * 0.7 + 0.15, a = (i + j) / 6 * 2 * Math.PI - Math.PI / 2, q = Math.max(0.14, Math.min(0.96, 0.5 + 0.32 * Math.log2(r.f / r.s))) * R; return [Math.cos(a) * q, Math.sin(a) * q]; };
  function drawMap() {
    const cv = $("labMap"); if (!cv) return; const W0 = cv.clientWidth, D = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = W0 * D; const g = cv.getContext("2d"); g.scale(D, D); g.translate(W0 / 2, W0 / 2);
    const R = W0 / 2 - 24, L = rows(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "9px ui-monospace, Menlo, monospace";
    REG.forEach((k, i) => {
      const a = i / 6 * 2 * Math.PI - Math.PI / 2, b = a + Math.PI / 3, m = a + Math.PI / 6, n = L.filter((r) => regOf(r) === k).length;
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a, b); g.closePath(); g.fillStyle = n ? "rgba(120,150,255," + Math.min(0.2, 0.07 + n * 0.02) + ")" : "rgba(255,255,255,0.015)"; g.fill(); g.strokeStyle = "rgba(150,160,220,0.22)"; g.stroke();
      g.save(); g.rotate(m + Math.PI / 2 + (Math.sin(m) > 0.1 ? Math.PI : 0)); g.fillStyle = n ? "#cfd6ff" : "#666c8c"; g.fillText((KINDS[k] || "OPEN SKY") + (n ? "" : " · UNVISITED"), 0, Math.sin(m) > 0.1 ? R + 11 : -R - 11); g.restore();
    });
    g.setLineDash([3, 4]); g.strokeStyle = "rgba(255,196,107,0.5)"; g.beginPath(); g.arc(0, 0, R * 0.5, 0, 7); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.strokeStyle = "rgba(155,231,255,0.22)"; L.forEach((r, i) => { const p = spot(r, R); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();   // the road you took
    for (const r of L) { const p = spot(r, R), c = linear(r.p ? r.p.h : 50).map((v) => enc(Math.min(1, v * 6))); g.fillStyle = "rgb(" + c + ")"; g.beginPath(); g.arc(p[0], p[1], 2.5 + (r.saw || []).filter((x) => x !== "none").length * 1.1, 0, 7); g.fill(); if (r.t === mapSel) { g.strokeStyle = "#ffc46b"; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.stroke(); g.lineWidth = 1; } }
    cv.onclick = (e) => {
      const q = cv.getBoundingClientRect(), x = e.clientX - q.left - W0 / 2, y = e.clientY - q.top - W0 / 2; let best = null, bd = 24;
      for (const r of L) { const p = spot(r, R), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = r; } } if (!best) return; mapSel = best.t; sfx("key"); drawMap(); $("labOne").innerHTML = one(best);
    };
  }
  const one = (r) => "<b>" + EXP[r.e].n + "</b> · " + new Date(r.t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) + "<br>REAL " + mmss(r.s) + " · FELT " + mmss(r.f) + (r.p ? " · " + KINDS[r.p.k] : "") +
    "<br>SAW: " + ((r.saw || []).map((k) => SAW[k]).filter(Boolean).join(", ") || "NOT NOTED") + (r.b ? "<br>THE BEAT WAS " + r.b.toUpperCase() + (r.g ? ", YOU SAID " + r.g.toUpperCase() : "") : "") + (r.note ? "<br>" + esc(r.note) : "");

  /* ---- the pages ---- */
  const btn = (act, txt, cls) => '<button type="button" class="labBtn ' + (cls || "") + '" data-act="' + act + '">' + txt + "</button>";
  const chips = (name, list, on) => '<div class="labChips">' + list.map(([k, t]) => '<button type="button" class="labBtn labChip' + (on(k) ? " on" : "") + '" aria-pressed="' + !!on(k) + '" data-act="set" data-n="' + name + '" data-v="' + k + '">' + t + "</button>").join("") + "</div>";
  const five = [1, 2, 3, 4, 5].map((k) => [k, k === 1 ? "1 RESTLESS" : k === 5 ? "5 CALM" : String(k)]);
  const link = (u, t) => '<a href="' + u + '" target="_blank" rel="noopener">' + t + "</a>";
  const any = () => rows().length || ghosts().length || (EXT && EXT.count());   // anything of yours to copy or erase
  const PAGES = {
    home: () => "<p>Small experiments on your own mind, with light, sound and time. Try one, write down what happened, and a map of your inner sky fills in.</p>" + (st.say ? '<p class="labNote" role="status">' + st.say + "</p>" : "") +
      Object.keys(EXP).map((k) => '<button type="button" class="labRow" data-act="ready" data-v="' + k + '"><b>' + EXP[k].n + "</b><span>" + (k === "glow" ? "Light that breathes. Good to start with." : "A hidden rhythm. Can your mind tell?") + "</span></button>").join("") +
      '<button type="button" class="labRow" data-act="ghostready"><b>GHOST FLASH</b><span>One dot, two beeps. Can sound make you see light that is not there?</span></button>' +
      '<button type="button" class="labRow" data-act="mirror"><b>PATTERN MIRROR</b><span>The shapes people see behind closed eyes, drawn by the math of the brain.</span></button>' + (EXT ? EXT.rows() + "<h3>YOUR RECORD</h3>" : "") +
      '<button type="button" class="labRow" data-act="map"><b>MY MIND MAP</b><span>' + (rows().length ? rows().length + " SESSION" + (rows().length === 1 ? "" : "S") + " SO FAR" : "Six regions, all unvisited.") + "</span></button>" +
      '<button type="button" class="labRow" data-act="science"><b>WHAT THE RESEARCH SAYS</b><span>Light pulses, the pineal gland, other realities, AI.</span></button>' +
      '<p class="labNote">NO STROBE HERE: THE GLOW IS SLOW, AND GHOST FLASH AND READY, FIRE USE ONE SMALL DIM DOT. IF SCREENS HAVE EVER GIVEN YOU A SEIZURE, SKIP THOSE TWO. FOR FUN AND CURIOSITY, NOT TREATMENT. NEVER WHILE DRIVING. YOUR SESSIONS STAY ON THIS DEVICE.</p>',
    ready: () => "<p>" + EXP[st.exp].d + "</p><p>It lasts somewhere between a minute and a half and three and a half minutes. The length is secret, so afterwards you can say how long it <b>felt</b>.</p>" +
      (st.exp === "beat" && muted ? '<p class="labNote" role="status">THE SOUND IS OFF. TAP THE SPEAKER KEY ON THE CHART FIRST.</p>' : "") +
      (st.exp === "glow" ? "<h3>THE COLOUR</h3>" + chips("h", HUES.map(([h, t]) => [h, t]), (k) => st.h === k) + '<p class="labNote">AT NIGHT, AMBER AND GOLD DISTURB SLEEP LEAST. BLUE TELLS THE BODY IT IS DAY.</p>' + (buzzCan() ? "<h3>FOLLOW IT WITH YOUR EYES CLOSED</h3>" + chips("bz", [[1, "BUZZ WITH MY BREATH"], [0, "NO BUZZ"]], (k) => (st.bz || 0) === k) + '<p class="labNote">THE BUZZ GROWS AS YOU BREATHE IN. WHEN IT STOPS, BREATHE OUT.</p>' : "") : "") +
      "<h3>HOW CALM ARE YOU NOW?</h3>" + chips("c0", five, (k) => st.c0 === k) + (st.exp === "beat" && muted ? "" : btn("begin", "BEGIN", "main")) + btn("home", "BACK"),
    consent: () => "<p><b>What this is.</b> A small hobby study by the person who made this app. It is not a medical study, and no ethics board has reviewed it. The question: does Ghost Flash work on phones the way it does in labs?</p><p><b>What you do.</b> Run Ghost Flash as often as you like. A small dim dot blinks once or twice every few seconds, with beeps.</p>" +
      "<p><b>What is sent.</b> Only the counts from each run you make after saying yes: how many dots you saw at each beep gap. With them goes a random code, not your name, call-sign, notes, map or place. A small Cloudflare relay holds them until the board picks them up. It sees your internet address, as any website does, but does not save it. The counts are public.</p><p><b>The risks.</b> Little for most people. Flashing can cause seizures in a few, some of whom have never had one. This stays under the public limit of three flashes a second, but stop if you feel strange.</p>" +
      "<p><b>You are free to stop.</b> Leaving takes one tap. It also takes your rows off the results, though old public copies can linger. You gain nothing by joining and lose nothing by saying no.</p><h3>TICK ALL THREE</h3>" +
      [["a", "I am 18 or older."], ["b", "I have never had a seizure, and screens or flashing lights have never made me ill."], ["c", "I understand what is sent, and I want to take part."]].map(([k, t]) => '<label class="labTick"><input type="checkbox" data-k="' + k + '"> <span>' + t + "</span></label>").join("") +
      '<p class="labNote" id="labMsg" role="status">' + (st.err || "") + "</p>" + btn("join", "YES, COUNT ME IN", "main") + btn("home", "NO THANKS"),
    ghostready: () => (st.say ? '<p class="labNote" role="status">' + st.say + "</p>" : "") + '<p class="labNote">' + (ghosts().length < PLAN ? "YOUR OWN STUDY: RUN " + (ghosts().length + 1) + " OF " + PLAN + ". SPREAD THEM OVER A FEW DAYS." : "YOUR OWN STUDY IS DONE: " + ghosts().length + " RUNS. MORE MAKE IT SHARPER.") + "</p><p>Keep your eyes on the cross. A small dot blinks below it, with a beep or two. Say how many <b>dots</b> you saw. Ignore the beeps, if you can.</p><p>It takes about two minutes. A dark, quiet room helps. Use the phone's own speaker: wireless earbuds arrive late.</p>" +
      (muted ? '<p class="labNote" role="status">THE SOUND IS OFF. TAP THE SPEAKER KEY ON THE CHART FIRST.</p>' : btn("ghostbegin", "BEGIN", "main")) + btn("home", "BACK") + '<p class="labNote">ONE SMALL DIM DOT, ONCE OR TWICE EVERY FEW SECONDS. NOT A STROBE. IF SCREENS HAVE EVER GIVEN YOU A SEIZURE, SKIP THIS ONE.</p>',
    ghost: () => '<div id="labFace" class="ghost"><div id="labCross">+</div><div id="labDot"></div><p id="labCount">0 / ' + gh.D.length + '</p><div id="labAsk" class="wait">' + '<button type="button" class="labBtn" data-act="saw1" disabled>ONE DOT</button><button type="button" class="labBtn" data-act="saw2" disabled>TWO DOTS</button></div>' + btn("ghoststop", "STOP") + "</div>",
    ghosted: () => {
      const r = st.g, G = ghosts(), P = pool(G.length ? G : [r]), k = r.q.reduce((a, c) => a + c[1], 0), n = r.q.reduce((a, c) => a + c[0], 0);
      return '<div class="labBig">' + ghostRead(r) + "</div><p>One dot with two beeps looked like <b>two dots " + k + " time" + (k === 1 ? "" : "s") + " out of " + n + "</b>. With one beep: " + r.one[1] + " of " + r.one[0] + ". When there really were two, you caught " + r.two[1] + " of " + r.two[0] + ".</p><p>The chance of a gap this big if the beep did nothing: <b>" + pct(luck(P)) + "</b>" + (G.length > 1 ? ", all your runs together" : "") + ".</p>" + bars(P) + (G.length > 1 ? '<p class="labNote">ALL ' + G.length + " OF YOUR RUNS TOGETHER</p>" : '<p class="labNote">THREE OR FOUR RUNS MAKE THE CURVE MUCH CLEARER</p>') +
        "<p>Why it happens: your brain joins sights and sounds that land close together, and trusts your ears on timing. One lab found that people with a slower resting brain rhythm, near ten beats a second, are fooled across wider gaps (" + link("https://doi.org/10.1016/j.cub.2014.11.034", "Cecere 2015") + "). A later study found no such link (" + link("https://doi.org/10.1038/s41562-022-01294-x", "Buergers and Noppeney 2022") + "). It is an open question.</p>" + studyBox() + "<br>" + btn("ghostready", "RUN IT AGAIN", "main") + btn("ai", "COPY MY RESULTS") + btn("home", "DONE") + '<p class="labNote" id="labAi"></p>';
    },
    run: () => '<div id="labFace"><p>' + (run.exp === "glow" ? "IN AS IT GROWS · OUT AS IT FADES" : "CLOSE YOUR EYES · A CHIME ENDS IT") + "</p>" + btn("stop", "STOP") + "</div>",
    after: () => '<h3>HOW LONG DID THAT FEEL?</h3><label class="labRange"><span id="labFelt">' + (st.f ? mmss(st.f) : "SLIDE TO YOUR BEST GUESS, NO CLOCK") + '</span><input type="range" id="labF" min="15" max="600" step="5" value="' + (st.f || 300) + '" aria-label="How long it felt"></label>' +
      "<h3>BEHIND YOUR EYES YOU SAW</h3>" + chips("saw", Object.entries(SAW), (k) => st.saw.includes(k)) + (st.exp === "beat" ? "<h3>THE BEAT WAS</h3>" + chips("g", [["steady", "STEADY"], ["uneven", "UNEVEN"]], (k) => st.g === k) : "") +
      "<h3>HOW CALM ARE YOU NOW?</h3>" + chips("c1", five, (k) => st.c1 === k) + '<textarea id="labNoteIn" maxlength="280" rows="2" placeholder="ANYTHING ELSE? 280 LETTERS" aria-label="Note">' + esc(st.note || "") + '</textarea><p id="labMsg" class="labNote" role="status"></p>' + btn("keep", "SHOW ME", "main") + btn("home", "THROW IT AWAY"),
    result: () => {
      const r = st.r, x = r.f / r.s;
      return '<div class="labBig">' + (x > 1.08 ? "TIME STRETCHED " + x.toFixed(1) + "×" : x < 0.92 ? "TIME SHRANK TO " + x.toFixed(1) + "×" : "YOUR INNER CLOCK WAS CLOSE") + "</div><p>It felt like <b>" + mmss(r.f) + "</b>. It was <b>" + mmss(r.s) + "</b>.</p>" +
        '<p class="labNote">FOR SCALE: IN ONE LAB STUDY OF 24 PEOPLE, TWENTY MINUTES OF CLOSED-EYE STROBE FELT 1.4× AS LONG, AND PLAIN STEADY LIGHT 1.2×.</p>' +
        (r.b ? "<p>The beat was <b>" + r.b.toUpperCase() + "</b>. You said " + r.g.toUpperCase() + ": " + (r.b === r.g ? "right." : "not this time.") + "</p>" : "") + (st.full ? '<p class="labNote" role="status">THIS BROWSER\'S STORAGE IS FULL. THIS ONE COULD NOT BE KEPT.</p>' : "") +
        ((r.saw || []).includes("shape") ? "<p>You saw shapes. Build what you saw, and it takes its place on your map.</p>" + btn("match", "BUILD WHAT I SAW", "main") : "") + btn("map", "MY MIND MAP", (r.saw || []).includes("shape") ? "" : "main") + btn("home", "DONE");
    },
    mirror: () => "<p>" + (patFor ? "Turn it until it looks like what you saw." : "People under flicker, in migraine, on psychedelics and half asleep draw the same few shapes. The reason: the eye is wired to the brain on a stretched map. Simple stripes on that map look like these from the inside.") + '</p><canvas id="labPat" role="img" aria-label="A slowly drifting pattern"></canvas>' +
      chips("k", Object.entries(KINDS), (k) => pat.k === k) + '<label class="labRange"><span>HOW MANY</span><input type="range" id="labD" min="1" max="5" step="1" value="' + pat.d + '"></label><label class="labRange"><span>TWIST</span><input type="range" id="labW" min="-10" max="10" step="1" value="' + pat.w * 10 + '"></label>' + chips("ph", HUES, (k) => pat.h === k) +
      (patFor ? btn("place", "PLACE IT ON MY MAP", "main") : "") + btn("home", "BACK"),
    map: () => { const L = rows(), v = new Set(L.map(regOf)).size; return "<p>" + v + " OF 6 REGIONS VISITED. EACH STAR IS A SESSION. FARTHER OUT, TIME FELT LONGER; THE GOLD RING IS TRUE CLOCK TIME.</p>" + '<canvas id="labMap" role="img" aria-label="Map of your sessions"></canvas><p id="labOne" class="labNote" role="status">' + (L.length ? "TAP A STAR" : "NO STARS YET. RUN ONE EXPERIMENT.") + "</p>" +
      (L.length ? "<h3>WHAT YOUR MAP SAYS</h3><p>" + reading(L).join("<br>") + "</p>" : "") + (any() ? btn("ai", "COPY MY MAP FOR AN AI", "main") + '<p class="labNote" id="labAi">PASTE IT INTO ANY AI YOU TRUST AND ASK WHAT IT SEES. NOTHING IS SENT FROM HERE: IT GOES ONLY WHERE YOU PASTE IT.</p>' : "") + btn("home", "BACK") + (any() ? btn("wipe", st.arm ? "SURE? TAP AGAIN TO ERASE IT ALL" : "ERASE MY MAP AND RESULTS") : ""); },
    science: () => "<h3>LIGHT PULSES</h3><p>This part is real. With eyes closed under a bright strobe, people see tunnels, spirals and lattices. Of the speeds tested, a steady 10 flashes a second came out strongest, and an uneven beat weakened it (" + link("https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0284271", "Amaya 2023, 20 people") + "). For simple patterns it was rated about as strong as a dose of LSD, and time felt stretched (" + link("https://pmc.ncbi.nlm.nih.gov/articles/PMC8248711/", "2021, 24 people") + ").</p>" +
      "<h3>WHY THIS LAB DOES NOT STROBE</h3><p>That same speed can set off a seizure, even through closed eyelids. Roughly 1 person in 4,000 is at risk, and about half of light-sensitive people do not know it (" + link("https://onlinelibrary.wiley.com/doi/full/10.1111/epi.17175", "Epilepsy Foundation review, 2022") + "). Labs screen people first. A web page cannot. The maker of one phone flashlight app has reported nine seizures in about 3.8 million sessions. Only cases that people told them about were counted, so nobody knows the real number (" + link("https://doi.org/10.1371/journal.pone.0359958", "2026 safety paper") + "; some of its authors work for strobe companies). Those apps exist, and that choice is yours. Skip them if you or your family have had seizures, if flashing light gives you migraines, or if you are pregnant or under 18.</p>" +
      "<h3>LIGHT AND SOUND TOGETHER</h3><p>Sound changes sight. Two quick beeps can make one flash look like two, found in 2000 and repeated many times since. In 22 people it came out the same on a laptop at home as in the lab (" + link("https://pmc.ncbi.nlm.nih.gov/articles/PMC12361292/", "2025 study") + "). Phones have not been checked that way, so your Ghost Flash runs are part of finding out. Sound alone is shakier: of 14 brain-wave studies of binaural beats, 5 backed the idea that they pull your rhythm along, 8 did not and 1 was mixed (" + link("https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10198548/", "2023 review") + "). So the beat test here is blind. And music hits harder with strobe light: 20 people felt more, most of all joy (" + link("https://doi.org/10.3389/fpsyg.2024.1325499", "2024 study") + ").</p>" +
      "<h3>HEALING LIGHT</h3><p>Mice did well with 40 pulses a second of light and sound. The big human test for Alzheimer's, 673 people over a year, missed its main goal in November 2026, with a hint of benefit in milder cases that still has to be proven (" + link("https://www.businesswire.com/news/home/20261116639625/en/Cognitos-Non-Invasive-At-Home-Therapy-Spectris-Showed-Consistent-Slowing-of-Cognitive-and-Functional-Decline-in-Early-Symptomatic-Alzheimers-Disease-in-HOPE-Pivotal-Study", "the company's own report") + ").</p><p>For low mood it is too early to say. A 2026 trial gave 84 people strobe sessions under supervision and found them workable, with no serious harm. It was not built to show whether they help (" + link("https://doi.org/10.64898/2026.06.17.26355864", "early report, not yet reviewed") + ").</p>" +
      "<h3>THE PINEAL GLAND</h3><p>It does answer to light, by way of the eyes: darkness lets it make melatonin, the night hormone, and bright light shuts that down. The DMT story is unproven. The gland makes about 30 millionths of a gram of melatonin a day, and a DMT trip takes around a thousand times that weight (" + link("https://journals.sagepub.com/doi/abs/10.1177/0269881117736919", "Nichols 2018") + "). Does a brain make DMT at all? A 2019 study found it in rat brains, even in rats with no pineal gland (" + link("https://doi.org/10.1038/s41598-019-45812-w", "Dean 2019") + "). A 2026 study looked again and found none it could detect (" + link("https://doi.org/10.1016/j.neuropharm.2026.110874", "Palner 2026") + "). No one has shown that light pulses make it release DMT in people. The best thing you can do for it is a dark night.</p>" +
      "<h3>OTHER REALITIES</h3><p>The visions are real experiences. The evidence so far says your own visual brain makes them. Nobody has shown they are another place, and nobody can tell you what yours mean to you. That is why the map is yours to fill in.</p>" +
      "<h3>PROVEN, NOT JUST TESTED</h3><p>This year AI systems wrote long mathematical proofs that a program called Lean checks line by line. We used the same checker on this lab. The formulas for the glow can never pass one swell in ten seconds or a tenth of full brightness, Ghost Flash can never put three flashes in a second, and luck alone in Remote Viewing scores exactly 1 in 4 whatever you tap (" + link("https://github.com/pizzy00/ce5-beacon/blob/main/proofs/SafeLight.lean", "read the proofs") + "). It proves the math, not every phone.</p>" +
      "<h3>AI AND THE MIND</h3><p>AI can already draw rough pictures of what a person is looking at from a brain scanner, and has begun on what they imagine, which is much harder (" + link("https://doi.org/10.1371/journal.pcbi.1014263", "2026 study") + "). It needs a hospital-size machine. A phone cannot read your mind. What an AI can do today is find patterns in careful notes, and that is what the map key is for.</p>" + btn("home", "BACK", "main")
  };
  function render() {
    cancelAnimationFrame(step === "run" ? 0 : raf0); body.innerHTML = PAGES[step](st); pick.classList.toggle("viewing", step === "run" || step === "ghost"); card.scrollTop = 0;
    if (step === "mirror") { patLoop(); $("labD").oninput = (e) => { pat.d = +e.target.value; if (still) patLoop(); }; $("labW").oninput = (e) => { pat.w = +e.target.value / 10; if (still) patLoop(); }; }
    if (step === "map") drawMap();
    if (step === "after") { $("labF").oninput = (e) => { st.f = +e.target.value; $("labFelt").textContent = mmss(st.f); }; $("labNoteIn").oninput = (e) => { st.note = e.target.value.slice(0, 280); }; }
    if (EXT) EXT.after(step);
    const f = body.querySelector("button"); if (f) f.focus({ preventScroll: true });
  }
  const go = (s, o) => { if (EXT) EXT.leave(s); step = s; if (o) st = o; render(); };
  const ACT = {
    home: () => { patFor = 0; go("home", {}); }, science: () => go("science"), map: () => { patFor = 0; mapSel = 0; go("map", {}); }, mirror: () => { patFor = 0; go("mirror"); },
    ready: (b) => go("ready", { exp: b.dataset.v, h: 38, c0: 0 }), begin, stop: () => end(false),
    set: (b) => {
      const n = b.dataset.n, v = b.dataset.v, y = card.scrollTop;
      if (n === "k") pat.k = v; else if (n === "ph") pat.h = +v; else if (n === "saw") { st.saw = v === "none" ? ["none"] : st.saw.filter((x) => x !== "none" && x !== v).concat(st.saw.includes(v) ? [] : [v]); } else st[n] = n === "g" ? v : +v;
      render(); card.scrollTop = y; const same = body.querySelector('[data-n="' + n + '"][data-v="' + v + '"]'); if (same) same.focus({ preventScroll: true });
    },
    keep: () => {
      if (!st.f) { $("labMsg").textContent = "SLIDE THE TIME FIRST. A WILD GUESS IS FINE."; return; }
      if (st.exp === "beat" && !st.g) { $("labMsg").textContent = "STEADY OR UNEVEN? A GUT GUESS COUNTS."; return; }
      const r = { t: Date.now(), e: st.exp, s: st.s, f: st.f, saw: st.saw }; if (st.c0) r.c0 = st.c0; if (st.c1) r.c1 = st.c1; if (st.note && st.note.trim()) r.note = st.note.trim(); if (st.exp === "beat") { r.b = st.steady ? "steady" : "uneven"; r.g = st.g; }
      const full = !save(rows().concat(r)); go("result", { r, full }); log("LIGHT LAB · REAL " + mmss(r.s) + " · FELT " + mmss(r.f), "cy");
    },
    match: () => { patFor = st.r.t; go("mirror"); },
    place: () => { const L = rows(), r = L.find((x) => x.t === patFor); if (r) { r.p = { k: pat.k, d: pat.d, w: pat.w, h: pat.h }; save(L); } mapSel = patFor; patFor = 0; go("map", {}); if (r) $("labOne").innerHTML = one(r); },
    consent: () => go("consent", {}), leave, join: () => { if (body.querySelectorAll(".labTick input:checked").length < 3) { $("labMsg").textContent = "ALL THREE NEED A TICK. IF ONE IS NOT TRUE, PLEASE SAY NO THANKS."; return; } join(); },
    ghostready: () => { ghostHalt(); go("ghostready", {}); }, ghostbegin: ghostBegin, ghoststop: () => { ghostHalt(); go("home", { say: "STOPPED. NOTHING SAVED." }); }, saw1: () => ghostSay(1), saw2: () => ghostSay(2),
    ai: () => { const t = forAI(), say = (m) => { const e = $("labAi"); if (e) e.textContent = m; }; try { navigator.clipboard.writeText(t).then(() => say("COPIED. PASTE IT INTO ANY AI YOU TRUST."), () => say("THIS BROWSER WOULD NOT COPY IT.")); } catch (e) { say("THIS BROWSER WOULD NOT COPY IT."); } },
    wipe: () => { if (!st.arm) { st.arm = 1; return render(); } try { localStorage.removeItem(KEY); localStorage.removeItem(GKEY); } catch (e) {} if (EXT) EXT.wipe(); go("home", { say: "YOUR MAP AND RESULTS ARE ERASED FROM THIS DEVICE." }); }
  };
  body.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b) return; if (!/^(stop|ghoststop|saw1|saw2|begin|ghostbegin)$/.test(b.dataset.act)) sfx("key"); ACT[b.dataset.act](b); });
  function open() {
    if (phase !== "chart" || intro || guideAt >= 0 || cardUp()) return;
    fsCalloutOff(); voiceStop(); $("bLab").classList.remove("new"); try { localStorage.setItem("ce5.labkey.v1", "1"); } catch (e) {}
    pick.classList.remove("hide"); sfx("cover"); if (step !== "after" && step !== "result") { step = "home"; st = {}; } render();
  }
  function close() { if (EXT) { if (EXT.busy) { step = "home"; st = {}; } EXT.stop(); } halt(); ghostHalt(); if (step === "run" || step === "ghost") step = "home"; cancelAnimationFrame(raf0); pick.classList.add("hide"); pick.classList.remove("viewing"); sfx("cover"); $("bLab").focus({ preventScroll: true }); }
  function back() { if (step === "run") return end(false); if (step === "ghost") return ACT.ghoststop(); if (step === "home" || step === "ghosted" || step === "after" || step === "result") return close(); ACT.home(); }   // an answer half filled in is still there when you come back
  $("bLab").onclick = open; $("bLabClose").onclick = close;
  $("bLabInfo").onclick = () => { $("info").classList.add("hide"); if (phase !== "chart") return log("THAT OPENS FROM THE CHART \u00b7 FINISH OR ABORT THIS RUN FIRST", "alert"); open(); };
  pick.addEventListener("click", (e) => { if (e.target === pick && step !== "run" && step !== "ghost" && !(EXT && EXT.busy)) close(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && (run || gh || (EXT && EXT.busy))) { const kept = EXT ? EXT.stop() : ""; halt(); ghostHalt(); step = "home"; st = { say: kept || "STOPPED: THE SCREEN WENT AWAY. NOTHING SAVED." }; render(); } });
  window.addEventListener("resize", () => { if (step === "map" && !pick.classList.contains("hide")) drawMap(); });
  try { if (!localStorage.getItem("ce5.labkey.v1")) $("bLab").classList.add("new"); } catch (e) {}
  { const q = new URLSearchParams(location.search).get("lab"); if (q) { open(); if (q === "ghost" && !pick.classList.contains("hide")) go("ghostready", {}); } }   // ?noopen&lab=ghost opens straight on the study
  /* a session from a backup file: only known fields, only sane values */
  function clean(r) {
    const num = (v, a, b) => (typeof v === "number" && isFinite(v) && v >= a && v <= b ? v : 0), t = num(r && r.t, 1e12, Date.now() + 864e5); if (!t || !Object.hasOwn(EXP, r.e || "")) return null;
    const o = { t, e: r.e, s: num(r.s, 1, 3600), f: num(r.f, 1, 3600), saw: (Array.isArray(r.saw) ? r.saw : []).filter((k) => Object.hasOwn(SAW, k)).slice(0, 5) }; if (!o.s || !o.f) return null;
    for (const k of ["c0", "c1"]) if (num(r[k], 1, 5)) o[k] = Math.round(r[k]); if (typeof r.note === "string" && r.note.trim()) o.note = r.note.trim().slice(0, 280);
    if (r.e === "beat") { if (!/^(steady|uneven)$/.test(r.b) || !/^(steady|uneven)$/.test(r.g)) return null; o.b = r.b; o.g = r.g; }
    if (r.p && Object.hasOwn(KINDS, r.p.k || "")) o.p = { k: r.p.k, d: Math.round(num(r.p.d, 1, 5)) || 2, w: typeof r.p.w === "number" && Math.abs(r.p.w) <= 1 ? r.p.w : 0, h: num(r.p.h, 0, 360) };
    return o;
  }
  function mergeGhosts(list) {
    const two = (c) => Array.isArray(c) && c.length === 2 && c.every((v) => Number.isInteger(v) && v >= 0 && v <= 50) && c[1] <= c[0], G = ghosts(), have = new Set(G.map((r) => r.t)); let n = 0;
    for (const r of (Array.isArray(list) ? list : []).slice(-60)) if (r && r.t > 1e12 && r.t < Date.now() + 864e5 && !have.has(r.t) && Array.isArray(r.q) && r.q.length === GAPS.length && r.q.every(two) && two(r.one) && two(r.two)) { have.add(r.t); G.push({ t: r.t, q: r.q, one: r.one, two: r.two }); n++; }
    if (n) try { localStorage.setItem(GKEY, JSON.stringify(G.sort((a, b) => a.t - b.t).slice(-60))); } catch (e) {} return n;
  }
  function merge(list) { const L = rows(), have = new Set(L.map((r) => r.t)), add = []; for (const r of (Array.isArray(list) ? list : []).slice(-200)) { const c = clean(r); if (c && !have.has(c.t)) { have.add(c.t); add.push(c); } } if (add.length) save(L.concat(add).sort((a, b) => a.t - b.t)); return add.length; }
  return { open, close, back, rows, merge, ghosts, mergeGhosts, kit: { btn, link, chips }, go, state: () => st,
    add(x) { EXT = x; Object.assign(PAGES, x.pages); Object.assign(ACT, x.acts); if (step === "home" && !pick.classList.contains("hide")) render(); },
    get viewing() { return (step === "run" || step === "ghost" || !!(EXT && EXT.busy)) && !pick.classList.contains("hide"); }, test: { swell, tint, wave, paint, beatTimes, tail, reading, forAI, deck, ghostRead, luck, study, setLive: (f) => { live = f; }, get gh() { return gh; }, LUM, HUES, KINDS } };
})();
