# Tally, the voice toy guide (frontend only)

Tally is a cartoon guide who lives in a round button above the cart chest (bottom right of every shop page; hidden on `/admin`, `/checkout` and `/order-confirmation`). The shopper talks to her or types. She answers, says it aloud, and walks through the toys she found, taken from the shop's real catalogue.

**Status: the screen is finished, the "brain" is a small stand-in.** There is no server route, no AI model and no database or file storage behind it. A real AI is meant to be plugged in later at one place (below).

## Two ways to talk, one conversation

The panel has two views of the same conversation. The shopper switches between them with one tap and loses nothing.

| | Voice view | Chat view |
| --- | --- | --- |
| How it opens | the panel opens in the view the shopper used last in this tab (chat the first time); the microphone in the chat view goes to voice | "Type instead" in the voice view |
| What it looks like | **On a computer a big stage in the middle of the screen** (the page dimmed behind it): Tally in the middle of a toy room, about half of the stage high, her speech balloon beside her; the toys she found are a row of big 3D cards under her; one big microphone at the bottom. On a phone the same, filling the screen | the old look: a card at the bottom right (the whole screen on a phone), a stage that folds into a slim header, chat bubbles, the toys under each answer, a text box with a small microphone |
| Does she talk? | yes, and she goes through the toys one by one | no, she only writes |
| Typing | one line: the shopper's words are shown under her, "Type instead" switches views | the text box |

Switching to voice with the microphone starts listening at once. Switching to chat stops her talking and marks every answer so far as already read, so the chat shows them as they were and does not type them out again.

## What the shopper sees

- **Launcher.** A round button with Tally's face. Once per visit, after a few seconds, she says hello (computers only). It opens a card at the bottom right on a computer (the chat view) and the whole screen on a phone; the voice view on a computer is the big stage described below.
- **Tally** is an original cartoon character (a toy-pilot kid with a helmet and a headset), drawn in SVG. She is not an animal and not a copy of any existing mascot. She reacts to what is happening (`idle`, `listening`, `thinking`, `speaking`) and to how her last answer went (`happy`, `oops`, `calm`).
- **The balloon** is the one place she talks in the voice view. It types out the line she is saying, shows "Looking for toys" while she thinks, and turns into a dashed "you" balloon with the shopper's live words while they talk. A line that is too long for a small balloon shrinks a little (down to about three quarters of its size) instead of scrolling; `useFit` in `AssistantScene.tsx` does this.
- **The row of toys** (`AssistantDeck.tsx`) is a coverflow carousel: the toy she is talking about is in front, its neighbours peek in from the sides. It follows her. The shopper can take over at any time (drag or swipe, the arrows, the dots, a tap on a neighbour, the Left, Right, Home and End keys), which also stops her talking. The card has Look closer (opens Quick Look) and Add (works as everywhere else).
- **The strip under the toys** (`AssistantStatus.tsx`): "Tally is speaking" with a Stop button while she talks, otherwise the next things to say as buttons ("Show more", "Cheaper", ...).
- **The microphone** (`AssistantDock.tsx`) listens, and the words appear live while the shopper speaks. After Tally has answered aloud, the microphone opens again by itself ("hands-free") until the shopper taps stop, types, closes the panel, moves the carousel by hand, or something goes wrong. Tapping it while she talks interrupts her and listens.
- Before anything has been said the voice view shows a short list of things to try and the privacy line.
- The speaker button mutes her voice (remembered in the browser); the bin starts a new chat; the bag opens the cart.
- A browser without voice still works: the microphone says so and the typed chat is fully usable.

### The voice stage on a computer (640 px and wider)

When the voice view is shown on a screen 640 px wide or more, the panel is not a card in the corner but a **stage in the middle of the screen**: up to 74rem wide and 52rem high (never bigger than the window minus 2rem), with the page behind it dimmed (`.tally-backdrop`, a plain dark gradient on purpose: a `backdrop-filter` blur would be redone on every frame the page moves behind it). The page does not scroll while the stage is open, Tab stays inside it, and Escape or the X closes it. A click on the dim does nothing, so it can never stop her in the middle of an answer. Quick Look and the cart drawer open above the stage (`z-[92]`; the stage is `z-[90]`, its backdrop 89).

