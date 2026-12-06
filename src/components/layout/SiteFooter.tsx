"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname === "/explore" || pathname === "/marketplace") return null;

  return (
    <footer className="border-t border-[#D2C2AD] bg-[#EBE2D3] text-[#2B1C12]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-md space-y-1.5">
            <span className="font-display text-lg font-semibold tracking-tight text-[#2B1C12]">
              GeoScope
            </span>
            <p className="text-sm text-[#6B5344]">
              GeoScope reads public geographical data and shows how each figure was produced.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-[#2B1C12]" aria-label="Footer">
            <Link href="/explore" className="hover:text-[#7C4A28] transition-colors">Area Explorer</Link>
            <Link href="/explore?purpose=business" className="hover:text-[#7C4A28] transition-colors">Business</Link>
            <Link href="/marketplace" className="hover:text-[#7C4A28] transition-colors">Marketplace</Link>
            <Link href="/compare" className="hover:text-[#7C4A28] transition-colors">Compare</Link>
            <Link href="/methodology" className="hover:text-[#7C4A28] transition-colors">Methodology</Link>
            <Link href="/methodology#attribution" className="hover:text-[#7C4A28] transition-colors">Data attribution</Link>
            <Link href="/methodology#limitations" className="hover:text-[#7C4A28] transition-colors">Limitations</Link>
            <Link href="/privacy" className="hover:text-[#7C4A28] transition-colors">Privacy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
