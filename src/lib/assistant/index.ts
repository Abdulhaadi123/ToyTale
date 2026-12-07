import { demoBrain, type Brain } from "./brain";

/**
 * The brain the assistant panel talks to. This is the one line to change when a real AI is connected:
 * write a `Brain` (see brain.ts for what goes in and what must come back) and export it here.
 */
export const assistantBrain: Brain = demoBrain;
