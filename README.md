# DriveCrew 🚗

A live app for driving groups. Create a drive, share the code, and everyone sees each other on a map in real time, with names under their dots.

**Features**
- **Live location** of every driver, with the name shown below the marker, on a map that goes dark at night
- **Destination** search (or pick on the map); each driver sees their straight-line distance to go
- **Route and navigation by car**: a route line with time and distance, then **Start** for follow mode with next-turn banner, off-route re-routing and optional voice directions. Everyone's live position stays on the map; tap ⤢ to zoom out to the whole group, ◎ to snap back to you
- **Trip info**: arrival time, distance and time left. Optionally enter your car's mileage (km per litre) in the destination box and the trip bar adds a **rough fuel estimate** (distance divided by your number, nothing more) and a ☕ reminder to plan a break when more than 2 hours are left
- **Speed camera alerts** (on by default, switch in the drive screen): warns "Speed camera ahead · 300 m" (with the mapped limit when the map has one) when a camera is within 500 m in your direction of travel, and speaks it if voice directions are on. It is a prompt to check your speed, not a way to dodge enforcement.
- **Now playing**: drivers post what they are listening to (typed by hand, or Spotify if `SPOTIFY_CLIENT_ID` is set)
- **Photos and videos** shared into the drive's gallery, deleted automatically 24 hours later
- **Group voice call** (WebRTC): everyone in the call hears each other
- **Drive cards**: tap 🏁 to finish and every driver gets a shareable 1080x1920 image of their own drive (route, distance, time, top and average speed), plus one for the whole group with a leaderboard
- **Drive history**, friends and invites, **profile pages**, all from the same code as RideCrew (riding) and TrailCrew (hiking)
- **Driver profile and car**: pick your **car**, **paint**, **wheels**, **hat** and **number plate** (with your own plate text). Each slot starts with 5 free items and every qualifying drive unlocks one more (141 to earn). There are 94 cars from 28 makers (Maruti Suzuki, Hyundai, Tata, Mahindra, Toyota, Honda, Kia, MG, Skoda, Volkswagen, Renault, Jeep, BMW, Mercedes-Benz, Audi, Porsche, Tesla, Lamborghini and more) plus 10 generic body styles, 24 paints, 16 wheel sets and 18 hats and glasses. The brand and model names are **labels only**: every car is drawn from one of 12 generic body styles (hatchback, sedan, compact SUV, SUV, people mover, coupe, sports car, supercar, convertible, pickup, van, jeep) and is not a replica of the real model. The driver sits in the front seat in the side window. You also get a **profile picture** (cap, sunglasses or beanie, shirt colour, skin tone, background and a badge)
- **Accounts and friends** (optional): sign up with a username, add friends, and invite them to a drive with one tap
- Installable on a phone home screen (PWA); no app store needed

## What counts as a drive
A drive counts (history, unlocks, profile) when you finish it with 🏁 while logged in **and drove at least 15 km** (change it with `MIN_RIDE_KM`). For the top speed, readings under 9 km/h count as standing still, and any jump faster than 70 m/s (about 250 km/h) is treated as a GPS glitch and ignored.

## How it works