* **The room** (`AssistantScene.tsx`, `.tally-scene`) runs edge to edge across the top. Tally is in the middle, her height equal to the room's (about half of the stage while there are no toys, about a third once toys are shown or on their way: `data-compact`), over slowly turning sun rays, hovering a little. With a mouse she turns towards the pointer (the head more than the body), her eyes follow it, and the toys of the room move against it, the near ones more than the far ones (`--px`, `--py` written on the room; `--z` on each toy). Her balloon sits beside her in a grid column: on her right while she talks, on the left (dashed, "you") while the shopper does. Her name and the round buttons sit in the corners. Seven toys float around (five of them on a phone, in the small room along the top).
* **The cards** lie down when the row is wide enough (`@container (min-width: 52rem)` on `.tally-deck`): the picture on the left as big as the row allows, the name, rating, price and Add beside it; the neighbours are turned towards the front card in 3D as before. In a lower row the rating goes, and in a very low one the writing gets smaller (`15.5rem` and `11.5rem` steps).
* **Sizes** all come from the stage (`container: tally-stage / size`, `cqh` and `cqw`), so the room, her, the balloon's writing and the cards follow the window. Short windows have their own steps (700 px, 540 px: the stage fills the window, 440 px: a phone held sideways).
* **A phone (under 640 px)** keeps the old full-screen layout, unchanged.
* The old max-height rules for the small room (`.tally-scene` in `globals.css`, above the stage block) still exist for the phone; the stage block comes last in the file on purpose so it wins on a computer.

### The walk-through

`src/lib/assistant/tour.ts` turns an answer into a list of stops, so the screen and her voice read from the same place. The first stop is her answer, with her pick in front. Every other toy gets a short stop of its own ("Next, the ... at Rs 3,800. For ages 2 to 6 years.", "Then the ...", "And last, the ..."). An answer without a pick (for example "show more") describes its first toy inside the first stop, so every toy is introduced exactly once; an answer without toys is one stop. The balloon shows each stop's line, the carousel moves to its toy, and her voice says the stop's `speech` (prices and ages written the way people say them). Ids that are no longer in the catalogue are skipped. A real AI brain needs nothing from this file: it returns the same `BrainReply` and the stops are built from it.

### Her lips

While she speaks, her mouth takes one of four shapes: closed (a small smile), open ("ah"), wide ("ee") and round ("oo"). A browser voice gives no sound to look at, so `src/lib/assistant/lips.ts` makes the shapes from the words she is saying: each syllable gets the shape of its vowel, m, b and p press the lips together, w rounds them, commas and full stops are short and long rests, and a number is said as words. The result is a timeline (about 5 to 7 shape changes a second) that is played from the moment the sound really starts.

- `voice.ts` is the only caller: it starts the lips on the utterance's `start` event (or on its first word mark, or, for a browser that reports neither, 1.2 s after handing the sentence over), moves them to the right word on every `boundary` event (not every browser sends them, for example Chrome's online voices do not), and closes them on `end`, on an error or when she is stopped. A late "finished" report of a sentence that was replaced never closes the next sentence's lips.
- Without word marks the pace comes from an estimate that corrects itself: after each line that was read to the end, the real time it took is compared with the estimate and the next lines are paced by it. A voice that is slower than the estimate keeps the mouth going through the same shapes.
- `TallyAvatar` listens (`onMouth`) only while she is speaking and writes the shape on the picture as `data-mouth="m|a|e|o"`; the CSS under `.tally-v` in `globals.css` shows the matching shape. Nothing re-renders. Between two lines (the pause between toys) and before the first sound the mouth is closed.
- A still picture and a device that asked for reduced motion get no `data-mouth`: the CSS then keeps one steady open mouth while she speaks, so she never has no mouth. The head nod, the eyebrows and the antenna keep moving for as long as she is in the speaking state.
- To lip-sync from real audio later (a speech service that returns sound), drive `setMouth` in `lips.ts` from the loudness of the sound and leave the rest as it is.

## What the stand-in brain understands

`demoBrain` in `src/lib/assistant/brain.ts` reads plain English:

