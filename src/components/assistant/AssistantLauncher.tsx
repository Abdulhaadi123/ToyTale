"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useAssistantStore } from "@/store/useAssistantStore";
import { useUIStore } from "@/store/useUIStore";
import { MicIcon } from "./MicIcon";
import { TallyAvatar } from "./TallyAvatar";

/* The panel (the brain, the voice code, the product cards) is its own chunk: it is fetched when someone points at the
   button or opens it, not with every page. */
const AssistantPanel = dynamic(() => import("./AssistantPanel").then((m) => m.AssistantPanel), { ssr: false });

/** Pages where the button would get in the way of paying. */
const HIDE_ON = ["/admin", "/checkout", "/order-confirmation"];

/**
 * Tally's button: her face in a round badge above the cart chest, with a small microphone on it so it is clear she
 * listens. It says hello once per visit (mouse and pen only), and opening it brings up the panel.
 */
export function AssistantLauncher() {
  const pathname = usePathname();
  const open = useAssistantStore((s) => s.open);
  const setOpen = useAssistantStore((s) => s.setOpen);
  const introDone = useUIStore((s) => s.introDone);
  const dockHidden = useUIStore((s) => s.dockHidden);
  const fine = useFinePointer();
  const [warm, setWarm] = useState(false);
  const [teaser, setTeaser] = useState(false);

  const hidden = HIDE_ON.some((p) => pathname.startsWith(p));
  // the cart chest hides on the cart page; the button drops into its corner then
  const lowered = dockHidden || pathname.startsWith("/cart");
  const visible = introDone && !hidden && !open;

  // say hello once per visit, a few seconds after the page settles
  useEffect(() => {
    if (!introDone || !fine || hidden) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("tt-tally-hint") === "1";
      sessionStorage.setItem("tt-tally-hint", "1");
    } catch {}
    if (seen) return;
    const on = window.setTimeout(() => {
      setWarm(true);
      setTeaser(true);
    }, 5500);
    const off = window.setTimeout(() => setTeaser(false), 12500);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, [introDone, fine, hidden]);

  useEffect(() => {
    if (open) setTeaser(false);
  }, [open]);

  return (
    <>
      {(warm || open) && !hidden && <AssistantPanel />}
      <div
        className={cn(
          "pointer-events-none fixed right-4 z-[54] transition-[transform,opacity,bottom] duration-500 ease-out-expo sm:right-6",
          lowered ? "bottom-4 sm:bottom-6" : "bottom-[5.9rem] sm:bottom-[6.6rem]",
          !visible && "translate-y-5 scale-90 opacity-0"
        )}
        aria-hidden={!visible || undefined}
      >
        {teaser && visible && (
          <p className="tally-teaser pointer-events-none absolute bottom-full right-0 mb-3.5 w-max max-w-[15rem] rounded-[1.2rem] rounded-br-md bg-ink px-4 py-2.5 font-display text-sm font-bold leading-snug text-bone shadow-lift">
            Looking for a toy? Just ask me.
          </p>
        )}
        <button
          id="tally-launcher"
          type="button"
          inert={!visible}
          onClick={() => {
            setTeaser(false);
            setOpen(true);
          }}
          onPointerEnter={() => setWarm(true)}
          onFocus={() => setWarm(true)}
          onTouchStart={() => setWarm(true)}
          aria-label="Talk to Tally, the toy guide"
          aria-haspopup="dialog"
          aria-expanded={open}
          data-cursor="Ask"
          className="group pointer-events-auto relative grid h-[4.75rem] w-[4.75rem] place-items-center rounded-full transition-transform duration-300 ease-spring hover:scale-105 active:scale-95"
        >
          <span className="tally-launch-ring" aria-hidden="true" />
          <span className="relative block h-full w-full overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_28%,#ffffff,#a8d0ea)] shadow-lift ring-[3px] ring-white">
            <span className="absolute inset-x-[7%] top-[4%] block">
              <TallyAvatar crop="head" state="idle" mood="happy" />
            </span>
          </span>
          <span className="absolute -bottom-0.5 -left-1 grid h-7 w-7 place-items-center rounded-full bg-clay text-bone shadow-paper ring-2 ring-white">
            <MicIcon className="h-3.5 w-3.5" />
          </span>
          <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3.5 py-2 font-display text-sm font-bold text-bone opacity-0 shadow-lift transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            Ask Tally
          </span>
        </button>
      </div>
    </>
  );
}
