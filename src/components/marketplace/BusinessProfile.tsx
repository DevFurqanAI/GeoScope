"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Review = {
  id: string;
  overall: number;
  pricing?: number | null;
  availability?: number | null;
  service_quality?: number | null;
  accessibility?: number | null;
  body: string;
  missing_items: string;
  created_at?: string;
};

export function BusinessProfile() {
  const params = useParams<{ id: string }>();
  const [payload, setPayload] = useState<{ business: Record<string, string | boolean | number | string[]>; reviews: Review[]; mine: Review | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [overall, setOverall] = useState("5");
  const [pricing, setPricing] = useState("");
  const [availability, setAvailability] = useState("");
  const [serviceQuality, setServiceQuality] = useState("");
  const [accessibility, setAccessibility] = useState("");
  const [body, setBody] = useState("");
  const [missing, setMissing] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [editNote, setEditNote] = useState<string | null>(null);

  async function load() {
    const response = await fetch(`/api/businesses/${params.id}`);
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "That business was not found.");
      return;
    }
    setPayload(data);
    if (data.mine) {
      setOverall(String(data.mine.overall));
      setPricing(data.mine.pricing ? String(data.mine.pricing) : "");
      setAvailability(data.mine.availability ? String(data.mine.availability) : "");
      setServiceQuality(data.mine.service_quality ? String(data.mine.service_quality) : "");
      setAccessibility(data.mine.accessibility ? String(data.mine.accessibility) : "");
      setBody(data.mine.body ?? "");
      setMissing(data.mine.missing_items ?? "");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [params.id]);

  async function saveReview(event: FormEvent) {
    event.preventDefault();
    const review = {
      overall: Number(overall),
      pricing: pricing ? Number(pricing) : null,
      availability: availability ? Number(availability) : null,
      serviceQuality: serviceQuality ? Number(serviceQuality) : null,
      accessibility: accessibility ? Number(accessibility) : null,
      body,
      missingItems: missing,
    };
    const response = await fetch("/api/reviews", {
      method: payload?.mine ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload?.mine ? { ...review, id: payload.mine.id } : { ...review, businessId: params.id }),
    });
    const data = await response.json();
    if (response.status === 401) {
      window.location.href = `/login?next=/marketplace/${params.id}`;
      return;
    }
    setNote(response.ok ? "Your review was saved." : data.error);
    if (response.ok) void load();
  }

  async function removeReview() {
    if (!payload?.mine) return;
    const response = await fetch(`/api/reviews?id=${payload.mine.id}`, { method: "DELETE" });
    setNote(response.ok ? "Your review was removed." : "The review could not be removed.");
    if (response.ok) void load();
  }

  async function report(id: string) {
    const reason = window.prompt("Why should this review be looked at?");
    if (!reason) return;
    const response = await fetch("/api/reviews", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId: id, reason }),
    });
    const data = await response.json();
    setNote(response.ok ? "The report was saved." : data.error);
  }

  if (error) return <main className="page"><p>{error}</p></main>;
  if (!payload) return <main className="page"><p>Loading the business…</p></main>;
  const business = payload.business;
  return (
    <main className="page prose">
      <p className="muted">{business.verified ? "Verified business" : "Registered GeoScope business"}</p>
      <h1>{String(business.name)}</h1>
      <p>{String(business.category)}{business.address ? ` · ${business.address}` : ""}</p>
      {business.description ? <p>{String(business.description)}</p> : null}
      {business.owned ? <EditListing business={business} onSaved={() => void load()} onNote={setEditNote} /> : null}
      {editNote ? <p className="status" role="status">{editNote}</p> : null}
      {business.hours ? <p>Hours {String(business.hours)}</p> : null}
      {business.offerings ? <p>{String(business.offerings)}</p> : null}
      {business.phone ? <p>Phone {String(business.phone)}</p> : null}
      {business.public_email ? <p>Email {String(business.public_email)}</p> : null}
      <p className="muted">{business.latitude}, {business.longitude}</p>
      <h2>Reviews</h2>
      {payload.reviews.length === 0 ? <p>No reviews yet. A rating is not shown until someone submits one.</p> : null}
      <ul className="facility-list">
        {payload.reviews.map((review) => (
          <li key={review.id}>
            <strong>{review.overall} of 5</strong>
            {review.body ? <p>{review.body}</p> : null}
            {review.missing_items ? <p className="muted">Missing: {review.missing_items}</p> : null}
            <button className="btn secondary" type="button" onClick={() => void report(review.id)}>Report</button>
          </li>
        ))}
      </ul>
      <form className="stack" onSubmit={(event) => void saveReview(event)}>
        <h2>{payload.mine ? "Edit your review" : "Write a review"}</h2>
        <label htmlFor="overall">Overall rating</label>
        <select id="overall" value={overall} onChange={(event) => setOverall(event.target.value)}>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <ScoreField id="pricing" label="Pricing" value={pricing} onChange={setPricing} />
        <ScoreField id="availability" label="Availability" value={availability} onChange={setAvailability} />
        <ScoreField id="service" label="Service" value={serviceQuality} onChange={setServiceQuality} />
        <ScoreField id="access" label="Accessibility" value={accessibility} onChange={setAccessibility} />
        <label htmlFor="review-body">What should a visitor know</label>
        <textarea id="review-body" value={body} onChange={(event) => setBody(event.target.value)} rows={4} />
        <label htmlFor="missing">Missing products or services</label>
        <input id="missing" value={missing} onChange={(event) => setMissing(event.target.value)} />
        <button className="btn" type="submit">{payload.mine ? "Update review" : "Publish review"}</button>
        {payload.mine ? <button className="btn secondary" type="button" onClick={() => void removeReview()}>Delete review</button> : null}
        {note ? <p className="status" role="status">{note}</p> : null}
      </form>
      <p><Link href="/marketplace">Back to the marketplace</Link></p>
    </main>
  );
}