- **Age:** "4 year old", "my 4-year-old son", "for a six month old", "8+", "3 to 5 years".
- **Budget:** "under 5000", "below Rs 3,000", "between 3k and 6k", "cheaper".
- **Kind of toy:** matched to the shop's categories, purposes, skills and brands ("wooden puzzles" wants toys that are wooden and puzzles).
- **Follow-ups:** "show more", "cheaper", "on sale", "newest" (filler such as "cheaper ones" or "some cheaper things" keeps the earlier topic).
- It is honest about not knowing: words it cannot place get an "oops" answer with suggestions.

It works on the catalogue the shopper really sees (`useLiveCatalog()`: the starter toys plus anything the admin changed in this browser), so prices, names and stock are always the shop's, never invented.

## Plugging in the real AI (one hand-off point)

```text
src/lib/assistant/index.ts   exports `assistantBrain: Brain`. Change this one line.
src/lib/assistant/brain.ts   the types:  type Brain = (input: BrainInput) => BrainReply | Promise<BrainReply>
  BrainInput  { text, session, products (the live catalogue), categories }
  BrainReply  { text, speech, productIds, pickId?, hasMore, understood[], suggestions[], mood, session }
```

The screen needs nothing else: cards, labels, buttons, the walk-through and speech all come from the reply.

- A real brain should call a **server route** (the AI key must live on the server, for example in a Vercel variable that does not start with `NEXT_PUBLIC_`, never in the browser). Add rate limiting, since a public AI route costs money.
- **Filter the ids against the live catalogue** before showing them (never show an id that does not exist). Names, prices and stock always come from the shop, never from the AI's text.
- `speech` is what is read aloud: no symbols, prices written the way people say them (`forSpeech()` in `brain.ts` does this for the stand-in).
- Put the toy she recommends most in `pickId`; it is shown and talked about first. Keep `productIds` to a handful (the stand-in returns at most four): she talks about each one.
- Keep `demoBrain` as the fallback for when the AI call fails or no key is set.
- The brain may be async; a newer question makes an older answer be dropped.
- **Privacy line.** The voice view (`AssistantVoiceView.tsx`) and the chat view's welcome (`AssistantChatView.tsx`) say the voice goes to the browser's own speech service, not to ToyTale, and that the chat is kept in this tab only. As soon as the shopper's words are sent to a server, change both lines and mention it in the privacy policy.

## Voice

Only the browser's own Web Speech API is used (`src/lib/assistant/voice.ts`): `SpeechRecognition` to listen (interim words are shown live) and `speechSynthesis` to speak. In Chrome and Edge the audio goes to the browser vendor's speech service; ToyTale's code only receives text, and nothing is recorded or stored. Browsers without it (for example Firefox and some in-app browsers) get a short note and the typed box keeps working. A refused permission, no speech heard, a network error and "not supported" each have their own message (`NOTICE` in `useAssistantController.ts`). Only the panel uses the microphone: closing it stops listening and talking at once.

The `Permissions-Policy` header in `next.config.ts` must keep `microphone=(self)`. With `microphone=()` Chrome refuses speech recognition on every page of the shop before it asks the shopper, and the panel then says the microphone is blocked even though it is allowed in the address bar. (Camera and location stay denied.) After changing that header, check `document.featurePolicy.allowsFeature("microphone")` is `true` on the deployed page.

## State

`src/store/useAssistantStore.ts` (Zustand): the chat lives in memory (it survives closing the panel and moving between pages, and is gone when the tab is closed or reloaded). Besides the messages it holds which view is open (`mode`) and which answers have already been typed out (`typed`, so an answer is typed out once and shown at once when the panel is opened again or the view is switched). Only the "muted" choice is saved in the browser (`toytale-assistant-v1`).

## Files

