"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldAlert } from "lucide-react";
import { useAccount } from "@/lib/account/useAccount";
import { LogoMark } from "@/components/ui/Logo";

/** Shown to someone who is signed in but not allowed into the admin. */
export function AdminNoAccess({ email, verified }: { email: string; verified: boolean }) {
  const { actions } = useAccount();
  const router = useRouter();
  return (
    <div className="grid min-h-screen place-items-center bg-paper px-5 py-16 text-ink">
      <div className="w-full max-w-lg rounded-[2rem] bg-bone p-8 shadow-paper ring-1 ring-ink/5 sm:p-10">
        <LogoMark className="h-10" />
        <h1 className="display-md mt-6 flex items-center gap-3">
          <ShieldAlert className="h-7 w-7 text-clay" /> This area is for the shop team
        </h1>
        <p className="mt-4 text-ink-soft">
          You are signed in as <strong className="text-ink">{email}</strong>, which is not an admin account.
        </p>
        {!verified && (
          <p className="mt-3 text-[0.95rem] text-ink-soft">
            If this is the shop owner&rsquo;s address, open the verification link we emailed when the account was created, then log in again. Admin access needs a verified email.
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-display font-bold text-bone">
            Back to the store
          </Link>
          <button
            type="button"
            onClick={async () => {
              await actions.logout();
              router.push("/login?next=/admin");
            }}
            className="inline-flex h-12 items-center gap-2 rounded-full px-6 font-display font-bold ring-2 ring-ink/20 hover:ring-ink"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </div>
  );
}
