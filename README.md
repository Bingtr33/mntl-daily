# MNTL. Daily

A daily journal with a creature that grows as you do, and gets you moving before the overthinking kicks in.

- Everything a person writes stays on their own device.
- Works offline and installs to a phone's home screen.
- Plain HTML, CSS and JavaScript. No build step.

## Changing the words

Open `content.js`. Every prompt, move, stretch, line, milestone and help line is there, one per line.
After any change, open `sw.js` and bump the number in `V` (for example `mntl-daily-2`) so phones pick up the new version.

## AI replies

Off on the public site until MNTL. sets up its own server. `ai-server.js` has the steps at the top. When it's running, put its address in `AI_URL` at the top of `ai.js`.

- The rules the AI writes under are `RULES` in `ai.js`. `ai-server.js` holds its own copy: change both.
- Anything that sounds unsafe is stopped on the person's device and never sent. Answers that break a rule are thrown away and a line MNTL. wrote is used instead.
- Never put an API key in any file here. This repository is public.

## Before sharing it widely

- `index.html` has a `noindex` tag so search engines skip it. Delete that line when you're ready to be found.
- Check the help lines in `content.js` are still right for each country.

Anton and Inter are used under the SIL Open Font License.

## The creature
`pet.js` holds how it grows, fades and dresses. `dot.js` is its body, `dot3d.js` draws it. Clothes are `fit-*.webp`, thirteen angles each, turned smoothly in between using `fit-edges.bin`.

## Places and postcards
`world.js` draws the twelve places, runs the daily walk, and holds the postcard stories (`CARDS`, three per place: the story, then the question). It also has the one-tap mood check, "What lifts you", the widget pictures and automatic backups.

## Android app
The `android` folder turns this into an installable app. GitHub builds and tries it on an emulator whenever that folder changes, and leaves an unsigned APK on the `apk-build-b` branch. It shows the live app, so changes here reach phones without a new APK. The signing key is private: never put it in this repo.
