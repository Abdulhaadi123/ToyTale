import React from "react";

export function PlayroomFooter() {
  return (
    <footer className="border-t-2 border-[#141923] bg-[#FFB800] pb-28 pt-14 text-[#141923]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 border-b-2 border-[#141923]/20 pb-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <span className="inline-block rounded-full border-2 border-[#141923] bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider">
              ToyTale Playroom
            </span>
            <h2 className="font-display mt-3 text-3xl font-bold leading-snug sm:text-4xl">
              Built for hands-on curiosity at every age.
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 md:col-span-6">
            <div className="rounded-2xl border-2 border-[#141923] bg-white p-4 shadow-[3px_3px_0px_#141923]">
              <p className="font-mono text-[11px] font-bold text-[#3D9970]">
                SAFE WOOD
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#2C374B]">
                FSC beechwood &amp; water-based non-toxic finishes.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#141923] bg-white p-4 shadow-[3px_3px_0px_#141923]">
              <p className="font-mono text-[11px] font-bold text-[#FF5A36]">
                AGES 0–14
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#2C374B]">
                Sensory, wooden STEM, and screen-free robotics.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#141923] bg-white p-4 shadow-[3px_3px_0px_#141923]">
              <p className="font-mono text-[11px] font-bold text-[#2563EB]">
                10% BUNDLE
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#2C374B]">
                Pack any 3 toys into your Crate for instant bundle savings.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 font-mono text-xs font-bold">
          <span>© {new Date().getFullYear()} ToyTale Discovery Playroom</span>
          <span>PKR / USD · Interactive Storybook Store</span>
        </div>
      </div>
    </footer>
  );
}
