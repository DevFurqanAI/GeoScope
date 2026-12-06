import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>That page is not part of GeoScope</h1>
      <p>Choose a location from Explore, or read how the data is calculated.</p>
      <Link className="btn" href="/explore">Explore a location</Link>
    </main>
  );
}
