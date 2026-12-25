# CE-5 Beacon

A contact console for the night sky, in your pocket.

**Live:** https://pizzy00.github.io/ce5-beacon/

Pick an alien star system on a turning sky, press START, and ride Polaris to Sol to Luna to Earth, then descend on real satellite imagery onto the exact spot you are standing. A breath bar keeps the pace. Uncle Fu narrates a 19-step first-night guide in the selected app language. Each system carries a portrait of who you are calling, drawn from witness accounts. The Hubble Ultra Deep Field sits behind the chart. Nearly everything is a setting.

The console installs as a home-screen app. After the first successful cache fill, the chart, sky preview and journal work offline. Weather and map imagery need a connection. The public board is read-only by default.

## First-night guide

Open Settings and select **Show the first-night guide again**, or [jump to the new controls](https://pizzy00.github.io/ce5-beacon/?noopen&guide=10). Use the circular arrow to hear a step again. Steps 17 and 18 preview the controls that appear after landing without starting a trip.

The guide keeps one narrator even when you choose a different portrait voice. Mute and None silence the guide. Eight languages use the original Qwen3-TTS Uncle Fu voice. Hindi and Arabic use Chatterbox Multilingual with the synthetic English Uncle Fu recording as a reference. All ten sets of recordings are included in the offline cache.

## Astral projection

Tap the ringed planet under the eye or [open the visualization](https://pizzy00.github.io/ce5-beacon/?noopen&astral=1). Select a planet, the Moon, a landmark, or a point on Earth. Tap **Listen** for spoken instructions. **Start loop** repeats a 48-second approach and retreat. **Pause** holds the view. **Return** takes you to the picker and the close button returns to the chart.

This is a guided imagination exercise. Earth and Moon use the console's maps. Other planets are illustrations. The point stays in memory and does not change the beacon location. No map service, GPS permission or active session is needed.

## Light lab

Tap the spiral key under the ringed planet. Slow Glow is a screen that breathes six times a minute. Blind Beat hides whether a rhythm is steady. Ghost Flash tests whether two beeps make one dot look like two. Pattern Mirror draws the shapes people report behind closed eyes. Each timed session has a secret length, asks how long it felt, and becomes a star on a private map. Everything stays on the device.

There is no strobe, on purpose: flicker near 10 a second can trigger seizures in people who do not know they are at risk. The limits on brightness and speed are proven for the formulas in `proofs/SafeLight.lean` (Lean 4.37 with Mathlib) and measured on screen by the tests.

## Tonight's sky

Open the weather button and move the time slider or tap the chart. The cyan line marks the preview time. The amber line marks the current time when it falls inside the chart. The sky dome faces up, with north at the top and east on the left. Its numbered dots show up to three of your enabled destinations above the horizon, ranked by altitude. Tap a name to select it for the next session. The preview does not schedule a launch.

The bearings are estimates for your target spot. The upward arrow gives elevation above the horizon. Clouds, daylight and local terrain can obscure a target. Without a forecast the app uses the Sun and Moon alone. Gaps in a partial forecast do not count as clear skies.

Expand **Research stars** for a separate list of 18 objects from the local CE5 research catalog. Pick a star and tap **Highest tonight** to jump to its highest sampled altitude during the displayed night. A downward arrow means the star is below the horizon. The violet track uses five-minute steps. These are research subjects with no confirmed technosignatures.

## Senses in the Light Lab

`sense.js` adds experiments that use the camera, the microphone and the vibration motor. Each opens only from a tap, and pictures and sound are measured on the device and dropped.

- **Heart Sense**: a fingertip on the back camera gives a pulse. Count the beats you feel, compare, then feel your own heartbeat played back.
- **Hum**: your voice shapes slow rings. **Sky Watch**: the camera spots lights that move, keeps the trail and runs the satellite check.
- **Ready, Fire** and **New Sense**: two findings from light-controlled mice (Nature 2026, Nature Neuroscience 2025) turned into safe tests for people.
- `proofs/SafeSense.lean` proves that no sound can make the Hum picture flicker, and that no guessing strategy beats half on average in New Sense.

Not a medical device.

## Public board

With an empty `BOARD_RELAY`, the app reads the existing board, keeps new trips on the device and lets you save an idea draft locally. Previously queued submissions remain in browser storage. On the live site sync is on, with the queue and daily visit counts. Never put a GitHub credential in the page or repository.

A small Cloudflare Worker in `relay/` is the letterbox. The page posts to `/board`, and the Worker checks each post and holds it in a Durable Object. The board repo's Action collects from `/pull` and empties the box through `/ack` once its commit is pushed. It is scheduled four times an hour, but GitHub can run schedules hours late, so the page also reads trips still waiting in the box. No GitHub credential exists in the page or the Worker. The only secret is `PULL_KEY`, a random string set twice: `wrangler secret put PULL_KEY` for the Worker and `gh secret set PULL_KEY` for the board repo. To host your own, choose an unused [rate limit namespace](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), deploy with Wrangler and set `BOARD_RELAY` in the page to your URL ending in `/board`. Keep local secret files outside this public Pages tree.

The relay accepts public input. It restricts the issue format and destination and rate limits requests by IP. Its origin filter is a browser check. It does not authenticate visitors. The box holds 5,000 posts at most. When it is full it refuses new ones, and phones keep theirs until later.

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
- `voice/` holds the guide in ten languages and the two system voices in English, Spanish, Portuguese, French, German, Russian, Chinese and Japanese.
- `sky/` holds the photographs behind the chart. `earth/` holds the day, night and cloud maps. `species/` holds the portraits. `photos/` holds the missile photographs shown after the flash. `lang/` holds the interface translations.

## Credits

- Sky photographs: Hubble Ultra Deep Field 2014, NASA, ESA, H. Teplitz and M. Rafelski (IPAC/Caltech), A. Koekemoer (STScI), R. Windhorst (ASU), Z. Levay (STScI). Hubble eXtreme Deep Field, NASA, ESA, G. Illingworth, D. Magee, P. Oesch (UCSC), R. Bouwens (Leiden) and the HUDF09 team. The Milky Way panorama, ESO / S. Brunier. All CC BY 4.0.
- Earth maps: NASA Blue Marble and Black Marble, public domain.
- Satellite tiles on the descent: their providers are credited on the map.
- Voices: generated with Qwen3-TTS and Chatterbox Multilingual on a local GPU. No real person's voice was used.
- Missile photographs: US Air Force, US Navy and Department of Defense releases, public domain.
- Built with Claude Code over three weeks of evenings, tested on a phone and a tablet before every push.

## Ideas

Open an issue. Group sessions exist now: the people key top right opens a room, the host reads four letters out, everyone else joins, and the host's START flies every phone together (over PeerJS, no location shared). A WebGL Earth (`earthgl.js`, the same globe as a fragment shader) sits behind a setting in THE EARTH box, off until it has been tested on real tablets.
