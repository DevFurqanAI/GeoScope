"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/layout/Wordmark";

function HeaderNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/session")
      .then((response) => response.json())
      .then((payload: { user?: { email?: string } | null }) => {
        if (!cancelled) setEmail(payload.user?.email ?? null);
      })
      .catch(() => {
        if (!cancelled) setEmail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const isBusiness = pathname === "/explore" && searchParams.get("purpose") === "business";
  const isExplorer = pathname === "/explore" && !isBusiness;

  const linkClass = (active: boolean) =>
    `relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
      active
        ? "text-[#FAF7F2] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:bg-[#E7DCCB] after:rounded-full"
        : "text-[#E7DCCB]/85 hover:text-[#FAF7F2]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#3C2616] text-[#F4EFE6] border-b border-[#2B1C12]/40">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="GeoScope home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#F4EFE6] rounded-md"
          onClick={() => setOpen(false)}
        >
          <Wordmark />
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          <Link href="/explore" className={linkClass(isExplorer)}>
            Area Explorer
          </Link>
          <Link href="/explore?purpose=business" className={linkClass(isBusiness)}>
            Business
          </Link>
          <Link href="/marketplace" className={linkClass(pathname.startsWith("/marketplace"))}>
            Marketplace
          </Link>
          <Link href="/compare" className={linkClass(pathname === "/compare")}>
            Compare
          </Link>
          {email ? (
            <>
              <Link href="/workspace" className={linkClass(pathname === "/workspace")}>
                Workspace
              </Link>
              <Link href="/retailer" className={linkClass(pathname === "/retailer")}>
                Your business
              </Link>
            </>
          ) : (
            <Link href="/login" className={linkClass(pathname === "/login")}>
              Sign in
            </Link>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <Link
            href="/explore"
            className="inline-flex items-center justify-center rounded-lg bg-[#FAF7F2] px-4 py-2 text-sm font-semibold text-[#3C2616] whitespace-nowrap shrink-0 shadow-xs transition-colors duration-150 hover:bg-[#FFFFFF]"
          >
            Explore an area
          </Link>
        </div>

        <button
          className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#F4EFE6]/30 text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
          type="button"
          aria-expanded={open}
          aria-controls="primary-nav-mobile"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      {open ? (
        <nav
          id="primary-nav-mobile"
          className="lg:hidden border-t border-[#F4EFE6]/15 bg-[#3C2616] px-4 py-4 flex flex-col gap-1"
          aria-label="Mobile navigation"
        >
          <Link
            href="/explore"
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
            onClick={() => setOpen(false)}
          >
            Area Explorer
          </Link>
          <Link
            href="/explore?purpose=business"
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
            onClick={() => setOpen(false)}
          >
            Business Intelligence
          </Link>
          <Link
            href="/marketplace"
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
            onClick={() => setOpen(false)}
          >
            Marketplace
          </Link>
          <Link
            href="/compare"
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
            onClick={() => setOpen(false)}
          >
            Compare
          </Link>
          {email ? (
            <>
              <Link
                href="/workspace"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
                onClick={() => setOpen(false)}
              >
                Workspace
              </Link>
              <Link
                href="/retailer"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
                onClick={() => setOpen(false)}
              >
                Your business
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
              onClick={() => setOpen(false)}
            >
              Sign in
            </Link>
          )}
          <div className="pt-2">
            <Link
              href="/explore"
              className="flex w-full items-center justify-center rounded-lg bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#3C2616]"
              onClick={() => setOpen(false)}
            >
              Explore an area
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}

export function SiteHeader() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-16 bg-[#3C2616] text-[#F4EFE6] border-b border-[#2B1C12]/40">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <Wordmark />
          </div>
        </header>
      }
    >
      <HeaderNav />
    </Suspense>
  );
}
