"use client";

import { useState } from "react";
import { DatabaseZap } from "lucide-react";
import { adminApi, type ImportResult } from "@/lib/admin/liveApi";
import { CheckField, Notice, SelectField } from "@/components/ui/Form";
import { Card, Dialog, SmallButton } from "../ui";

/**
 * One-time import of the starter shop into Firestore: the toys, the live coupons and the store settings. Safe to repeat,
 * because anything already there is kept unless the owner explicitly asks to start over.
 */
export function ImportCard({ imported, onDone }: { imported: boolean; onDone: (result: ImportResult) => void }) {
  const [samples, setSamples] = useState(true);
  const [toys, setToys] = useState<"all" | "story">("all");
  const cleanStart = toys === "story";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const run = async (overwrite: boolean) => {
    setBusy(true);
    setError("");
    const res = await adminApi.importStarter({ samples: cleanStart ? false : samples, overwrite, toys });
    setBusy(false);
    setConfirmReset(false);
    if (!res.ok) return setError(res.error);
    onDone(res.data.result);
  };

  return (
    <Card title={imported ? "Starter toys" : "Import the starter toys"}>
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mustard/35"><DatabaseZap className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          {imported ? (
            <p className="text-[0.95rem] leading-relaxed text-ink-soft">
              The starter toys are in your database. Running the import again only adds toys that are missing; it never undoes your edits.
            </p>
          ) : (
            <p className="text-[0.95rem] leading-relaxed text-ink-soft">
              Right now the shop shows the 97 starter toys that come with the site, and they can&rsquo;t be edited. Import them into your database to
              manage them here: change prices and stock, add pictures, hide or delete them, and add your own toys. Your four live coupons and the store settings come across too.
            </p>
          )}
          <SelectField
            className="mt-5"
            label="Which toys?"
            value={toys}
            onChange={(e) => setToys(e.target.value === "story" ? "story" : "all")}
            options={[
              { value: "all", label: "All 97 starter toys" },
              { value: "story", label: "A clean start: only the 6 story toys" },
            ]}
            hint={
              cleanStart
                ? "The six toys the site's story pages are built around (they have to exist). The other 91 starter toys and the sample coupons are not added; you add your own toys here."
                : "Good for trying the shop out with a full set of toys."
            }
          />
          <CheckField
            className="mt-5"
            checked={cleanStart ? false : samples}
            disabled={cleanStart}
            onChange={(e) => setSamples(e.target.checked)}
            label="Keep the sample star ratings"
            hint="The starter toys carry made-up ratings (clearly sample content). Untick to start every toy with no ratings."
          />
          {error && <Notice tone="error" className="mt-4">{error}</Notice>}
          <div className="mt-5 flex flex-wrap gap-3">
            <SmallButton tone="dark" onClick={() => run(false)} disabled={busy} className="!h-11 !px-6">
              {busy ? "Importing…" : imported ? "Add any missing toys" : "Import the starter toys"}
            </SmallButton>
            {imported && (
              <SmallButton tone="danger" onClick={() => setConfirmReset(true)} disabled={busy} className="!h-11 !px-6">
                Reset the starter toys…
              </SmallButton>
            )}
          </div>
        </div>
      </div>
      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset the starter toys?">
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">
          This puts {cleanStart ? "the 6 story toys" : "all 97 starter toys"} back to how they came with the site. Every change you made to them (prices, stock, pictures, descriptions) is lost. Toys you added yourself are not touched.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SmallButton tone="danger" onClick={() => run(true)} disabled={busy}>{busy ? "Resetting…" : "Yes, reset them"}</SmallButton>
          <SmallButton onClick={() => setConfirmReset(false)}>Keep my changes</SmallButton>
        </div>
      </Dialog>
    </Card>
  );
}
