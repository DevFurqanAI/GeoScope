"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/layout/Wordmark";

const LINKS = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/explore", label: "Intelligence" },
  { href: "/compare", label: "Compare" },
];

export function SiteHeader() {
  const pathname = usePathname();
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

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <Link href="/" aria-label="GeoScope home" onClick={() => setOpen(false)}><Wordmark /></Link>
      <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen((value) => !value)}>
        {open ? <X size={18} /> : <Menu size={18} />}
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <nav id="primary-nav" className={open ? "nav-links open" : "nav-links"} aria-label="Primary">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>
            {link.label}
          </Link>
        ))}
        {email ? <Link href="/retailer" onClick={() => setOpen(false)}>Your business</Link> : null}
        {email ? (
          <Link href="/workspace" aria-current={pathname === "/workspace" ? "page" : undefined} onClick={() => setOpen(false)}>Workspace</Link>
        ) : (
          <Link href="/login" onClick={() => setOpen(false)}>Sign in</Link>
        )}
        <Link className="btn" href="/explore" onClick={() => setOpen(false)}>Get started</Link>
      </nav>
    </header>
  );
}
