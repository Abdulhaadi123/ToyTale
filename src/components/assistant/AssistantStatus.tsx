"use client";

import type { TallyState } from "./TallyAvatar";

function Bars() {
  return (
    <span className="tally-bars shrink-0" aria-hidden="true">
      {[0.5, 0.9, 0.65, 1, 0.55].map((h, i) => (
        <i key={i} style={{ ["--i" as string]: i, ["--h" as string]: `${h * 100}%` }} />
      ))}
    </span>
  );
}

/**
 * The strip between the toys and the microphone. While she talks it says so and lets the shopper stop her; when she
 * is done (or listening again, which she does by herself after talking) it offers the next things to say as buttons
 * ("Show more", "Cheaper"). While she looks it stays empty, so nothing above or below it moves.
 */
export function AssistantStatus({
  state,
  suggestions,
  onSuggest,
  onHush,
}: {
  state: TallyState;
  suggestions: string[];
  onSuggest: (text: string) => void;
  onHush: () => void;
}) {
  return (
    <div className="tally-status" data-state={state}>
      {state === "speaking" ? (
        <div role="status" className="tally-pill">
          <Bars />
          <span className="truncate">Tally is speaking</span>
          <button type="button" onClick={onHush} aria-label="Stop Tally talking" className="tally-pill-stop">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-current" aria-hidden="true" />
            Stop
          </button>
        </div>
      ) : (state === "idle" || state === "listening") && suggestions.length > 0 ? (
        <ul data-lenis-prevent className="tally-chips" aria-label="Things you can say next">
          {suggestions.map((s) => (
            <li key={s} className="shrink-0">
              <button type="button" onClick={() => onSuggest(s)} className="tally-chip">
                {s}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
