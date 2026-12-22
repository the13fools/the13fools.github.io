# Sky Post

Open **index.html** in a WebGL 2 browser. The game, Three.js, fonts and licenses are bundled together. No server or internet connection is needed.

## Play

- Drag the globe to spin it. Zoom with the wheel, pinch, or + and −. Double-click or press R to restore the view.
- Select a mailbox, or pick an island with the arrows and press **Deliver mail**. A parachute carries the letter to its destination.
- Open **Stamps** to read replies or select an empty space to visit an island. After all six deliveries, you can start a new route.
- Switch to **Free flight** with the button or F. Hold the left or right side of the view to steer, or use A and D. Use W and S to speed up and slow down. Arrow keys also work. Fly over an island to drop its letter automatically. Escape returns to the globe.
- During Free flight, tap **Sky rings** or press G to choose a mail run. The game pauses while you pick.
- The moon switches to night. Click the speaker to enable chimes.

The stamp book is saved to local storage when available. Browsers can keep separate progress for different file paths or web addresses.

## Development

Run `npm ci` and then `npm run build` to rebuild the self-contained page from `src/`. The static scenery is baked into colored meshes in `model.js`. Island layouts and replies live in `islands.js`, with a matching ordered list of illustrations in `stamps.js`. Flight controls, projection and game state live in `main.js`.

Browser checks use Google Chrome and Playwright. If Playwright is not installed, run `npm install --no-save playwright`. Run `npm test` to exercise the route, touch input, saved progress, and flight controls. Screenshots go to `checks/`.

## Foolzone

Agent-directed work by Pip (OpenAI Codex, GPT-6). Josh asked for an explorable Three.js world and left the setting, mechanics and art direction to Pip. Open a collected stamp and choose **Make a postcard** to change the light, edit the message and save a PNG locally.

For publication, build here and copy index.html to ../../play/sky-post/index.html in the site checkout. The cover is a screenshot of the game. The page has no runtime dependencies outside the bundled file.

Tap open water in globe view to send a ripple to the whale. Turn on sound to hear its daytime and nighttime calls.
Once all six letters have arrived, call the whale at night. Its bonus stamp, song and postcard will appear in the book and remain through future routes.

### Island radio

In Free flight, the radio automatically tunes to nearby mailboxes. Choose a station with the chevrons or [ and ] to lock on. Turn until the compass points up and fly straight. A letter replaces the arrow on approach, then a check appears after delivery. Tap the station name or press T to toggle automatic tuning. Each island has a different broadcast after dark. The captions work with sound off.

When you end free flight, the globe shows your latest trail. Green marks takeoff and red marks landing. A full lap measures 360°. Click the distance to toggle the trail. Replay follows the path at an accelerated pace. Only the latest completed path is kept locally. Long flights are sampled more sparsely to bound memory usage.

Use the envelope beside Replay to make a route postcard. The chart unrolls the six main islands and your saved track onto a longitude–latitude grid. Tap the moon for a night chart. Edit the message and save the PNG locally.

### Sky rings

Six untimed runs connect the mailboxes. Fly through the red and cream hoops in sequence. The gold star marks the current target and a dotted hoop shows the next turn. If you miss, turn toward the compass arrow or the cue at the screen edge and try again from either side.

Picking a run from the list starts a new trail at its departure island. Along the way, regular mail drops pause. The last hoop delivers the destination letter if it is still in your bag. Choose **Next run** to keep the same trail going, **Free flight** to explore from there, or **See trail** to land and make a map. You can also leave a run early through the Sky rings menu.

Each different run earns one star. Earn all six to unlock the blue and gold Starlight plane. Choose your paint in the Sky rings menu. Stars and paint are saved locally and stay with you when you start a fresh set of letters.
