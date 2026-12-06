"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname === "/explore") return null;

  return (
    <footer className="site-footer">
      <p>GeoScope reads public geographical data and shows how each figure was produced.</p>
      <nav aria-label="Footer">
        <Link href="/methodology">Methodology</Link>
        <Link href="/methodology#attribution">Data attribution</Link>
        <Link href="/methodology#limitations">Limitations</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/compare">Compare</Link>
        <Link href="/explore">Explore</Link>
      </nav>
    </footer>
  );
}