A zero-dependency Node.js server (`server.js`) holds drives in memory and talks to the browsers over a hand-written WebSocket (RFC 6455) implementation. The front end (`public/`) is plain JavaScript with [Leaflet](https://leafletjs.com) and OpenStreetMap tiles. Voice is a peer-to-peer audio mesh; the WebSocket only relays the signalling.

- Drives are a 6-character code; anyone with the code can join (max 12 drivers)
- Position is shared only while "Share my live location" is on and you are in the drive; leaving stops it
- Drives idle for 12 hours are deleted along with their uploads

## Accounts, friends and cloud photos (Supabase, free)

Without setup, accounts and uploads are kept on the server's own disk. A free Render service erases its disk on every restart or redeploy, so accounts, friends and photos would vanish. To keep them, connect a free [Supabase](https://supabase.com) project:

1. Create a Supabase project. In **SQL Editor**, paste and run `supabase/schema.sql` (creates the tables, including drive history, and a private `ride-media` bucket; safe to run again when you update the app).
2. In **Project Settings → API**, copy the **Project URL** and the **service_role** (or secret) key. This key is a server-side secret: never put it in the app code or share it.
3. In Render → your service → **Environment**, add `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`. `SESSION_SECRET` is generated for you by `render.yaml`.
4. Redeploy. `GET /health` now reports `"storage": "supabase"`.

Shared photos and videos are removed 24 hours after upload (a sweep runs every 10 minutes and expired files are no longer served).

## Run locally

```bash
node server.js          # needs Node 20+, nothing to install
# open http://localhost:3000
npm test                # server and storage tests
```

On a phone, GPS and the microphone only work over **HTTPS** (or localhost), so for real use deploy it.

## Deploy (free option: Render)

1. Push this repo to your GitHub (already done if you are reading this there).
2. On [render.com](https://render.com): New → Web Service → connect the repo. It picks up `render.yaml` (start command `node server.js`).
3. Open the `https://….onrender.com` URL on your phone, create a drive, send the link to friends.

A Dockerfile is included for other hosts. It has not been built or run by the author.

## Honest limitations

- Drive cards draw your recorded GPS track on a plain grid, not on real map tiles. Distance and speeds come from phone GPS fixes (poor-accuracy points and impossible jumps are ignored), so they are estimates. Positions are only recorded while the app is open in the foreground.

- **The Supabase connection was tested only against a stand-in fake of its API**, not the real service, so expect to fix small things on first use.
- Accounts are username and password only (no email), so a forgotten password cannot be recovered. Passwords are hashed with scrypt; sessions last 30 days and renew every time you open the app, and a slow or sleeping server does not log you out. This is a small hobby-grade login, not a hardened identity system.
- Anyone with a photo's link can open it until it expires; links are long random strings and are only shown inside the drive.

- **Not tested on real phones yet.** Server logic is covered by automated tests, and a two-browser end-to-end test (with a stand-in map library) checks drivers, destination, song, photo upload and the voice connection. Real GPS, map tiles and microphones were not exercised.
- Group voice uses Google's STUN server and **no TURN relay**, so on some mobile networks or firewalls the call may fail to connect. Mesh calls also get heavy beyond ~6 drivers.
- "Now playing" is typed manually. Reading Spotify automatically needs OAuth with Spotify's API and is not built.
- Routes come from the free public OSRM demo server (car roads, no live traffic, car roads only, no truck or toll rules). It is not meant for heavy use and may be slow or unavailable; the app falls back to straight-line distance. Each driver's route starts from their own position. The map stays north-up (it does not rotate like Google Maps).
- The driver list distance is a straight line, while the route bar shows road distance for you.
- Everything is in memory: a server restart ends all drives. Free hosts also wipe uploaded files on restart and may sleep when idle.
- Anyone with a drive code can see locations in that drive. Share codes only with your group.

## Speed camera alerts: what they are and are not
- Camera positions come from **OpenStreetMap** (`highway=speed_camera`), fetched from the free Overpass API. It is crowd-sourced: coverage differs a lot by region (patchy in much of India), entries can be old, and **mobile, average-speed and unmarked cameras are usually missing**. No warning does not mean no camera.
- The app does **not** detect cameras with the phone's camera or any sensor. Computer-vision detection of real cameras on the road is not built and would not be reliable.
- Your position, rounded to about 1 km, is sent to Overpass every few kilometres while alerts are on. Turn them off in the drive screen to stop that.
- Some countries restrict or ban apps that warn about speed cameras (for example Germany and France). Check the law where you drive; the alert is yours to switch off.
- Tested only with a stand-in for Overpass and a simulated position, not on a real road.

## Related apps
Same code, different vehicle: RideCrew (motorbikes) and TrailCrew (hiking). **Use a separate Render service and a separate Supabase project for each**, so accounts and data are not shared. Internal names such as `rides` and `rider` in the API and database are unchanged from RideCrew; only the text people see says drive and driver.

## Safety

Never handle your phone while driving. Mount it, use earphones for the call, and let a passenger or a stop handle the controls.

## Tests

`test/server.test.js` and `test/supabase.test.js` (node:test), and `e2e/e2e.py` and `e2e/e2e_accounts.py` (Playwright, Python).

## Settings (environment variables)
| Variable | Default | What it does |
|---|---|---|
| `MAX_UPLOAD_MB` | 150 | Largest single photo or video. Supabase's free plan itself caps a file at 50 MB; raise that in Supabase (Storage settings) or upgrade for bigger files. |
| `MAX_MEDIA_PER_ROOM` | 400 | Files per drive room (all are removed after 24 h). |
| `MIN_RIDE_KM` | 15 | Distance a driver must cover for the drive to count. |
| `SPOTIFY_CLIENT_ID` | none | Turns on **Connect Spotify**: what a driver is playing shows under their name. See below. |
| `SESSION_SECRET` | automatic | Signs logins. If unset it is derived from the Supabase key or stored next to the data, so restarts do not log people out. |

The map is a light map by day and a dark one at night, chosen from the sun's position where you are.

## Spotify "now playing" (optional)
Drivers who connect Spotify have their current track shown under their name for everyone in the drive. It only reads "currently playing"; it never controls playback and the music itself is not shared.
1. At developer.spotify.com/dashboard create an app (needs a Premium account). Add the redirect URI `https://YOUR-APP.onrender.com/` (exactly, with the trailing slash) and tick **Web API**.
2. Under the app's **User Management**, add the name and Spotify email of each friend who will connect. Spotify's Development Mode allows only a handful of users (about five at the time of writing).
3. Set `SPOTIFY_CLIENT_ID` in Render to the app's Client ID (the Client ID is public; there is no secret in this app).
4. Drivers tap **Connect Spotify** in the drive. It updates about every 8 seconds while the app is open on screen; a phone pauses web pages in the background, so it can lag when the screen is off.


## Security, privacy and the Play Store
- **Security and privacy**: see [SECURITY.md](SECURITY.md) (login lockout, rate limits, headers, WebSocket origin check, delete account, download my data). Pages: `/privacy`, `/terms`, `/delete-account`.
- **Google Play**: see [android/PLAY_STORE.md](android/PLAY_STORE.md) for the step by step guide, the Bubblewrap config and the steps (store images still need making). New settings: `CONTACT_EMAIL`, `ANDROID_PACKAGE`, `ANDROID_SHA256`.
