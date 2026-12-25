/* CE-5 Beacon · senses for the light lab (v104): the camera, the microphone and the buzz.
   PRIVACY, ON PURPOSE: nothing here records or sends a picture or a sound. Each camera frame and each slice of sound is measured, then dropped.
   The one exception is a Sky Watch picture, which stays in this page until it is saved by hand or the page is closed.
   The camera and the mic open only from a tap, and close the moment the page, the tab or the experiment is left. */
window.sense = (() => {
  if (!window.lab) return null;
  const KEY = "ce5.sense.v1", U = lab.kit, btn = U.btn, link = U.link;
  const rows = () => storedList(KEY).filter((r) => r && r.t > 0 && typeof r.k === "string");
  const keep = (r) => { try { localStorage.setItem(KEY, JSON.stringify(rows().concat(Object.assign({ t: Date.now() }, r)).slice(-200))); return true; } catch (e) { return false; } };
  const mean = (L) => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0);
  const mid = (L) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const say = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
  let live = null, turn = 0;                                     // what is running now; and a ticket, so an answer that comes after you left is thrown away

  /* ---- opening and closing ---- */
  function stop() {
    turn++; const r = live; live = null; hush(); if (!r) return "";
    cancelAnimationFrame(r.raf); clearTimeout(r.to);
    if (r.stream) r.stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
    if (r.video) r.video.srcObject = null;
    if (r.src) try { r.src.disconnect(); } catch (e) {}
    wakeOff(); ambStart(); return r.kind === "sky" && seenSky.length ? "STOPPED: THE SCREEN WENT AWAY. WHAT IT CAUGHT IS STILL UNDER SKY WATCH." : "";
  }
  let beating = null;                                            // the heartbeat being played back
  function hush() { if (!beating) return; const g = beating; beating = null; buzzRaw(0); if (g.disconnect) try { g.disconnect(); } catch (e) {} }
  function whyNot(e, what) {
    const n = (e && e.name) || "";
    if (n === "NotAllowedError" || n === "SecurityError") return "THE " + what + " WAS NOT ALLOWED. TO TRY AGAIN, ALLOW IT FOR THIS SITE IN YOUR BROWSER'S SETTINGS.";
    if (n === "NotFoundError" || n === "OverconstrainedError") return "NO " + what + " WAS FOUND ON THIS DEVICE.";
    if (n === "NotReadableError" || n === "AbortError") return "THE " + what + " IS BUSY. CLOSE THE OTHER APP THAT IS USING IT, THEN TRY AGAIN.";
    return "THIS BROWSER WOULD NOT OPEN THE " + what + ".";
  }
  async function start(kind, want, page) {                        // the prompt can sit there for a minute: if you leave meanwhile, what it opens is closed at once
    stop(); const mine = turn, what = want.audio ? "MICROPHONE" : "CAMERA";
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("none");
      const stream = await navigator.mediaDevices.getUserMedia(want);
      if (mine !== turn) { stream.getTracks().forEach((t) => t.stop()); return null; }
      ambStop(); wakeOn(); const r = (live = { kind, stream, t0: performance.now() });
      stream.getTracks()[0].addEventListener("ended", () => { if (live === r) lab.go(page, { say: "THE " + what + " WAS CLOSED BY THE PHONE. NOTHING SAVED." }); });
      return r;
    } catch (e) { if (mine === turn) lab.go(page, { say: whyNot(e, what) }); return null; }
  }
  async function watchVideo(r) {
    const v = $("snVid") || document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.srcObject = r.stream; r.video = v;
    try { await v.play(); } catch (e) {}
    return live === r;
  }
  const track = (r) => r.stream.getVideoTracks()[0];
  const caps = (r) => { try { return track(r).getCapabilities() || {}; } catch (e) { return {}; } };
  const set = (r, o) => { try { return track(r).applyConstraints({ advanced: [o] }).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };
  function tone(f, len, vol) {
    if (muted) return;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + 0.02; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g); g.connect(master()); o.start(t); o.stop(t + len + 0.05); } catch (e) {}
  }

  /* ---- HEART SENSE. A fingertip on the lens glows red, and each heartbeat makes it a hair darker ---- */
  function pulse(T, V) {                                          // times in ms and brightness in, heart rate and the time of each beat out
    const hz = 30, span = T.length ? T[T.length - 1] - T[0] : 0; if (T.length < 60 || span < 6000) return null;
    const n = Math.floor(span / 1000 * hz), x = new Float64Array(n), y = new Float64Array(n); let j = 0;
    for (let i = 0; i < n; i++) { const t = T[0] + i * 1000 / hz; while (j < T.length - 2 && T[j + 1] < t) j++; const w = Math.min(1, Math.max(0, (t - T[j]) / Math.max(1, T[j + 1] - T[j]))); x[i] = -(V[j] + (V[j + 1] - V[j]) * w); }
    const box = (a, h) => { const c = new Float64Array(n + 1), o = new Float64Array(n); for (let i = 0; i < n; i++) c[i + 1] = c[i] + a[i]; for (let i = 0; i < n; i++) { const p = Math.max(0, i - h), q = Math.min(n, i + h + 1); o[i] = (c[q] - c[p]) / (q - p); } return o; };
    const slow = box(x, 18); for (let i = 0; i < n; i++) y[i] = x[i] - slow[i];
    let z = box(box(y, 2), 2); const sd = Math.sqrt(mean(Array.from(z, (v) => v * v))); if (!(sd > 1e-4)) return null;
    z = z.map((v) => Math.max(-3 * sd, Math.min(3 * sd, v)));
    const W = Math.min(n, hz * 8), L = [], Q = [];                // eight seconds at a time: a heart never keeps perfect time for longer
    for (let s = 0; s + W <= n; s += hz * 2) {
      const r = []; for (let k = 9; k <= 48; k++) { let a = 0, b = 0, c = 0; for (let i = s; i + k < s + W; i++) { a += z[i] * z[i + k]; b += z[i] * z[i]; c += z[i + k] * z[i + k]; } r[k] = a / Math.sqrt(b * c + 1e-12); }
      const pk = []; for (let k = 10; k <= 47; k++) if (r[k] >= r[k - 1] && r[k] > r[k + 1]) pk.push(k); if (!pk.length) { Q.push(0); continue; }
      const top = Math.max(...pk.map((k) => r[k])), k = pk.find((q) => r[q] > 0.85 * top), d = r[k - 1] - 2 * r[k] + r[k + 1];
      L.push(k + (d ? 0.5 * (r[k - 1] - r[k + 1]) / d : 0)); Q.push(r[k]);
    }
    if (!L.length) return null; const per = mid(L); let beats = [];
    if (per < 18) { z = box(y, 1); const e = Math.sqrt(mean(Array.from(z, (v) => v * v))); z = z.map((v) => Math.max(-3 * e, Math.min(3 * e, v))); }   // a fast heart: smooth less, or the beats melt together
    for (let i = 1; i < n - 1; i++) if (z[i] > 0.2 * sd && z[i] >= z[i - 1] && z[i] > z[i + 1]) {
      const p = beats[beats.length - 1]; if (p !== undefined && i - p < 0.6 * per) { if (z[i] > z[p]) beats[beats.length - 1] = i; } else beats.push(i);
    }
    const D = mid(beats.slice(1).map((b, i) => b - beats[i])) || per; beats = beats.flatMap((b, i) => { const n = i ? Math.round((b - beats[i - 1]) / D) : 1; return n === 2 ? [(b + beats[i - 1]) / 2, b] : [b]; });   // one beat lost in the noise between two good ones
    return { bpm: 60 * hz / per, q: mid(Q), beats: beats.map((i) => T[0] + i * 1000 / hz), z, sd };
  }
  const best = (r, a, b) => { const c = (k) => { const T = [], V = []; for (const s of r.S) if (s[0] >= a && s[0] <= b) { T.push(s[0]); V.push(s[k]); } return pulse(T, V); }, p = c(1), q = c(2); return !p ? q : !q ? p : p.q >= q.q ? p : q; };   // the red may be blown out, then the green has it
  function covered(D) {                                           // a lit fingertip: red all over, and even
    let r = 0, g = 0, b = 0, rr = 0; const n = D.length / 4; for (let i = 0; i < D.length; i += 4) { r += D[i]; g += D[i + 1]; b += D[i + 2]; rr += D[i] * D[i]; } r /= n; g /= n; b /= n;
    return { r, g, on: r > 45 && r > 1.35 * Math.max(g, b) && r - Math.max(g, b) > 25 && Math.sqrt(Math.max(0, rr / n - r * r)) < 60 };
  }
  async function heartBegin(b) {
    const count = b.dataset.v === "count", r = await start("heart", { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 } } }, "heart"); if (!r) return;
    r.count = count; r.S = []; r.phase = "find"; r.good = 0; lab.go("heartrun", {}); if (!await watchVideo(r)) return;
    r.torch = caps(r).torch ? await set(r, { torch: true }) : false; if (live !== r) return;
    const cv = document.createElement("canvas"); cv.width = cv.height = 16; const g = cv.getContext("2d", { willReadFrequently: true }); let last = -1, tick = 0, off = 0, told = 0;
    r.t0 = performance.now();
    const step = (now) => {
      if (live !== r) return; r.raf = requestAnimationFrame(step);
      if (r.video.readyState < 2 || r.video.currentTime === last || now - tick < 24) return; last = r.video.currentTime; tick = now;   // a camera gives about 30 a second, and a fast screen would only count the same picture twice
      g.drawImage(r.video, 0, 0, 16, 16); const c = covered(g.getImageData(0, 0, 16, 16).data);
      if (!c.on) { off = off || now; if (now - off < 700) return; if (r.phase === "count") return lab.go("heart", { say: "YOUR FINGER SLIPPED OFF THE LENS. NOTHING SAVED. TRY ONCE MORE." }); r.S = []; r.good = 0; if (now - r.t0 > 90000) return lab.go("heart", { say: "NO FINGER FOUND, SO THE CAMERA AND ITS LIGHT ARE OFF AGAIN." });
        say("snSay", now - r.t0 > 30000 ? "STILL LOOKING FOR YOUR FINGER. COVER THE LENS NEXT TO THE LIGHT, AND REST IT GENTLY." : "COVER THE BACK CAMERA AND ITS LIGHT WITH A FINGERTIP. REST IT GENTLY."); draw(null); return; }
      off = 0; r.S.push([now, c.r, c.g]); while (now - r.S[0][0] > 70000) r.S.shift();
      if (now - told < 500) return; told = now; const from = r.S[0][0], p = best(r, Math.max(from, now - 8000), now), ok = !!p && p.q > 0.45;
      if (!r.count) draw(p);                                      // when you are counting, the trace would give it away
      if (r.phase === "find") {
        say("snSay", now - from < 6500 ? "GOT IT. HOLD STILL..." : ok ? "GOOD SIGNAL" : "NOT CLEAR YET. PRESS MORE LIGHTLY AND KEEP STILL.");
        r.good = ok ? r.good + 1 : 0; if (r.good < 4) return;
        r.phase = r.count ? "count" : "read"; r.a = now; r.len = r.count ? 25000 + Math.random() * 20000 : 15000; tone(660, 0.5);
        say("snBig", r.count ? "COUNT" : ""); say("snSay", r.count ? "EYES CLOSED. COUNT ONLY THE BEATS YOU REALLY FEEL. " + (muted ? (buzzCan() ? "A BUZZ ENDS IT." : "PEEK NOW AND THEN: THE SOUND IS OFF.") : "A TONE ENDS IT.") + "" : "READING. HOLD STILL."); return;
      }
      if (!r.count && ok) say("snBig", Math.round(p.bpm) + " BPM");
      if (now - r.a < r.len + 400) return;
      const end = r.a + r.len, all = best(r, r.a - 4000, now), n = all ? all.beats.filter((t) => t >= r.a && t < end).length : 0, byRate = all ? all.bpm * r.len / 60000 : 0; tone(440, 0.9); buzzRaw(250);   // eyes closed and sound off: the buzz still says it is over
      if (!all || all.q < 0.4 || Math.abs(n - byRate) > Math.max(3, 0.15 * byRate)) return lab.go("heart", { say: "THE SIGNAL WAS NOT CLEAR ENOUGH TO TRUST. NOTHING SAVED. A WARM, STILL FINGER HELPS." });
      const o = { bpm: Math.round(all.bpm), real: n, len: r.len, beats: all.beats.filter((t) => t >= r.a && t < end) };
      if (r.count) lab.go("heartask", o); else { o.full = !keep({ k: "pulse", bpm: o.bpm }); lab.go("heartdone", o); }
    }; r.raf = requestAnimationFrame(step);
  }
  function draw(p) {
    const cv = $("snTrace"); if (!cv) return; const w = (cv.width = cv.clientWidth * 2), h = (cv.height = cv.clientHeight * 2), g = cv.getContext("2d"); g.strokeStyle = "#ffd98a"; g.lineWidth = 3; g.beginPath();
    if (!p) { g.globalAlpha = 0.4; g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); return; }
    const z = p.z.slice(-150); for (let i = 0; i < z.length; i++) g.lineTo(i / (z.length - 1) * w, h / 2 - z[i] / (3 * p.sd) * h * 0.46); g.stroke();
  }
  const near = (real, said) => (real ? Math.max(0, 1 - Math.abs(real - said) / real) : 0);
  function feel(o) {                                              // your own heartbeat, handed back: the last twelve seconds of real beats
    const B = o.beats.filter((t) => t >= o.beats[o.beats.length - 1] - 12000), P = []; B.forEach((t, i) => { P.push(45); if (i < B.length - 1) P.push(Math.max(60, Math.round(B[i + 1] - t - 45))); });
    hush(); const z = buzzRaw(P); beating = {}; if (!muted) try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); const all = (beating = ac.createGain()); all.connect(master()); for (const t of B) { const q = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + 0.05 + (t - B[0]) / 1000; q.frequency.setValueAtTime(95, s); q.frequency.exponentialRampToValueAtTime(48, s + 0.12); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.3, s + 0.012); g.gain.exponentialRampToValueAtTime(0.001, s + 0.2); q.connect(g); g.connect(all); q.start(s); q.stop(s + 0.22); } } catch (e) {}
    say("snMsg", z ? "PUT THE PHONE ON YOUR CHEST. THAT IS YOU." : muted ? "THE SOUND IS OFF, AND THIS DEVICE CANNOT BUZZ." : "LISTEN. THAT IS YOU.");
  }

  /* ---- HUM. Your voice bends the rings. Every change is slowed down, so no sound, however wild, can make the picture flicker ---- */
  function pitch(B, rate) {                                       // the note in a slice of sound, by lining the wave up with itself
    const n = B.length; let e = 0; for (let i = 0; i < n; i++) e += B[i] * B[i]; const rms = Math.sqrt(e / n); if (rms < 0.004) return { f: 0, clear: 0, rms };
    const lo = Math.floor(rate / 600), hi = Math.min(Math.ceil(rate / 70), n >> 1), r = new Float32Array(hi + 2), m = n - hi - 1;
    for (let k = lo - 1; k <= hi + 1; k++) { let a = 0, b = 0, c = 0; for (let i = 0; i < m; i += 2) { a += B[i] * B[i + k]; b += B[i] * B[i]; c += B[i + k] * B[i + k]; } r[k] = a / Math.sqrt(b * c + 1e-12); }
    let top = 0; for (let k = lo; k <= hi; k++) if (r[k] >= r[k - 1] && r[k] > r[k + 1]) top = Math.max(top, r[k]); if (top < 0.5) return { f: 0, clear: top, rms };
    for (let k = lo; k <= hi; k++) if (r[k] >= r[k - 1] && r[k] > r[k + 1] && r[k] > 0.92 * top) { const d = r[k - 1] - 2 * r[k] + r[k + 1]; return { f: rate / (k + (d ? 0.5 * (r[k - 1] - r[k + 1]) / d : 0)), clear: r[k], rms }; }
    return { f: 0, clear: top, rms };
  }
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], SLEW = { d: 0.4, w: 0.4, h: 40 };   // the most each may change in a second
  const ease = (now, want, most) => now + Math.max(-most, Math.min(most, want - now));
  function follow(p, v, dt) {                                     // the picture moves toward the voice, never faster than SLEW
    dt = Math.min(0.1, Math.max(0, dt));
    if (v.f) { const o = Math.log2(v.f / 440) * 12 + 69, c = ((o % 12) + 12) % 12; p.d = ease(p.d, Math.max(1, Math.min(5, 1 + 4 * Math.log2(v.f / 90) / Math.log2(500 / 90))), SLEW.d * dt); p.h = ease(p.h, 40 + c / 12 * 235, SLEW.h * dt); }
    p.w = ease(p.w, v.f ? Math.min(1, v.wob / 60) : 0, SLEW.w * dt); if (v.f && !reduced && !reducedPref) p.ph += 0.6 * dt; return p;
  }
  async function humBegin() {
    const r = await start("hum", { video: false, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }, "hum"); if (!r) return;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") await ac.resume(); if (live !== r) return; r.src = ac.createMediaStreamSource(r.stream); r.an = ac.createAnalyser(); r.an.fftSize = 2048; r.src.connect(r.an); }   // measured only: never wired to the speaker
    catch (e) { return lab.go("hum", { say: "THE SOUND WOULD NOT START ON THIS PHONE." }); }
    r.p = { k: "tunnel", d: 2, w: 0, h: 38, ph: 0 }; r.long = 0; r.F = []; r.at = 0; lab.go("humrun", {}); const B = new Float32Array(2048); let last = 0, heard = 0, near0 = [];
    const step = (now) => {
      if (live !== r) return; r.raf = requestAnimationFrame(step); if (now - last < 48) return; const dt = last ? (now - last) / 1000 : 0.05; last = now;
      r.an.getFloatTimeDomainData(B); const v = pitch(B, ac.sampleRate), on = v.clear > 0.85 && v.rms > 0.006 && v.f > 0;
      if (on) { near0.push(1200 * Math.log2(v.f / 440)); if (near0.length > 10) near0.shift(); const m = mean(near0); v.wob = Math.sqrt(mean(near0.map((c) => (c - m) * (c - m)))); heard = now; r.at = r.at || now; r.F.push(v.f); if (r.F.length > 4000) r.F.shift(); r.long = Math.max(r.long, (now - r.at) / 1000); }
      else { v.f = 0; v.wob = 0; if (now - heard > 350) { r.at = 0; near0 = []; } }
      follow(r.p, v, dt); if ($("snPat")) lab.test.paint($("snPat"), r.p, r.p.ph);
      const s = Math.round(12 * Math.log2((v.f || 440) / 440) + 69);
      say("snBig", on ? NOTES[((s % 12) + 12) % 12] + " · " + Math.round(v.f) + " HZ" : "..."); say("snSay", r.long < 1 ? "HUM ONE LONG, EASY NOTE, LIPS CLOSED" : "THIS HUM " + (r.at ? ((now - r.at) / 1000).toFixed(0) : 0) + " S · LONGEST " + r.long.toFixed(0) + " S");
    }; r.raf = requestAnimationFrame(step);
  }
  function humEnd() {
    const r = live, o = r && r.long >= 1 ? { s: Math.round(r.long), f: Math.round(mid(r.F)) } : null; if (!o) return lab.go("hum", { say: "NO HUM HEARD. NOTHING SAVED." });
    const was = rows().filter((x) => x.k === "hum").map((x) => x.s); o.best = Math.max(0, ...was); o.full = !keep({ k: "hum", s: o.s, f: o.f }); lab.go("humdone", o);
  }

  /* ---- SKY WATCH. The phone watches the sky for anything that moves, so you can lie back and look ---- */
  function watcher(w, h) {                                        // small grey frames in, moving lights out. No camera in here, so it can be tested on made-up skies
    const N = w * h, bg = new Float32Array(N), dev = new Float32Array(N), lim = new Float32Array(N), seen = new Int32Array(N), Q = new Int32Array(420), WARM = 30; let warm = 0, noise = 3, frame = 0, tracks = [], id = 0;   // dev: how restless each spot is by itself. A twinkling star is restless in one place, so it has to do much more to be noticed
    function spots(Y) {
      const out = [];
      for (let i = 0; i < N && out.length < 40; i++) {
        if (seen[i] === frame || Y[i] - bg[i] <= lim[i]) continue; let a = 0, b = 1, sx = 0, sy = 0, s = 0, top = 0; Q[0] = i; seen[i] = frame;
        while (a < b) { const c = Q[a++], x = c % w, y = (c / w) | 0, d = Y[c] - bg[c]; sx += x * d; sy += y * d; s += d; if (d > top) top = d; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, V = y + dy, k = V * w + X; if (X < 0 || V < 0 || X >= w || V >= h || seen[k] === frame || Y[k] - bg[k] <= lim[k] || b >= 420) continue; seen[k] = frame; Q[b++] = k; } }
        out.push({ x: sx / s, y: sy / s, n: b, b: s, top });
      } return out;
    }
    const net = (t) => Math.hypot(t.P[t.P.length - 1].x - t.P[0].x, t.P[t.P.length - 1].y - t.P[0].y);
    const path = (t) => { let s = 0; const st = Math.max(1, Math.floor(t.P.length / 8)); for (let i = st; i < t.P.length; i += st) s += Math.hypot(t.P[i].x - t.P[i - st].x, t.P[i].y - t.P[i - st].y); return Math.max(s, net(t)); };
    const real = (t) => { const a = net(t), b = path(t), u = w / 640; return (t.P.length >= 4 && a >= 14 * u && a / b > 0.8) || (t.P.length >= 12 && b >= 40 * u && a >= 10 * u); };
    function tell(t) {
      const a = t.P[0], z = t.P[t.P.length - 1], s = Math.max(0.05, (z.t - a.t) / 1000), L = t.P.map((p) => p.b), m = mean(L); let flips = 0, up = L[0] > m, gaps = 0;
      for (let i = 1; i < t.P.length; i++) { if (t.P[i].t - t.P[i - 1].t > t.dt * 2.4) gaps++; if (up ? L[i] < 0.65 * m : L[i] > 1.35 * m) { up = !up; flips++; } }
      const straight = net(t) / path(t), beat = (flips / 2 + gaps) / s, kind = s < 1.3 && net(t) > 0.1 * w ? "streak" : straight < 0.8 ? "turned" : s > 1.5 && beat > 0.4 ? "blink" : "steady";
      return { id: t.id, t0: a.t, t1: z.t, s, kind, straight, from: [a.x / w, a.y / h], to: [z.x / w, z.y / h], n: t.P.length };
    }
    return {
      reset() { warm = 0; tracks = []; },
      feed(Y, t) {
        frame++; const R = { shake: false, busy: false, fresh: [], done: [], live: 0, warm: warm < WARM }; if (!warm) { for (let i = 0; i < N; i++) { bg[i] = Y[i]; dev[i] = 0; } warm = 1; return R; }
        if (warm < WARM) { warm++; let m = 0; for (let i = 0; i < N; i++) { const d = Y[i] - bg[i], a = d < 0 ? -d : d; m += a; bg[i] += d * 0.2; dev[i] += (Math.min(a, 80) - dev[i]) * 0.2; } noise = 1.25 * m / N; return R; }
        const thr = Math.max(12, 6 * noise); let hot = 0, sum = 0; for (let i = 0; i < N; i++) { const d = Y[i] - bg[i], a = d < 0 ? -d : d; if (a > thr) hot++; else sum += a;
          const x = i % w; lim[i] = Math.max(thr, 5 * Math.max(dev[i], x ? dev[i - 1] : 0, x < w - 1 ? dev[i + 1] : 0, i >= w ? dev[i - w] : 0, i < N - w ? dev[i + w] : 0)); }
        const jolt = () => { R.shake = true; warm = 0; R.fresh = []; R.done = R.done.concat(tracks.filter((k) => k.ok && k.told).map(tell)); tracks = []; R.live = 0; return R; }; if (hot > N * 0.02) return jolt();   // the phone was bumped, or a cloud or a lamp changed the whole picture
        noise += (1.25 * sum / N - noise) * 0.1; const S = spots(Y); for (let i = 0; i < N; i++) { const d = Y[i] - bg[i]; bg[i] += d * (d > thr ? 0.03 : 0.12); dev[i] += (Math.min(d < 0 ? -d : d, 80) - dev[i]) * 0.03; }
        if (S.length >= 40) { R.busy = true; return R; }
        for (const k of tracks) {
          const z = k.P[k.P.length - 1], b = k.P[Math.max(0, k.P.length - 5)], dt = t - z.t, sp = z.t > b.t ? [(z.x - b.x) / (z.t - b.t), (z.y - b.y) / (z.t - b.t)] : [0, 0], X = z.x + sp[0] * dt, V = z.y + sp[1] * dt, gate = k.P.length < 2 ? (dt < 250 ? 0.09 * w : 0.02 * w) : 0.012 * w + Math.hypot(...sp) * Math.min(dt, 300) * 0.35; let bi = -1, bd = gate;
          S.forEach((s, i) => { if (s.used) return; const d = Math.hypot(s.x - X, s.y - V); if (d < bd) { bd = d; bi = i; } });
          if (bi >= 0) { S[bi].used = true; k.P.push({ x: S[bi].x, y: S[bi].y, b: S[bi].b, t }); if (k.P.length > 3000) k.P.splice(1, 1); if (!k.ok && real(k)) { k.ok = true; k.id = ++id; R.fresh.push(tell(k)); } }
        }
        const step = (k) => { const a = k.P[Math.max(0, k.P.length - 6)], z = k.P[k.P.length - 1], T = Math.max(1, z.t - a.t); return [(z.x - a.x) / T, (z.y - a.y) / T]; };
        if (R.fresh.length) { const F = tracks.filter((k) => k.P.length >= 3 && k.P[k.P.length - 1].t === t); for (const k of F.filter((q) => q.ok && !q.told)) { const m = step(k), sp = Math.hypot(...m); if (F.filter((q) => q !== k && Math.hypot(step(q)[0] - m[0], step(q)[1] - m[1]) < 0.35 * sp).length >= 2) return jolt(); } }   // three or more gliding as one: that is the phone
        if (S.filter((s) => !s.used).length >= 6) return jolt();     // six new lights in the same tenth of a second: also the phone
        for (const k of tracks) if (k.ok) k.told = true;
        tracks = tracks.filter((k) => { if (t - k.P[k.P.length - 1].t < 1300) return true; if (k.ok) R.done.push(tell(k)); return false; });
        for (const s of S) if (!s.used && tracks.length < 60) tracks.push({ P: [{ x: s.x, y: s.y, b: s.b, t }], dt: 100, ok: false });
        R.live = tracks.filter((k) => k.ok).length; return R;
      },
      flush() { const d = tracks.filter((k) => k.ok).map(tell); tracks = []; return d; }
    };
  }
  const KIND = {
    streak: ["A FAST STREAK", "Could be a meteor, a headlight, or a bug close to the lens."],
    blink: ["IT BLINKED", "Most likely a plane. Planes flash about once a second."],
    turned: ["IT CHANGED COURSE", "Often a bird, a bug, a bat or a drone. A nudge to the phone can look like this too."],
    steady: ["STEADY AND STRAIGHT", "Often a satellite, or a high plane whose blinking is too faint to catch."]
  };
  const hms = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
  let seenSky = [];                                               // this visit only: pictures are never written to storage
  async function skyBegin() {
    const r = await start("sky", { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }, "sky"); if (!r) return;
    seenSky = []; r.n = 0; r.wall = Date.now() - performance.now(); lab.go("skyrun", {}); if (!await watchVideo(r)) return; const v = r.video; for (let i = 0; i < 40 && !v.videoWidth; i++) await new Promise((q) => setTimeout(q, 100)); if (live !== r || !v.videoWidth) return live === r ? lab.go("sky", { say: "THE CAMERA SENT NO PICTURE. TRY AGAIN." }) : undefined;
    skyWatch(r);
  }
  function skyWatch(r) {
    const v = r.video, k = 640 / Math.max(v.videoWidth, v.videoHeight), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k), cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d", { willReadFrequently: true }), Y = new Uint8Array(w * h), W = (r.W = watcher(w, h));
    const shape = v.videoWidth > v.videoHeight; let last = 0, settle = performance.now() + 2500, tuned = false, trail = null, sat = 0, shook = 0; r.off = [];
    const grab = () => { g.drawImage(v, 0, 0, w, h); const D = g.getImageData(0, 0, w, h).data; let s = 0; for (let i = 0, j = 0; j < D.length; i++, j += 4) s += Y[i] = (D[j] * 77 + D[j + 1] * 150 + D[j + 2] * 29) >> 8; return s / Y.length; };
    r.finish = (e) => {
      const o = Object.assign({}, e, { at: r.wall + e.t0 }); if (trail) { const own = document.createElement("canvas"); own.width = w; own.height = h; const q = own.getContext("2d"); q.drawImage(trail, 0, 0); q.strokeStyle = "rgba(255,217,138,0.8)"; for (const p of [e.from, e.to]) q.strokeRect(p[0] * w - 9, p[1] * h - 9, 18, 18); q.fillStyle = "#ffd98a"; q.font = "13px monospace"; q.fillText("CE-5 BEACON SKY WATCH  " + new Date(o.at).toLocaleString(), 8, h - 9); o.pic = own.toDataURL("image/jpeg", 0.88); }
      seenSky.unshift(o); seenSky = seenSky.slice(0, 12); r.n++; list();
      if (Date.now() - sat > 20000) { sat = Date.now(); satCheck(o.at, null).then((m) => { if (m) { o.sat = m; list(); } }).catch(() => {}); }
    };
    const step = (now) => {
      if (live !== r) return; r.raf = requestAnimationFrame(step); if (now - last < 95 || v.readyState < 2) return; last = now; if (v.videoWidth && shape !== v.videoWidth > v.videoHeight) { W.flush().forEach(r.finish); cancelAnimationFrame(r.raf); return skyWatch(r); } const m = grab();   // turned on its side: new shape, fresh start
      if (now < settle) { say("snSay", "SETTLING. LEAVE THE PHONE STILL."); return; }
      if (!tuned) { tuned = true; settle = now + 2000; W.reset(); tune(r, m).then(() => { settle = performance.now() + 1800; W.reset(); }); return; }
      const q = W.feed(Y, now); if (q.shake) shook = now;
      if (q.fresh.length) { buzzRaw([70, 60, 70, 60, 140]); tone(880, 0.35, 0.05); if (!trail) { trail = document.createElement("canvas"); trail.width = w; trail.height = h; trail.getContext("2d").drawImage(cv, 0, 0); } }
      if (trail && q.live) { const c = trail.getContext("2d"); c.globalCompositeOperation = "lighten"; c.drawImage(cv, 0, 0); }
      q.done.forEach(r.finish); if (!q.live) trail = null;
      say("snSay", now - shook < 2500 ? "THE WHOLE PICTURE MOVED. PROP THE PHONE UP FIRMLY, AWAY FROM LAMPS AND FAST CLOUDS." : q.busy ? "TOO MANY LIGHTS AT ONCE. TRY A DARKER PATCH OF SKY." : q.warm ? "LEARNING THE STARS. LEAVE THE PHONE STILL." : q.live ? "SOMETHING IS MOVING" : "WATCHING · " + r.n + " CAUGHT");
    }; r.raf = requestAnimationFrame(step);
  }
  async function tune(r, m) {                                     // in the dark, if the phone lets a web page do it: focus far, hold the shutter open, raise the gain
    const c = caps(r); r.night = false; if ((c.focusMode || []).includes("manual") && c.focusDistance && c.focusDistance.max) await set(r, { focusMode: "manual", focusDistance: c.focusDistance.max });
    if (m > 45 || !(c.exposureMode || []).includes("manual") || !c.exposureTime || !c.iso || live !== r) return;
    r.night = await set(r, { exposureMode: "manual", exposureTime: Math.min(c.exposureTime.max, 1000), iso: Math.min(c.iso.max, 3200) }); if (!r.night) await set(r, { exposureMode: "continuous" });
  }
  const item = (o, i) => '<div class="snSeen">' + (o.pic ? '<img src="' + o.pic + '" alt="The light\'s trail">' : "") + "<div><b>" + KIND[o.kind][0] + "</b><br>" + hms(o.at) + " · " + (o.s < 10 ? o.s.toFixed(1) : Math.round(o.s)) + " S<br>" + KIND[o.kind][1] + (o.sat ? '<br><span class="labNote">' + esc(o.sat) + "</span>" : "") + (o.pic ? "<br>" + '<button type="button" class="labBtn" data-act="skysave" data-v="' + i + '">SAVE PICTURE</button>' : "") + "</div></div>";
  function list() { const e = $("snList"); if (e) e.innerHTML = seenSky.map(item).join(""); }
  function skyEnd() {
    const r = live; if (!r || r.kind !== "sky") return; if (r.W) r.W.flush().forEach(r.finish); const s = Math.round((performance.now() - r.t0) / 1000); keep({ k: "sky", s, n: r.n }); lab.go("skydone", { s, n: r.n });
  }

  /* ---- FROM THE MOUSE LAB. Two findings from light-controlled mice, turned into tests a person can take with no surgery and no genes changed ---- */
  function quiet(kind) { stop(); ambStop(); wakeOn(); return (live = { kind, t0: performance.now() }); }   // an experiment that needs no camera and no mic

  /* READY, FIRE. Chen 2026: one flash onto 20 brain cells set off a learned move, but only in a mouse that was engaged. Here the trigger is a dim dot, and what changes is you */
  const MOVE = "LRL", CLEAN = 6, EACH = 10;
  function fireDeck() { const D = []; for (let i = 0; i < EACH; i++) D.push("ready", "cold"); D.push("trick", "trick", "trick"); for (let i = D.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [D[i], D[j]] = [D[j], D[i]]; } return D; }
  function fireBegin() { const r = quiet("fire"); r.D = fireDeck(); r.i = 0; r.warm = 0; r.R = { ready: [], cold: [] }; r.M = { ready: [], cold: [] }; r.soon = 0; r.slips = 0; r.phase = "learn"; r.seq = ""; lab.go("firerun", {}); fireFace("LEARN THE MOVE: LEFT, RIGHT, LEFT. QUICK AND SMOOTH. " + CLEAN + " TO GO", 0, 0); }
  function fireFace(t, ring, dot) { say("snSay", t); if ($("snRing")) $("snRing").style.opacity = ring ? 1 : 0; if ($("snDot")) $("snDot").style.opacity = dot ? 1 : 0; }
  function fireNext(t) {
    const r = live; clearTimeout(r.to); cancelAnimationFrame(r.raf); r.seq = ""; r.on = 0; r.phase = "rest"; fireFace(t || "", 0, 0);
    if (r.i >= r.D.length || r.slips + r.soon > 20) return fireEnd(); const kind = r.D[r.i];
    r.to = setTimeout(() => {
      if (live !== r) return; r.phase = "wait"; if (kind !== "cold") fireFace("READY...", 1, 0); else fireFace("", 0, 0);
      r.to = setTimeout(() => {
        if (live !== r) return; if (kind === "trick") { r.i++; return fireNext("NO LIGHT THAT TIME. GOOD WAIT."); }
        r.raf = requestAnimationFrame(() => { if (live !== r) return; fireFace("", kind !== "cold", 1); r.phase = "go"; r.raf = requestAnimationFrame((now) => { r.on = now; }); r.to = setTimeout(() => { if (live === r) { r.slips++; r.D.push(kind); r.i++; fireNext("TOO SLOW. THAT ONE COMES BACK LATER."); } }, 2500); });
      }, kind === "trick" ? 2400 : kind === "ready" ? 900 + Math.random() * 800 : 1800 + Math.random() * 3600);
    }, 1100);
  }
  function fireTap(k, at) {
    const r = live; if (!r || r.kind !== "fire") return;
    if (r.phase === "learn") {
      if (r.seq === "" ) r.a = at; r.seq += k; if (!MOVE.startsWith(r.seq)) { r.seq = ""; return fireFace("LEFT, RIGHT, LEFT. TRY AGAIN", 0, 0); }
      if (r.seq === MOVE) { r.seq = ""; if (at - r.a < 1500) r.warm++; if (r.warm >= CLEAN) { fireNext("GOT IT. NOW MAKE THAT MOVE THE MOMENT THE DOT LIGHTS."); } else fireFace((at - r.a < 1500 ? "GOOD. " : "A LITTLE QUICKER. ") + (CLEAN - r.warm) + " TO GO", 0, 0); } return;
    }
    if (r.phase === "wait") { r.soon++; r.D.push(r.D[r.i]); r.i++; return fireNext("TOO SOON. WAIT FOR THE DOT."); }
    if (r.phase !== "go" || !r.on) return; const kind = r.D[r.i]; if (r.seq === "") r.a = at; r.seq += k;
    if (!MOVE.startsWith(r.seq) || r.a - r.on < 80) { const early = r.a - r.on < 80; if (early) r.soon++; else r.slips++; r.D.push(kind); r.i++; return fireNext(early ? "THAT WAS A GUESS. WAIT FOR THE DOT." : "WRONG MOVE. LEFT, RIGHT, LEFT."); }
    if (r.seq === MOVE) { r.R[kind].push(r.a - r.on); r.M[kind].push(at - r.a); r.i++; fireNext(""); }
  }
  function shuffleOdds(a, b, times) {                             // how often plain luck gives a gap this big: deal the same numbers out again and again
    const all = a.concat(b), gap = mean(b) - mean(a); let n = 0; const N = times || 4000; for (let t = 0; t < N; t++) { for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } if (mean(all.slice(a.length)) - mean(all.slice(0, a.length)) >= gap - 1e-9) n++; } return (n + 1) / (N + 1);
  }
  function fireEnd() {
    const r = live, R = r.R, M = r.M; if (R.ready.length < 6 || R.cold.length < 6) return lab.go("fire", { say: "TOO MANY SLIPS TO JUDGE. NOTHING SAVED. TAKE IT A LITTLE SLOWER." });
    const o = { r: Math.round(mid(R.ready)), c: Math.round(mid(R.cold)), mr: Math.round(mid(M.ready)), mc: Math.round(mid(M.cold)), soon: r.soon, p: shuffleOdds(R.ready, R.cold) }; tone(523, 0.8); o.full = !keep({ k: "fire", r: o.r, c: o.c, mr: o.mr, mc: o.mc, p: Math.round(o.p * 1e4) / 1e4 }); lab.go("firedone", o);
  }

  /* NEW SENSE. Wu 2025: mice learned to tell one secret light pattern from others, only by being rewarded. Here the pattern is a buzz or a tone, short and long */
  const ROUND = 15;
  const flat = (p) => p.every((x) => x === p[0]), apart = (a, b) => a.reduce((n, x, i) => n + (x !== b[i] ? 1 : 0), 0);
  const ALL = Array.from({ length: 16 }, (_, i) => [8, 4, 2, 1].map((b) => (i & b ? 1 : 0)));
  function others(secret, level) { return ALL.filter((p) => (level ? apart(p, secret) === 1 : apart(p, secret) >= 3)); }   // first ones that feel very different, then ones with a single beat changed
  function codeBegin() {
    const r = quiet("code"), T = ALL.filter((p) => !flat(p)); r.feel = lab.state().ch !== "tone"; if (!r.feel && muted) return lab.go("code", { ch: "tone" }); r.secret = T[Math.floor(Math.random() * T.length)]; r.i = 0; r.got = [0, 0]; r.L = []; lab.go("coderun", {}); say("snSay", "ONE PATTERN IS THE SECRET. NOBODY TELLS YOU WHICH. GUESS, AND LEARN."); r.to = setTimeout(codePlay, 2600);
  }
  function codePlay() {
    const r = live; if (!r || r.kind !== "code") return; const level = r.i < ROUND ? 0 : 1; r.is = Math.random() < 0.5;       // a fresh coin every time, so what came before says nothing (proofs/SafeSense.lean)
    const O = others(r.secret, level), p = r.is ? r.secret : O[Math.floor(Math.random() * O.length)]; let t = 0; const P = []; p.forEach((x, i) => { const on = x ? 260 : 60; P.push(on); if (i < 3) P.push(190); t += on + 190; });
    if (r.feel) buzzRaw(P); else try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); let s = ac.currentTime + 0.05; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 330; g.gain.setValueAtTime(0, s); o.connect(g); g.connect(master()); o.start(s); for (let i = 0; i < P.length; i += 2) { const on = P[i] / 1000; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.14, s + 0.01); g.gain.setValueAtTime(0.14, s + on - 0.01); g.gain.linearRampToValueAtTime(0, s + on); s += on + (P[i + 1] || 0) / 1000; } o.stop(s + 0.05); } catch (e) {}
    say("snBig", r.i + 1 + " / " + 2 * ROUND); say("snSay", r.feel ? "FEEL..." : "LISTEN..."); r.to = setTimeout(() => { if (live !== r) return; r.ask = true; say("snSay", "WAS THAT THE SECRET ONE?"); codeKeys(true); }, t + 80);
  }
  const codeKeys = (on) => { const e = $("snAsk"); if (!e) return; e.classList.toggle("wait", !on); e.querySelectorAll("button").forEach((b) => { b.disabled = !on; }); };
  function codeSay(yes) {
    const r = live; if (!r || r.kind !== "code" || !r.ask) return; r.ask = false; codeKeys(false); const ok = yes === r.is; r.got[r.i < ROUND ? 0 : 1] += ok ? 1 : 0; r.L.push(ok ? 1 : 0); r.i++; tone(ok ? 784 : 220, 0.3, 0.06); say("snSay", ok ? "RIGHT" : "NO");
    if (r.i === 2 * ROUND) return (r.to = setTimeout(() => { const o = { a: r.got[0], b: r.got[1], L: r.L, secret: r.secret, feel: r.feel, ch: r.feel ? "buzz" : "tone" }; o.p = lab.test.tail(2 * ROUND, o.a + o.b); o.full = !keep({ k: "code", a: o.a, b: o.b, n: ROUND, ch: r.feel ? "buzz" : "tone" }); lab.go("codedone", o); }, 900));
    r.to = setTimeout(() => { if (live !== r) return; if (r.i === ROUND) { say("snSay", "HARDER NOW: THE WRONG ONES DIFFER BY A SINGLE BEAT."); r.to = setTimeout(codePlay, 2600); } else codePlay(); }, 900);
  }
  const odds = (p) => (p < 0.001 ? "UNDER 1 IN 1,000" : p < 0.01 ? "ABOUT 1 IN " + Math.round(1 / p) : Math.round(100 * p) + "%");

  /* ---- the pages ---- */
  const note = (t) => (t ? '<p class="labNote" role="status">' + t + "</p>" : ""), full = (o) => (o.full ? note("THIS BROWSER'S STORAGE IS FULL. THIS ONE COULD NOT BE KEPT.") : "");
  const past = (k, f) => { const L = rows().filter((r) => r.k === k).slice(-5).reverse(); return L.length ? "<h3>BEFORE</h3><p>" + L.map((r) => new Date(r.t).toLocaleDateString([], { month: "short", day: "numeric" }) + " · " + f(r)).join("<br>") + "</p>" : ""; };
  const row = (a, n, d) => '<button type="button" class="labRow" data-act="' + a + '"><b>' + n + "</b><span>" + d + "</span></button>";
  const pages = {
    heart: (o) => note(o.say) + "<p>Rest a fingertip on the back camera. Its light shines through, and each heartbeat makes your finger a hair darker. The camera can see that.</p>" +
      "<p><b>The experiment:</b> with your eyes closed, count the heartbeats you feel inside. No finger on your wrist or neck. The camera counts too, then you compare.</p><p>Count <b>only what you really feel</b>. Zero is a fair answer. In one study of 123 people, scores fell by about half when they were told to stop guessing (" + link("https://doi.org/10.1016/j.biopsycho.2018.09.004", "Desmedt 2018") + ").</p>" +
      btn("heartbegin", "COUNT MY HEART", "main").replace("data-act", 'data-v="count" data-act') + btn("heartbegin", "JUST READ MY PULSE").replace("data-act", 'data-v="read" data-act') + btn("home", "BACK") +
      '<p class="labNote">THE PHONE WILL ASK FOR THE CAMERA. NO PICTURE IS KEPT OR SENT. THE LIGHT CAN GET WARM: LIFT YOUR FINGER IF IT DOES. FOR CURIOSITY, NOT A MEDICAL READING. IF YOUR HEART WORRIES YOU, ASK A DOCTOR, NOT THIS.</p>' +
      past("heart", (r) => "FELT " + r.said + " OF " + r.real) + past("pulse", (r) => r.bpm + " BPM"),
    heartrun: () => '<div class="labBig" id="snBig" role="status"></div><p id="snSay" class="snSay" role="status">OPENING THE CAMERA...</p>' + (live && live.count ? "" : '<canvas id="snTrace" class="snTrace" role="img" aria-label="Your pulse"></canvas>') + btn("heart", "STOP"),
    heartask: (o) => "<h3>HOW MANY BEATS DID YOU FEEL?</h3>" + '<label class="labRange"><span id="snSaid">' + (o.said === undefined ? "SLIDE TO YOUR COUNT" : o.said) + '</span><input type="range" id="snF" min="0" max="120" step="1" value="' + (o.said || 0) + '" aria-label="Beats you felt"></label>' + btn("less", "ONE LESS") + btn("more", "ONE MORE") + '<p id="snMsg" class="labNote" role="status"></p>' + btn("heartsaid", "SHOW ME", "main") + btn("heart", "THROW IT AWAY"),
    heartdone: (o) => {
      const c = o.said !== undefined, a = c ? near(o.real, o.said) : 0;
      return '<div class="labBig">' + (!c ? o.bpm + " BEATS A MINUTE" : o.said === 0 ? "YOUR HEART KEPT QUIET" : a >= 0.85 ? "YOU CAN FEEL YOUR OWN HEART" : a >= 0.6 ? "YOU CAUGHT A GOOD PART OF IT" : o.said > o.real ? "YOU FELT MORE THAN THERE WERE" : "MOST OF THEM SLIPPED BY") + "</div>" + full(o) +
        (c ? "<p>You felt <b>" + o.said + "</b>. The camera counted <b>" + o.real + "</b> in " + Math.round(o.len / 1000) + " seconds, about " + o.bpm + " a minute.</p><p>Not feeling it is common, and it is not a bad sign. Try it again lying down, or after a Slow Glow, and see if it changes.</p>" : "<p>Try it before and after a Slow Glow. Does your heart settle?</p>") +
        btn("feel", "FEEL MY HEARTBEAT", "main") + btn("heart", "AGAIN") + btn("home", "DONE") + '<p id="snMsg" class="labNote" role="status"></p>';
    },
    hum: (o) => note(o.say) + "<p>Hum one long, easy note with your lips closed. The rings follow you: a higher note packs them tighter, a wavering one bends them, and each note has its own colour.</p><p>The body part is real too. Humming made about <b>15 times</b> as much nitric oxide flow out of the nose as quiet breathing did (" + link("https://doi.org/10.1164/rccm.200202-138bc", "Weitzberg and Lundberg 2002") + "). It is a gas the sinuses make. Whether that does you any good is not settled.</p>" +
      btn("humbegin", "START HUMMING", "main") + btn("home", "BACK") + '<p class="labNote">THE PHONE WILL ASK FOR THE MICROPHONE. YOUR VOICE IS MEASURED AND DROPPED AT ONCE: NOTHING IS RECORDED OR SENT. STOP IF YOU FEEL LIGHT-HEADED.</p>' + past("hum", (r) => r.s + " S AT " + r.f + " HZ"),
    humrun: () => '<div class="labBig" id="snBig">...</div><canvas id="snPat" class="snPat" role="img" aria-label="Rings that follow your voice"></canvas><p id="snSay" class="snSay" role="status"></p>' + btn("humend", "STOP", "main"),
    humdone: (o) => '<div class="labBig">YOUR LONGEST HUM: ' + o.s + " SECONDS</div>" + full(o) + "<p>" + (o.best && o.s > o.best ? "A new best. Before this it was " + o.best + "." : o.best ? "Your best so far is " + Math.max(o.best, o.s) + "." : "That is your first one.") + " Your usual note was near " + o.f + " Hz.</p>" + btn("humbegin", "AGAIN", "main") + btn("home", "DONE"),
    sky: (o) => note(o.say) + "<p>Prop the phone up with its back camera on the sky, then lie back. It watches for lights that move. When it catches one it buzzes" + (buzzCan() ? "" : " (not on this phone)") + " and chirps, keeps a picture of the trail, and looks up which satellites were lit overhead.</p><p><b>What it can miss:</b> a phone camera sees far less than your eyes at night. It catches planes, the space station and bright satellites. Faint ones will slip by. It cannot tell what a light <b>is</b>, only how it moved.</p>" +
      btn("skybegin", "WATCH THE SKY", "main") + btn("home", "BACK") + '<p class="labNote">THE PHONE WILL ASK FOR THE CAMERA. NOTHING IS SENT, AND PICTURES VANISH WHEN YOU CLOSE THE PAGE UNLESS YOU SAVE THEM. IT USES A LOT OF BATTERY: PLUG IN FOR A LONG WATCH. NEVER POINT IT AT THE SUN.</p>' + (targetIsMine ? "" : '<p class="labNote">FOR SATELLITES OVER YOU, SET YOUR SPOT WITH THE GPS KEY FIRST.</p>') + past("sky", (r) => Math.max(1, Math.round(r.s / 60)) + " MIN, " + r.n + " CAUGHT") + (seenSky.length ? '<h3>CAUGHT THIS VISIT</h3><div id="snList">' + seenSky.map(item).join("") + "</div>" : ""),
    skyrun: () => '<video id="snVid" class="snVid" muted playsinline></video><p id="snSay" class="snSay" role="status">OPENING THE CAMERA...</p>' + btn("skyend", "STOP", "main") + '<div id="snList"></div>',
    mouse: () => "<h3>WHAT THEY DID</h3><p>In San Diego, mice learned to press a lever. Scientists found about 20 brain cells that fire just before the press, and lit up those cells with one brief pulse of laser light. The mouse made the move it had learned, with nobody asking (" + link("https://doi.org/10.1038/s41586-026-11174-3", "Chen and others, Nature 2026") + ").</p><p>The part most stories skip: it only worked when the mouse was <b>engaged and ready</b>. Same light, same cells, a mouse that had tuned out: nothing.</p>" +
      "<h3>COULD LIGHT DO THAT TO YOU?</h3><p>Not from a phone. Your brain cells do not react to light. Those mice had a gene added so theirs would, and the light went in through a window in the skull. The first reported case of it helping a person came in 2021. A blind man had that kind of gene put into one eye, and with special goggles he could find, count and touch objects (" + link("https://doi.org/10.1038/s41591-021-01351-4", "Sahel 2021") + "). That is medicine, done by doctors.</p>" +
      "<h3>WHAT DOES CARRY OVER</h3><p><b>Moves are stored, then released.</b> People asked to get ready for a move, then startled by a very loud sound, did the same move in almost half the usual time. Most said something other than their own will did it (" + link("https://doi.org/10.1111/j.1469-7793.1999.0931u.x", "Valls-Solé 1999, 14 people") + "). We use a dim dot, not a bang, so expect a smaller effect.</p>" + btn("fire", "TRY READY, FIRE", "main") +
      "<p><b>A brain can learn a new kind of signal.</b> In Chicago, mice learned to pick out one secret pattern of light shone through the skull. The first level took them a middle value of 8 sessions. Mice without the added gene were still guessing after 20 (" + link("https://pmc.ncbi.nlm.nih.gov/articles/PMC12997384/", "Northwestern, 2025") + ").</p>" + btn("code", "TRY NEW SENSE", "main") +
      "<h3>WHAT LEAN ADDS</h3><p>Lean is a program that checks a proof line by line. It cannot prove anything about your brain. It can prove our tests are fair: in New Sense no guessing trick gets past half on average, and in Hum no sound can make the picture flicker (" + link("https://github.com/pizzy00/ce5-beacon/blob/main/proofs/SafeSense.lean", "read the proofs") + ").</p>" + btn("home", "BACK"),
    fire: (o) => note(o.say) + "<p>A light set off a mouse's learned move, but only when the mouse was ready for it. Is that true of you?</p><p><b>What you do.</b> Learn a small move: tap LEFT, RIGHT, LEFT. Then make it the moment a dim dot lights up. Sometimes a ring warns you it is coming. Sometimes the dot comes cold. Now and then the ring lies. It takes about two minutes.</p>" + btn("firebegin", "BEGIN", "main") + btn("home", "BACK") + '<p class="labNote">ONE SMALL DIM DOT EVERY FEW SECONDS. NOT A STROBE. NOT WHILE DRIVING OR WALKING.</p>' + past("fire", (r) => "READY " + r.r + " MS, COLD " + r.c + " MS"),
    firerun: () => '<div class="snFace"><div id="snRing"></div><div id="snDot"></div></div><p id="snSay" class="snSay" role="status"></p><div class="snPads"><button type="button" class="labBtn" data-pad="L">LEFT</button><button type="button" class="labBtn" data-pad="R">RIGHT</button></div>' + btn("fire", "STOP"),
    firedone: (o) => { const g = o.c - o.r, same = Math.abs(o.mr - o.mc) <= 0.15 * Math.max(o.mr, o.mc), sure = o.p < 0.05 && g > 0;
      return '<div class="labBig">' + (sure ? "BEING READY MADE YOU " + g + " MS FASTER" : g > 0 ? "A SMALL EDGE, MAYBE LUCK" : "READY OR NOT, ABOUT THE SAME") + "</div>" + full(o) + "<p>Same dot every time. Ready, you started in <b>" + o.r + " ms</b>. Cold, <b>" + o.c + " ms</b>. The chance of a gap like that by luck: <b>" + odds(o.p) + "</b>.</p><p>The move itself took " + o.mr + " ms when ready and " + o.mc + " ms cold. " + (same ? "Nearly the same, which fits the idea that the whole move was stored, and the dot only let it go." : "Not the same, so more changed than the starting time.") + "</p>" + (o.soon ? "<p>You jumped early " + o.soon + (o.soon === 1 ? " time." : " times.") + "</p>" : "") +
        '<p class="labNote">THE TIMES INCLUDE A SMALL DELAY FROM THE SCREEN AND THE TOUCH GLASS. IT IS THERE BOTH WAYS, SO THE GAP IS FAIR. SURPRISE AND WAITING LONGER BOTH PLAY A PART IN COLD.</p>' + btn("firebegin", "AGAIN", "main") + btn("home", "DONE"); },
    code: (o) => { const ch = o.ch || (o.ch = buzzCan() && navigator.maxTouchPoints > 0 ? "buzz" : "tone"), off = ch === "tone" && muted;
      return note(o.say) + "<p>Mice learned to read a secret pattern of light sent straight to the brain. Nobody explained it. They were only rewarded when they got it right.</p><p>Your turn, through your skin or your ears. Every pattern is four beats, short or long. <b>One is the secret.</b> After each, say whether that was it. You are told only RIGHT or NO. Thirty in all, and the second half is harder.</p><h3>HOW IT REACHES YOU</h3>" + '<div class="labChips">' + [["buzz", "FEEL IT"], ["tone", "HEAR IT"]].map(([k, t]) => '<button type="button" class="labBtn labChip' + (ch === k ? " on" : "") + '" aria-pressed="' + (ch === k) + '" data-act="codeset" data-v="' + k + '">' + t + "</button>").join("") + "</div>" +
        (ch === "buzz" ? '<p class="labNote">' + (buzzCan() ? "HOLD THE PHONE IN YOUR HAND. IF YOU FEEL NOTHING, VIBRATION IS OFF IN YOUR PHONE'S SETTINGS: PICK HEAR IT." : "THIS DEVICE CANNOT BUZZ. PICK HEAR IT.") + "</p>" : off ? '<p class="labNote" role="status">THE SOUND IS OFF. TAP THE SPEAKER KEY ON THE CHART FIRST.</p>' : "") + (off || (ch === "buzz" && !buzzCan()) ? "" : btn("codebegin", "BEGIN", "main")) + btn("home", "BACK") + past("code", (r) => r.a + " OF " + r.n + ", THEN " + r.b + " OF " + r.n + (r.ch === "buzz" ? " BY FEEL" : " BY EAR")); },
    coderun: () => '<div class="labBig" id="snBig"></div><p id="snSay" class="snSay" role="status"></p><div class="snPads wait" id="snAsk"><button type="button" class="labBtn" data-act="codeyes" disabled>THAT IS IT</button><button type="button" class="labBtn" data-act="codeno" disabled>NOT IT</button></div>' + btn("code", "STOP"),
    codedone: (o) => { const k = o.a + o.b, n = 2 * ROUND; return '<div class="labBig">' + (o.p < 0.01 ? "YOUR BRAIN LEARNED THE CODE" : o.p < 0.05 ? "IT IS STARTING TO STICK" : "NO SIGN OF LEARNING YET") + "</div>" + full(o) + "<p>Easy half: <b>" + o.a + " of " + ROUND + "</b>. Hard half: <b>" + o.b + " of " + ROUND + "</b>. Pure guessing gets about half. The chance of " + k + " or more out of " + n + " by luck: <b>" + odds(o.p) + "</b>.</p><p>The secret was <b>" + o.secret.map((x) => (x ? "LONG" : "SHORT")).join(", ") + "</b>. Did you know it in words, or just feel it?</p><p>" + (o.b >= 12 ? "You could tell patterns apart by a single beat." : "One changed beat is hard to catch. Most senses sharpen with practice, so try again tomorrow.") + "</p>" + btn("codebegin", "NEW SECRET", "main") + btn("home", "DONE"); },
    skydone: (o) => '<div class="labBig">' + (o.n ? o.n + (o.n === 1 ? " LIGHT CAUGHT" : " LIGHTS CAUGHT") : "A QUIET SKY") + "</div><p>" + (o.n ? "Watched for " + Math.max(1, Math.round(o.s / 60)) + " min. Save any picture you want to keep: they go when you close this page." : "Nothing moved that the camera could see. Your eyes may have done better.") + '</p><div id="snList">' + seenSky.map(item).join("") + "</div>" + btn("skybegin", "WATCH AGAIN") + btn("home", "DONE")
  };
  let st = {};
  const said = (v) => { const o = lab.state(); o.said = Math.max(0, Math.min(120, v)); $("snF").value = o.said; say("snSaid", String(o.said)); };
  const acts = {
    heart: () => lab.go("heart", {}), heartbegin: heartBegin, less: () => said((lab.state().said || 0) - 1), more: () => said((lab.state().said || 0) + 1),
    heartsaid: () => { const o = lab.state(); if (o.said === undefined) return say("snMsg", "SLIDE TO YOUR COUNT FIRST. FELT NONE? TAP ONE LESS."); o.full = !keep({ k: "heart", bpm: o.bpm, real: o.real, said: o.said }); lab.go("heartdone", o); },
    feel: () => feel(lab.state()), hum: () => lab.go("hum", {}), humbegin: humBegin, humend: humEnd, sky: () => lab.go("sky", {}), skybegin: skyBegin, skyend: skyEnd,
    mouse: () => lab.go("mouse", {}), fire: () => lab.go("fire", {}), firebegin: fireBegin, code: () => lab.go("code", {}), codebegin: codeBegin, codeyes: () => codeSay(true), codeno: () => codeSay(false), codeset: (b) => { const o = lab.state(); o.ch = b.dataset.v; const y = $("labCard").scrollTop; lab.go("code", o); $("labCard").scrollTop = y; const e = document.querySelector('#labBody [data-act=codeset][data-v="' + o.ch + '"]'); if (e) e.focus({ preventScroll: true }); },
    skysave: (b) => { const o = seenSky[+b.dataset.v]; if (!o || !o.pic) return; const a = document.createElement("a"); a.href = o.pic; a.download = "sky-watch-" + new Date(o.at).toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".jpg"; document.body.appendChild(a); a.click(); a.remove(); }
  };
  const OWN = { heart: ["heartrun"], hum: ["humrun"], sky: ["skyrun"], fire: ["firerun"], code: ["coderun"] };
  lab.add({
    pages, acts, stop, get busy() { return !!live; },
    leave: (to) => { hush(); if (live && !OWN[live.kind].includes(to)) stop(); else if (!live) turn++; if (!/^heart/.test(to)) { if (buzzCan()) buzzRaw(0); } },
    after: (s) => { if (s === "heartask") $("snF").oninput = (e) => said(+e.target.value); if (s === "firerun") document.querySelectorAll("#labBody [data-pad]").forEach((b) => { b.addEventListener("pointerdown", (e) => { e.preventDefault(); fireTap(b.dataset.pad, e.timeStamp || performance.now()); }); }); },
    rows: () => "<h3>WITH YOUR CAMERA AND MICROPHONE</h3>" + row("heart", "HEART SENSE", "Can you feel your own heart beat? The camera checks.") + row("hum", "HUM", "Your voice bends the light.") + row("sky", "SKY WATCH", "The phone watches the sky and buzzes when a light moves.") + "<h3>FROM THE MOUSE LAB, MADE FOR PEOPLE</h3>" + row("mouse", "THE LIGHT THAT MOVED A MOUSE", "A 2026 study, and what it means for you.") + row("fire", "READY, FIRE", "Does the same light work faster when you are ready?") + row("code", "NEW SENSE", "Learn a secret pattern through your skin."),
    lines: () => { const L = rows(), H = L.filter((r) => r.k === "heart"), M = L.filter((r) => r.k === "hum"), F = L.filter((r) => r.k === "fire"), C = L.filter((r) => r.k === "code"), P = L.filter((r) => r.k === "pulse"), d = (r) => new Date(r.t).toISOString().slice(0, 16); return (H.length ? "\nHeartbeats I felt against the camera's count: " + H.map((r) => d(r) + " " + r.said + "/" + r.real + " at " + r.bpm + " bpm").join("; ") : "") + (P.length ? "\nPulse readings: " + P.map((r) => d(r) + " " + r.bpm + " bpm").join("; ") : "") + (M.length ? "\nLongest hums: " + M.map((r) => d(r) + " " + r.s + " s at " + r.f + " Hz").join("; ") : "") + (F.length ? "\nReaction time to a dim dot, warned against unwarned (ms): " + F.map((r) => d(r) + " " + r.r + "/" + r.c).join("; ") : "") + (C.length ? "\nLearning a secret pattern by right or wrong alone, easy then hard half: " + C.map((r) => d(r) + " " + r.a + "/" + r.n + ", " + r.b + "/" + r.n + " by " + r.ch).join("; ") : ""); },
    wipe: () => { try { localStorage.removeItem(KEY); } catch (e) {} }, count: () => rows().length
  });
  document.addEventListener("keydown", (e) => { if (live && live.kind === "fire" && !e.repeat && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); e.stopPropagation(); fireTap(e.key === "ArrowLeft" ? "L" : "R", e.timeStamp || performance.now()); } }, true);
  return { rows, test: { fireDeck, shuffleOdds, others, apart, ALL, pulse, pitch, follow, watcher, covered, near, SLEW, get live() { return live; } } };
})();
