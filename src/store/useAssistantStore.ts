"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_SESSION, type BrainReply, type BrainSession } from "@/lib/assistant/brain";

/** One line of the conversation with Tally. */
export interface AssistantMessage {
  id: string;
  role: "you" | "tally";
  text: string;
  /** how the shopper said it */
  via?: "voice" | "text";
  /** Tally's answers: the toys shown under the message, best first */
  productIds?: string[];
  /** the toy Tally recommends most (one of productIds) */
  pickId?: string;
  /** what Tally understood, as small labels */
  understood?: string[];
  suggestions?: string[];
  hasMore?: boolean;
  mood?: BrainReply["mood"];
}

interface AssistantState {
  open: boolean;
  messages: AssistantMessage[];
  /** what the brain needs to remember between messages ("show more", "cheaper") */
  session: BrainSession;
  /** Tally does not read her answers aloud */
  muted: boolean;
  /** Tally's messages whose words have already appeared on screen, so they are not typed out twice */
  typed: Record<string, true>;
  setOpen: (open: boolean) => void;
  addMessage: (message: Omit<AssistantMessage, "id">) => string;
  setSession: (session: BrainSession) => void;
  markTyped: (id: string) => void;
  setMuted: (muted: boolean) => void;
  clear: () => void;
}

let sequence = 0;

/**
 * The conversation lives here, not in the panel, so it survives closing the panel and moving between pages.
 * Only the voice preference is saved in the browser; the conversation itself is gone when the tab closes.
 */
export const useAssistantStore = create<AssistantState>()(
  persist(
    (set) => ({
      open: false,
      messages: [],
      session: EMPTY_SESSION,
      muted: false,
      typed: {},
      setOpen: (open) =>
        set((s) =>
          open
            ? { open }
            : {
                open,
                // whatever was still being typed out is shown in full next time
                typed: Object.fromEntries(s.messages.filter((m) => m.role === "tally").map((m) => [m.id, true as const])),
              }
        ),
      addMessage: (message) => {
        const id = `m${++sequence}`;
        set((s) => ({ messages: [...s.messages.slice(-39), { ...message, id }] }));
        return id;
      },
      setSession: (session) => set({ session }),
      markTyped: (id) => set((s) => (s.typed[id] ? s : { typed: { ...s.typed, [id]: true } })),
      setMuted: (muted) => set({ muted }),
      clear: () => set({ messages: [], session: EMPTY_SESSION, typed: {} }),
    }),
    {
      name: "toytale-assistant-v1",
      version: 1,
      partialize: (s) => ({ muted: s.muted }),
    }
  )
);
