# Privacy in Mosaic Voice v1

Most people who use Mosaic Voice are children with disabilities. The app is
designed so that, by default, **nothing about them ever leaves the phone**.

## Stored only on the phone

| Data | Where | Leaves the phone? |
|---|---|---|
| Boards, buttons, words | SQLite file inside the app | Never |
| Family photos | App's private folder (resized to 512 px) | Only if AI is on and an adult taps "Suggest words from photo" |
| Messages built in the bar | Memory only, not saved | Only if AI is on and the user taps "Better sentence" |
| Settings, user gender for grammar | SQLite file inside the app | Never |
| PIN | Salted SHA-256 hash, never the PIN itself | Never |

There are no accounts, analytics, ads, crash reporters or trackers. Speech uses
the phone's own voices, so it works offline and sends nothing anywhere.

## AI helpers

- **Off by default.** Only an adult can turn them on, behind the PIN. The
  settings screen explains what is sent, and the time of consent is recorded on
  the phone.
- **Sent only when a person taps an AI button.** The app never calls the AI
  service in the background.
- **What is sent:**
  - Photo suggestion: one 384-pixel copy of the photo.
  - Translation: the typed word and its word type.
  - Better sentence: the message text, its language, and the speaker's and
    listener's gender.
- **No names or IDs** are sent. Requests carry no user or device identifier.
- **The backend stores nothing.** It handles each request in memory, passes it
  to Anthropic's API, and returns the suggestion. Request logging is off.
  Anthropic's API terms apply to the data in transit. Check retention settings
  for the API account before the pilot, and consider zero-data-retention.
- **AI never acts on its own.** It never speaks, never changes a message
  without a tap, and never changes button positions.

## Open items before public release

- Have a lawyer confirm obligations under UAE PDPL, India DPDP Act 2023, GDPR
  and COPPA.
- Write a plain-language privacy notice for families (Arabic, Hindi, English).
- Decide whether to offer an "AI never" build for schools that need it.
