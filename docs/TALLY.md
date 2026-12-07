# Tally, the voice toy guide (frontend only)

Tally is a cartoon guide who lives in a round button above the cart chest (bottom right of every shop page; hidden on `/admin`, `/checkout` and `/order-confirmation`). The shopper taps the microphone (or types), Tally answers in a line of text, says it aloud, and the toys she found appear under the answer one after another, taken from the shop's real catalogue.

**Status: the screen is finished, the "brain" is a small stand-in.** There is no server route, no AI model and no database or file storage behind it. A real AI is meant to be plugged in later at one place (below).

## What the shopper sees

- **Launcher.** A round button with Tally's face. Once per visit, after a few seconds, she says hello (computers only). It opens a card on a computer and the whole screen on a phone.
- **Tally** is an original cartoon character (a toy-pilot kid with a helmet and a headset), drawn in SVG. She is not an animal and not a copy of any existing mascot. She reacts to what is happening (`idle`, `listening`, `thinking`, `speaking`) and to how her last answer went (`happy`, `oops`, `calm`).
- **Talking.** The big microphone listens; the words appear live while the shopper speaks. After Tally has answered aloud, the microphone opens again by itself ("hands-free") until the shopper taps stop, types, closes the panel, or something goes wrong.
- **Typing** always works, so a browser without voice is still fully usable.
- **Toys.** The toy Tally recommends most is a large "Tally's pick" card (Look closer opens Quick Look, Add to cart works as everywhere else). The others are single rows. Chips under the answer ("Show more", "Cheaper", ...) continue the conversation.
- The speaker button mutes her voice (remembered in the browser); the bin starts a new chat.

## What the stand-in brain understands

`demoBrain` in `src/lib/assistant/brain.ts` reads plain English:

- **Age:** "4 year old", "my 4-year-old son", "for a six month old", "8+", "3 to 5 years".
- **Budget:** "under 5000", "below Rs 3,000", "between 3k and 6k", "cheaper".
- **Kind of toy:** matched to the shop's categories, purposes, skills and brands ("wooden puzzles" wants toys that are wooden and puzzles).
- **Follow-ups:** "show more", "cheaper", "on sale", "newest".
- It is honest about not knowing: words it cannot place get an "oops" answer with suggestions.

It works on the catalogue the shopper really sees (`useLiveCatalog()`: the starter toys plus anything the admin changed in this browser), so prices, names and stock are always the shop's, never invented.

## Plugging in the real AI (one hand-off point)

```text
src/lib/assistant/index.ts   exports `assistantBrain: Brain`. Change this one line.
src/lib/assistant/brain.ts   the types:  type Brain = (input: BrainInput) => BrainReply | Promise<BrainReply>
  BrainInput  { text, session, products (the live catalogue), categories }
  BrainReply  { text, speech, productIds, pickId?, hasMore, understood[], suggestions[], mood, session }
```

The screen needs nothing else: cards, labels, buttons and speech all come from the reply.

- A real brain should call a **server route** (the AI key must live on the server, for example in a Vercel variable that does not start with `NEXT_PUBLIC_`, never in the browser). Add rate limiting, since a public AI route costs money.
- **Filter the ids against the live catalogue** before showing them (never show an id that does not exist). Names, prices and stock always come from the shop, never from the AI's text.
- `speech` is what is read aloud: no symbols, prices written the way people say them (`forSpeech()` in `brain.ts` does this for the stand-in).
- Keep `demoBrain` as the fallback for when the AI call fails or no key is set.
- The brain may be async; a newer question makes an older answer be dropped.
- **Privacy line.** The welcome text in `AssistantPanel.tsx` currently says the voice goes to the browser's own speech service, not to ToyTale, and that the chat is kept in this tab only. As soon as the shopper's words are sent to a server, change that line and mention it in the privacy policy.

## Voice

Only the browser's own Web Speech API is used (`src/lib/assistant/voice.ts`): `SpeechRecognition` to listen (interim words are shown live) and `speechSynthesis` to speak. In Chrome and Edge the audio goes to the browser vendor's speech service; ToyTale's code only receives text, and nothing is recorded or stored. Browsers without it (for example Firefox and some in-app browsers) get a short note and the typed box keeps working. A refused permission, no speech heard, a network error and "not supported" each have their own message (`NOTICE` in `useAssistantController.ts`). Only the panel uses the microphone: closing it stops listening and talking at once.

The `Permissions-Policy` header in `next.config.ts` must keep `microphone=(self)`. With `microphone=()` Chrome refuses speech recognition on every page of the shop before it asks the shopper, and the panel then says the microphone is blocked even though it is allowed in the address bar. (Camera and location stay denied.) After changing that header, check `document.featurePolicy.allowsFeature("microphone")` is `true` on the deployed page.

## State

`src/store/useAssistantStore.ts` (Zustand): the chat lives in memory (it survives closing the panel and moving between pages, and is gone when the tab is closed or reloaded). Only the "muted" choice is saved in the browser (`toytale-assistant-v1`).

## Files

| File | Job |
| --- | --- |
| `src/components/assistant/AssistantLauncher.tsx` | the round button, the once-per-visit hello, lazy-loads the panel (its own chunk); mounted in `Shell.tsx` right after `CartDock` |
| `AssistantPanel.tsx` | the card or full screen: welcome, scrolling, focus handling, Escape, phone scroll lock |
| `useAssistantController.ts` | the conversation logic: microphone, speech, "thinking", hands-free reopening, errors, stale-answer protection |
| `AssistantStage.tsx` | the sky-blue stage with floating toys and the avatar; folds into a slim header once the chat starts |
| `TallyAvatar.tsx` | the character (SVG, unique ids per instance, eyes follow the pointer, mouth shapes while speaking, `crop="head"` for small faces) |
| `AssistantMessages.tsx`, `ProductPickCard.tsx`, `AssistantComposer.tsx`, `MicIcon.tsx` | messages and typed-out text, the toy cards (they reuse `AddButton`, `PriceBlock`, `RatingStars` and Quick Look), the bottom bar |
| `src/lib/assistant/` | `brain.ts` (the stand-in), `index.ts` (the hand-off point), `voice.ts` (listening and speaking) |
| `src/app/globals.css` (search `tally-`) | all the avatar, stage and card animation; the global reduced-motion rule switches them off |
| `scripts/assistant/` | unit tests for the brain and the small loader they need |

## Testing

- `npm run test:assistant` runs 17 unit tests on the stand-in brain against the real starter catalogue (age, budget, toy type, "cheaper", "show more", unknown words, and that the session is never changed in place).
- The panel was looked at in a throwaway browser harness (the real components, the real stylesheet, a **mocked** microphone and voice) on a computer, a short window, phones and with reduced motion.
- **Still needs a person:** the real microphone and voice. Try Chrome or Edge on a computer and on an Android phone (microphone allowed, denied, and no speech), Safari on an iPhone, a Bluetooth headset, and a quiet-room conversation of five or six turns.

## Gotchas

- The panel is `z-[90]`, the launcher `z-[54]` (the cart chest is `z-[55]`).
- Toys are rendered into the answer at once and only pop in later (the CSS delay `--lead` in `globals.css`), so the panel can measure where to scroll.
- Answers that arrive after the panel was closed are shown but not spoken.
- Tally's face is used in several sizes (launcher, header, message, stage), so any change to `TallyAvatar.tsx` must be looked at small (32 px) and large.
