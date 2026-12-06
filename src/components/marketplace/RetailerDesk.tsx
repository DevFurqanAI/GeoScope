"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = { id: string; name: string; category: string; address: string };

export function RetailerDesk() {
  const [rows, setRows] = useState<Row[]>([]);
  const [note, setNote] = useState("Loading your listings…");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/businesses?mine=1").then(async (response) => {
        const payload = await response.json();
        if (response.status === 401) {
          window.location.href = "/login?next=/retailer";
          return;
        }
        setRows(payload.businesses ?? []);
        setNote(response.ok ? "" : payload.error || "Listings could not be loaded.");
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="page">
      <h1>Your businesses</h1>
      <p className="lede">Listings you registered with this account. Verification is not granted from this page.</p>
      {note ? <p className="status" role="status">{note}</p> : null}
      <ul className="facility-list">
        {rows.map((row) => (
          <li key={row.id}>
            <strong>{row.name}</strong>
            <div className="muted">{row.category}{row.address ? ` · ${row.address}` : ""}</div>
            <Link href={`/marketplace/${row.id}`}>Open the public profile</Link>
          </li>
        ))}
      </ul>
      {!rows.length && !note ? <p>You have not registered a business yet.</p> : null}
      <p><Link className="btn" href="/marketplace/register">Register a business</Link></p>
    </main>
  );
}
