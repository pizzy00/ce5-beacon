# CE-5 Beacon

A contact console for the night sky, in your pocket.

**Live:** https://pizzy00.github.io/ce5-beacon/

Pick an alien star system on a turning sky, press START, and ride Polaris to Sol to Luna to Earth, then descend on real satellite imagery onto the exact spot you are standing. A breath bar keeps the pace. A calm voice reads the first-night guide in nine languages. Each system carries a portrait of who you are calling, drawn from witness accounts. The Hubble Ultra Deep Field sits behind the chart. Nearly everything is a setting.

The console installs as a home-screen app. After the first successful cache fill, the chart, sky preview and journal work offline. Weather and map imagery need a connection. The public board is read-only by default.

## Tonight's sky

Open the weather button and move the time slider or tap the chart. The cyan line marks the preview time. The amber line marks the current time when it falls inside the chart. The sky dome faces up, with north at the top and east on the left. Its numbered dots show up to three of your enabled destinations above the horizon, ranked by altitude. Tap a name to select it for the next session. The preview does not schedule a launch.

The bearings are estimates for your target spot. The upward arrow gives elevation above the horizon. Clouds, daylight and local terrain can obscure a target. Without a forecast the app uses the Sun and Moon alone. Gaps in a partial forecast do not count as clear skies.

Expand **Research stars** for a separate list of 18 objects from the local CE5 research catalog. Pick a star and tap **Highest tonight** to jump to its highest sampled altitude during the displayed night. A downward arrow means the star is below the horizon. The violet track uses five-minute steps. These are research subjects with no confirmed technosignatures.

## Public board

With an empty `BOARD_RELAY`, the app reads the existing board, keeps new trips on the device and lets you save an idea draft locally. Previously queued submissions remain in browser storage. Enabling sync on the production site resumes the queue and daily visit counts. Never put a GitHub credential in the page or repository.

An optional Cloudflare Worker lives in `relay/`. To enable it, use a fresh owner credential restricted to Issues write access on `pizzy00/ce5-board`. Revoke any previous browser credential. In the relay directory, choose an unused [rate limit namespace](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), deploy with Wrangler and set the Worker secret with `wrangler secret put BOARD_SECRET`. Set `BOARD_RELAY` in the page to the deployed HTTPS URL ending in `/board`. Keep local secret files outside this public Pages tree.

The relay accepts public input. It restricts the issue format and destination and rate limits requests by IP. Its origin filter is a browser check. It does not authenticate visitors. Review traffic and abuse controls before enabling public writes.

## Tests

Run `node tests/relay.mjs` for the simulated board checks. With Playwright and Chrome installed, run `node tests/smoke.cjs` for the app checks. They use a temporary loopback server and block external requests.

## Run it

Open the live link on a phone or tablet. To run it locally:

```
python -m http.server 8000
```

then open http://localhost:8000/ in Chrome. It needs to be served over http, not opened as a file, for the service worker and the tiles.

## What is in here

- `index.html` is the whole app: the star chart, the shaded Earth, the journey stages, the descent, the settings, the guide.
- `styles.css` and `sw.js` are the sheet and the service worker (offline cache). `room.js` is the group-session transport over `vendor/peerjs/`.
- `voice/` holds the guide and the system read-outs, him and her, in English, Spanish, Portuguese, French, German, Russian, Chinese and Japanese.
- `sky/` holds the photographs behind the chart. `earth/` holds the day, night and cloud maps. `species/` holds the portraits. `photos/` holds the missile photographs shown after the flash. `lang/` holds the interface translations.

## Credits

- Sky photographs: Hubble Ultra Deep Field 2014, NASA, ESA, H. Teplitz and M. Rafelski (IPAC/Caltech), A. Koekemoer (STScI), R. Windhorst (ASU), Z. Levay (STScI). Hubble eXtreme Deep Field, NASA, ESA, G. Illingworth, D. Magee, P. Oesch (UCSC), R. Bouwens (Leiden) and the HUDF09 team. The Milky Way panorama, ESO / S. Brunier. All CC BY 4.0.
- Earth maps: NASA Blue Marble and Black Marble, public domain.
- Satellite tiles on the descent: their providers are credited on the map.
- Voices: generated with Qwen3-TTS on a local GPU. No real person's voice was used.
- Missile photographs: US Air Force, US Navy and Department of Defense releases, public domain.
- Built with Claude Code over three weeks of evenings, tested on a phone and a tablet before every push.

## Ideas

Open an issue. Group sessions exist now: the people key top right opens a room, the host reads four letters out, everyone else joins, and the host's START flies every phone together (over PeerJS, no location shared). A WebGL Earth (`earthgl.js`, the same globe as a fragment shader) sits behind a setting in THE EARTH box, off until it has been tested on real tablets.