| File | Job |
| --- | --- |
| `src/components/assistant/AssistantLauncher.tsx` | the round button, the once-per-visit hello, lazy-loads the panel (its own chunk); mounted in `Shell.tsx` right after `CartDock` |
| `AssistantPanel.tsx` | the card, the full screen or the big voice stage shared by both views: slide in and out, the dimmed backdrop of the stage, focus handling, Escape, scroll lock (phone and stage), and the switch between the views |
| `AssistantVoiceView.tsx` | the voice view: the room, the row of toys, the strip, the dock, the first-time ideas |
| `AssistantChatView.tsx` | the chat view: stage, messages, notice, text box (and the scroll anchoring that keeps the newest answer in view) |
| `useAssistantController.ts` | the conversation logic, one hook for both views: microphone, speech, "thinking", the walk-through, hands-free reopening, errors, stale-answer protection. `useAssistantController(talk)`: `talk` is true in the voice view; in the chat view she stays silent |
| `AssistantScene.tsx`, `AssistantDeck.tsx`, `AssistantStatus.tsx`, `AssistantDock.tsx`, `AssistantTools.tsx` | the parts of the voice view: room with balloon, carousel, "speaking"/chips strip, microphone bar, corner buttons (also used by the chat view) |
| `AssistantStage.tsx` | the chat view's sky-blue stage that folds into a slim header once the chat starts |
| `TallyAvatar.tsx` | the character (SVG, unique ids per instance, eyes follow the pointer, the mouth shape from `lips.ts` while speaking, `crop="head"` for small faces) |
| `AssistantMessages.tsx`, `ProductPickCard.tsx`, `AssistantComposer.tsx`, `MicIcon.tsx` | chat messages and typed-out text, the toy cards of the chat view (they reuse `AddButton`, `PriceBlock`, `RatingStars` and Quick Look), the chat's bottom bar |
| `src/lib/assistant/` | `brain.ts` (the stand-in), `index.ts` (the hand-off point), `voice.ts` (listening and speaking), `tour.ts` (answer to stops), `lips.ts` (the mouth shapes for the words she says) |
| `src/app/globals.css` (search `tally-`) | all the avatar, room, carousel and card styling and animation; the global reduced-motion rule switches the animation off |
| `scripts/assistant/` | unit tests for the brain, the walk-through, the lips and how her voice drives them (a hand-driven speech engine), and the small loader they need |

## Testing

- `npm run test:assistant` runs 49 unit tests against the real starter catalogue: the stand-in brain (age, budget, toy type, "cheaper", "show more", unknown words, spoken prices, the session never changed in place), the walk-through (stops, order, leads, spoken ages, skipped ids) and the lips (shapes for vowels, closed lips for m, b and p, rests, pacing of every line she really says, playing, following word marks, closing when the sound stops, a replaced or cut-off sentence, a browser that reports nothing).
- Both views were looked at in a throwaway browser harness (the real components, the real stylesheet, a **mocked** microphone and voice that starts late, says its words at a pace, reports them or not, and ends like a real one; the mouth was recorded while she talked at 11, 15 and 20 characters a second) on a computer, a short window, phones from 320 px wide and with reduced motion, including the carousel (keys, arrows, dots, tapping a neighbour, dragging), Look closer, Add, Stop, the chips, interrupting by tapping the microphone and switching between the views.
- **Still needs a person:** the real microphone and voice. Try Chrome or Edge on a computer and on an Android phone (microphone allowed, denied, and no speech), Safari on an iPhone, a Bluetooth headset, and a quiet-room conversation of five or six turns.

## Gotchas

- The panel is `z-[90]`, the launcher `z-[54]` (the cart chest is `z-[55]`).
- She only speaks in the voice view (`useAssistantController(talk)`). Answers that arrive after the panel was closed, or while it is in the chat view, are shown but not spoken.
- Hands-free only applies when the microphone started the turn. Typing, the Stop button, moving the carousel by hand or switching to the chat view all end it.
- In the chat view the toys are rendered into the answer at once and only pop in later (the CSS delay `--lead` in `globals.css`), so the panel can measure where to scroll.
- The carousel is positioned by CSS custom properties (`--d` is the toy's distance from the front) and sized by container queries on the height of the row (small windows hide the small print, very short ones lay the card down); change those in `globals.css`, not in the component.
- Tally's face is used in several sizes (launcher, header, message, room), so any change to `TallyAvatar.tsx` must be looked at small (32 px) and large.
- **Animation shorthands need a name.** The production build minifies the stylesheet, and an `animation:` shorthand written without a keyframes name (`animation: 1.15s step-end infinite`, with the name given by a later rule) was turned into `animation: none`, so on the live site the speaking mouth had a duration of 0 and disappeared. A browser harness that does not minify never shows this. Always write the name in the same declaration (`animation: tally-x 1s linear infinite`) or use longhands, and when a Tally animation looks wrong only on the deployed site, read the computed `animation-duration` there. The lips avoid the problem altogether: they are plain opacity rules driven by `data-mouth`.
