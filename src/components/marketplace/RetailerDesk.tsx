"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, PlusCircle, Store } from "lucide-react";

type Row = { id: string; name: string; category: string; address: string };

export function RetailerDesk() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [note, setNote] = useState("Loading your listings…");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/businesses?mine=1").then(async (response) => {
        const payload = await response.json();
        if (response.status === 401) {
          router.push("/login?next=/retailer");
          return;
        }
        setRows(payload.businesses ?? []);
        setNote(response.ok ? "" : payload.error || "Listings could not be loaded.");
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <main className="mx-auto max-w-[960px] px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#2B1C12]">Your businesses</h1>
          <p className="mt-1 text-sm text-[#6B5344]">
            Listings registered under your account. Verification is not granted from this page.
          </p>
        </div>
        <Link className="btn shrink-0" href="/marketplace/register">
          <PlusCircle size={16} /> Register a business
        </Link>
      </div>

      {note ? <p className="status" role="status">{note}</p> : null}

      {rows.length > 0 ? (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_1px_4px_rgba(43,28,18,0.04)]"
            >
              <div>
                <strong className="text-base font-semibold text-[#2B1C12]">{row.name}</strong>
                <p className="text-xs text-[#6B5344] mt-0.5">
                  {row.category}
                  {row.address ? ` · ${row.address}` : ""}
                </p>
              </div>
              <Link
                href={`/marketplace/${row.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D2C2AD] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#7C4A28] hover:border-[#7C4A28] shrink-0"
              >
                Open public profile <ArrowUpRight size={13} />
              </Link>
            </li>
          ))}
        </ul>
      ) : !note ? (
        <div className="rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-8 text-center space-y-3">
          <Store size={26} className="mx-auto text-[#7C4A28]" />
          <p className="text-sm text-[#6B5344]">You have not registered a business yet.</p>
          <Link className="btn" href="/marketplace/register">Register your first business</Link>
        </div>
      ) : null}
    </main>
  );
}