function ScoreField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Skip</option>
        {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score}</option>)}
      </select>
    </>
  );
}

function EditListing({
  business,
  onSaved,
  onNote,
}: {
  business: Record<string, string | boolean | number | string[]>;
  onSaved: () => void;
  onNote: (value: string) => void;
}) {
  const [name, setName] = useState(String(business.name ?? ""));
  const [description, setDescription] = useState(String(business.description ?? ""));
  const [hours, setHours] = useState(String(business.hours ?? ""));
  const [offerings, setOfferings] = useState(String(business.offerings ?? ""));
  const [phone, setPhone] = useState(String(business.phone ?? ""));

  async function save(event: FormEvent) {
    event.preventDefault();
    const response = await fetch(`/api/businesses/${business.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category: business.category,
        description,
        latitude: Number(business.latitude),
        longitude: Number(business.longitude),
        address: String(business.address ?? ""),
        phone,
        publicEmail: String(business.public_email ?? ""),
        hours,
        offerings,
        photoUrls: Array.isArray(business.photo_urls) ? business.photo_urls : [],
      }),
    });
    const data = await response.json();
    onNote(response.ok ? "The listing was updated." : data.error || "The listing could not be updated.");
    if (response.ok) onSaved();
  }

  return (
    <form className="stack" onSubmit={(event) => void save(event)}>
      <h2>Edit this listing</h2>
      <label htmlFor="edit-name">Name</label>
      <input id="edit-name" value={name} onChange={(event) => setName(event.target.value)} />
      <label htmlFor="edit-about">Description</label>
      <textarea id="edit-about" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
      <label htmlFor="edit-hours">Hours</label>
      <input id="edit-hours" value={hours} onChange={(event) => setHours(event.target.value)} />
      <label htmlFor="edit-offer">Products or services</label>
      <textarea id="edit-offer" value={offerings} onChange={(event) => setOfferings(event.target.value)} rows={2} />
      <label htmlFor="edit-phone">Phone</label>
      <input id="edit-phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
      <button className="btn secondary" type="submit">Save listing</button>
    </form>
  );
}
