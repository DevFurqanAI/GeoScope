"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <h1>This page could not be shown</h1>
      <p>The location you already selected is still available if you return to Explore.</p>
      <button className="btn" type="button" onClick={() => reset()}>Try again</button>
    </main>
  );
}
