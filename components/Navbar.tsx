"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, SignOutButton, UserButton, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { OrganizationSwitcher } from "./org/OrganizationSwitcher";

const navLinkClass =
  "text-sm text-brown-600 hover:text-brown-900 transition-colors";

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="h-6 w-6 text-brown-800"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      {open ? (
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      ) : (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 6h16M4 12h16M4 18h16"
        />
      )}
    </svg>
  );
}

type NavLinksProps = {
  layout: "row" | "column";
  onNavigate?: () => void;
};

function ProfessionalOrgLink({
  layout,
  onNavigate,
}: {
  layout: "row" | "column";
  onNavigate?: () => void;
}) {
  const { user, isLoaded } = useUser();
  const currentUser = useQuery(api.users.getCurrent, isLoaded && user ? {} : "skip");
  const linkClass =
    layout === "column" ? `${navLinkClass} block py-1` : navLinkClass;

  if (currentUser?.accountType === "personal") {
    return null;
  }

  return (
    <Link href="/org" className={linkClass} onClick={onNavigate}>
      Organization
    </Link>
  );
}

function NavLinks({ layout, onNavigate }: NavLinksProps) {
  const linkClass =
    layout === "column" ? `${navLinkClass} block py-1` : navLinkClass;

  return (
    <>
      <Link href="/dashboard" className={linkClass} onClick={onNavigate}>
        Dashboard
      </Link>
      <SignedOut>
        <Link href="/" className={linkClass} onClick={onNavigate}>
          Home
        </Link>
        <Link href="/#how-it-works" className={linkClass} onClick={onNavigate}>
          How it works
        </Link>
        <Link href="/#features" className={linkClass} onClick={onNavigate}>
          Features
        </Link>
        <Link href="/pricing" className={linkClass} onClick={onNavigate}>
          Pricing
        </Link>
        <Link href="/login" className={linkClass} onClick={onNavigate}>
          Log in
        </Link>
        <Link
          href="/signup"
          className="inline-flex rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 transition-colors"
          onClick={onNavigate}
        >
          Get started
        </Link>
        <div className={layout === "column" ? "flex flex-col gap-2 pt-1" : "hidden"}>
          <Link href="/signup/personal" className={linkClass} onClick={onNavigate}>
            Personal signup
          </Link>
          <Link href="/signup/professional" className={linkClass} onClick={onNavigate}>
            Professional signup
          </Link>
        </div>
      </SignedOut>
      <SignedIn>
        <Link href="/profile" className={linkClass} onClick={onNavigate}>
          Profile
        </Link>
        <Link href="/settings/billing" className={linkClass} onClick={onNavigate}>
          Billing
        </Link>
        <ProfessionalOrgLink layout={layout} onNavigate={onNavigate} />
        <div
          className={
            layout === "column"
              ? "flex flex-col gap-3 border-t border-brown-200 pt-3"
              : "flex items-center gap-2"
          }
        >
          <OrganizationSwitcher />
          <SignOutButton signOutOptions={{ redirectUrl: "/" }}>
            <button
              type="button"
              className={
                layout === "column" ? `${navLinkClass} text-left` : navLinkClass
              }
              onClick={onNavigate}
            >
              Log out
            </button>
          </SignOutButton>
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: "h-9 w-9",
              },
            }}
          />
        </div>
      </SignedIn>
    </>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-brown-200/80 bg-brown-50/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="text-xl font-semibold tracking-tight text-brown-900"
          onClick={closeMobile}
        >
          Ideata
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLinks layout="row" />
        </nav>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 hover:bg-brown-100 md:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t border-brown-200/80 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            <NavLinks layout="column" onNavigate={closeMobile} />
          </div>
        </nav>
      )}
    </header>
  );
}
