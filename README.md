# Mosaic Voice

A free, non-commercial picture communication (AAC) app for children and adults
who cannot speak, built for families in the UAE. Version 1 speaks **English,
Arabic and Hindi** from **one board**: one tap switches the language, and every
button stays exactly where it was.

## What version 1 does

- **One board, three languages.** Each button is a *concept* (for example
  "want"). English, Arabic and Hindi each supply their own word, grammar and
  voice. Switching language never moves a button, so muscle memory carries over.
- **Message bar.** Tapped words build a sentence; tap the bar to speak it.
  Delete last word, clear all, optional "speak each word as tapped".
- **Grammar per language** (`src/grammar/`), for example:
  - English: *I happy* → "I am happy", *want go park* → "want to go to park"
  - Arabic: speaker/listener gender (أنا سعيدة, أنتِ تريدين), أن and إلى
  - Hindi: verb-last word order and मुझे: *I want water* → "मुझे पानी चाहिए"
- **Code-switching.** Words keep the language they were tapped in, so a family
  can mix ("I want बिरयानी"); each part is spoken by its own voice.
- **Speech offline** with the phone's built-in voices (`expo-speech`).
- **Right-to-left Arabic.** The message bar and text run right-to-left in
  Arabic. Mirroring the *board* is a one-time therapist choice, never automatic.
- **Starter vocabulary**: about 90 concepts. The home board has core words plus
  5 folders (people, food, feelings, places, toys).
- **Family photos** from camera or gallery. They are stored only inside the
  app on the phone.
- **Therapist/parent mode behind a PIN.** Hold the lock for 2 seconds, then
  enter the PIN to add, edit, hide or remove buttons, change the voice speed, set
  the user's gender for grammar, mirror the layout, and switch AI on or off.
  Hidden buttons keep their place, for progressive reveal.
- **AI helpers (optional, off by default):**
  1. Photo → suggested word in all three languages
  2. Type a word in one language → AI fills the other two with grammar forms
  3. "Better sentence" for the message bar, shown as a chip the user must tap
  The rule everywhere is that AI suggests and a person confirms. AI never speaks
  and never changes a message without a tap.

Everything except the AI helpers works fully offline. No child data leaves the
phone unless an adult has switched AI on and someone taps an AI button. See
[docs/PRIVACY.md](docs/PRIVACY.md).

## Screenshots

| English | Same board in Arabic | Hindi grammar |
|---|---|---|
| ![](docs/screenshots/english-places.png) | ![](docs/screenshots/arabic-same-layout.png) | ![](docs/screenshots/hindi-grammar.png) |

Symbols show as emoji until the ARASAAC symbols are fetched (see below).

## Project layout

```
src/app/            screens (expo-router): talk board, PIN lock, settings, button editor
src/components/     board grid, message bar, language switch, symbols
src/grammar/        one grammar module per language + tests
src/data/           starter vocabulary and boards (+ generated symbol map)
src/db/             SQLite schema, migrations and queries (all on-device)
src/speech/         text-to-speech voice selection
src/media/          family photo storage
src/ai/             client for the AI backend
backend/            Cloudflare Worker that holds the AI key and calls Claude
scripts/            ARASAAC symbol downloader
docs/               privacy, vocabulary review, architecture notes
```

## Run it on a phone (development)

Needs Node 22 or newer.

```bash
npm install
npx expo start
```

Scan the QR code with the **Expo Go** app (Android or iPhone). Every native
module Mosaic Voice uses is included in Expo Go.

Checks:

```bash
npx tsc --noEmit      # types
npm test              # grammar + vocabulary tests
```

## Symbols (ARASAAC)

Until symbols are downloaded, buttons show an emoji. To bundle the ARASAAC
pictograms, go to the repo on GitHub and open **Actions → Fetch ARASAAC symbols
→ Run workflow**, or run `npm run symbols` locally. Then have a therapist check
`assets/symbols/manifest.json` and pin better pictogram ids in
`SYMBOL_SEARCH` (`src/data/vocabulary.ts`).

ARASAAC pictograms are by Sergio Palao, from [ARASAAC](https://arasaac.org),
owned by the Government of Aragón, and licensed **CC BY-NC-SA 4.0**. That
licence is why Mosaic Voice must stay free and non-commercial. The app's
settings screen shows the credit.

## AI backend

`backend/` is a small Cloudflare Worker. It holds the Anthropic API key, so the
app never contains one. It uses Claude (`claude-opus-5-5` by default; change
`CLAUDE_MODEL` in `backend/wrangler.jsonc`) at low effort with structured JSON
output. It stores and logs nothing.

```bash
cd backend
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY   # from console.anthropic.com
npx wrangler secret put APP_KEY             # any long random string
npx wrangler deploy                         # prints https://mosaicvoice-ai.<you>.workers.dev
npm test
```

Then set `EXPO_PUBLIC_AI_URL` and `EXPO_PUBLIC_AI_APP_KEY` for the app (see
`.env.example`). Without them the app works normally and the AI switch stays
off.

Before a pilot, add a Cloudflare rate-limiting rule on the worker's route
(for example 30 requests per minute per IP), because the app key alone is not
a real secret.

## Android test build (for the pilot)

Uses Expo's cloud build service (EAS). There's no need to install Android Studio.

```bash
npm install -g eas-cli
eas login                 # free Expo account
eas init                  # links this project to your Expo account (once)
eas env:create --environment preview --name EXPO_PUBLIC_AI_URL --value https://...   # optional
eas env:create --environment preview --name EXPO_PUBLIC_AI_APP_KEY --value ...       # optional
eas build --platform android --profile preview
```

The build gives you a link to an `.apk` file. Open it on an Android phone to
install it. Share the link with pilot families and therapists.

## Before a public release

- Native-speaker therapist review of the Arabic and Hindi vocabulary and
  grammar ([docs/VOCABULARY_REVIEW.md](docs/VOCABULARY_REVIEW.md))
- Real app icon and splash screen (currently Expo defaults)
- Test the Arabic and Hindi voices on 3 common phones
- Legal check of privacy obligations (UAE PDPL, India DPDP, GDPR, COPPA)
- The app id `org.mosaicvoice.app` is permanent once the app is in a store

## Licence

Code: MIT. Symbols: CC BY-NC-SA 4.0 (see above and [LICENSE](LICENSE)).
