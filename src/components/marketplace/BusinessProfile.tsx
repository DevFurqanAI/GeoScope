"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";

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
  const router = useRouter();
  const [payload, setPayload] = useState<{
    business: Record<string, string | boolean | number | string[]>;
    reviews: Review[];
    mine: Review | null;
  } | null>(null);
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

  const load = useCallback(async () => {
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
  }, [params.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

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
      router.push(`/login?next=/marketplace/${params.id}`);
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

  if (error) return <main className="page"><p className="status error">{error}</p></main>;
  if (!payload) return <main className="page"><p className="text-[#6B5344]">Loading business profile…</p></main>;
  const business = payload.business;

  return (
    <main className="mx-auto max-w-[960px] px-4 sm:px-6 py-10 space-y-8">
      <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C4A28] hover:underline">
        <ArrowLeft size={15} /> Back to marketplace
      </Link>

      <article className="rounded-2xl border border-[#D2C2AD] bg-[#FFFFFF] p-6 sm:p-8 space-y-4 shadow-[0_2px_10px_rgba(43,28,18,0.04)]">
        <p className="text-xs font-semibold text-[#7C4A28]">
          {business.verified ? "Verified business" : "Registered GeoScope business"} · {String(business.category)}
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#2B1C12]">{String(business.name)}</h1>
        {business.address ? <p className="text-sm text-[#6B5344]">{String(business.address)}</p> : null}
        {business.description ? <p className="text-base text-[#2B1C12] leading-relaxed">{String(business.description)}</p> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E7DCCB] text-sm">
          {business.hours ? (
            <div>
              <span className="text-xs text-[#6B5344] block">Opening hours</span>
              <strong className="text-[#2B1C12]">{String(business.hours)}</strong>
            </div>
          ) : null}
          {business.phone ? (
            <div>
              <span className="text-xs text-[#6B5344] block">Phone</span>
              <strong className="text-[#2B1C12] tabular-nums">{String(business.phone)}</strong>
            </div>
          ) : null}
          {business.public_email ? (
            <div>
              <span className="text-xs text-[#6B5344] block">Email</span>
              <strong className="text-[#2B1C12]">{String(business.public_email)}</strong>
            </div>
          ) : null}
          <div>
            <span className="text-xs text-[#6B5344] block">Coordinates</span>
            <strong className="font-mono text-xs text-[#2B1C12] tabular-nums">
              {business.latitude}, {business.longitude}
            </strong>
          </div>
        </div>
        {business.offerings ? (
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E7DCCB] p-4 text-sm text-[#2B1C12]">
            <span className="text-xs font-semibold text-[#7C4A28] block mb-1">Products &amp; services</span>
            {String(business.offerings)}
          </div>
        ) : null}
      </article>

      {business.owned ? <EditListing business={business} onSaved={() => void load()} onNote={setEditNote} /> : null}
      {editNote ? <p className="status" role="status">{editNote}</p> : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#2B1C12]">Community reviews</h2>
          {payload.reviews.length === 0 ? (
            <p className="rounded-xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 text-sm text-[#6B5344]">
              No reviews yet. A rating is not displayed until a visitor submits one.
            </p>
          ) : (
            <ul className="space-y-3">
              {payload.reviews.map((review) => (
                <li key={review.id} className="rounded-xl border border-[#D2C2AD] bg-[#FFFFFF] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sm text-[#2B1C12]">
                      <Star size={14} className="text-[#7C4A28]" /> {review.overall} of 5
                    </span>
                    <button
                      className="text-xs text-[#6B5344] hover:text-[#7C4A28] underline cursor-pointer"
                      type="button"
                      onClick={() => void report(review.id)}
                    >
                      Report
                    </button>
                  </div>
                  {review.body ? <p className="text-sm text-[#2B1C12]">{review.body}</p> : null}
                  {review.missing_items ? (
                    <p className="text-xs text-[#6B5344]">Missing items noted: {review.missing_items}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          className="lg:col-span-5 rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-5 space-y-3.5"
          onSubmit={(event) => void saveReview(event)}
        >
          <h2 className="font-display text-xl font-semibold text-[#2B1C12]">
            {payload.mine ? "Edit your review" : "Write a review"}
          </h2>
          <div>
            <label htmlFor="overall" className="block text-xs font-semibold text-[#2B1C12] mb-1">Overall rating</label>
            <select
              id="overall"
              value={overall}
              onChange={(event) => setOverall(event.target.value)}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2B1C12]"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <ScoreField id="pricing" label="Pricing" value={pricing} onChange={setPricing} />
            <ScoreField id="availability" label="Availability" value={availability} onChange={setAvailability} />
            <ScoreField id="service" label="Service" value={serviceQuality} onChange={setServiceQuality} />
            <ScoreField id="access" label="Accessibility" value={accessibility} onChange={setAccessibility} />
          </div>
          <div>
            <label htmlFor="review-body" className="block text-xs font-semibold text-[#2B1C12] mb-1">
              What should a visitor know
            </label>
            <textarea
              id="review-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2B1C12]"
            />
          </div>
          <div>
            <label htmlFor="missing" className="block text-xs font-semibold text-[#2B1C12] mb-1">
              Missing products or services
            </label>
            <input
              id="missing"
              value={missing}
              onChange={(event) => setMissing(event.target.value)}
              className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2B1C12]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn flex-1" type="submit">
              {payload.mine ? "Update review" : "Publish review"}
            </button>
            {payload.mine ? (
              <button className="btn secondary" type="button" onClick={() => void removeReview()}>
                Delete
              </button>
            ) : null}
          </div>
          {note ? <p className="status" role="status">{note}</p> : null}
        </form>
      </div>
    </main>
  );
}

function ScoreField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#2B1C12] mb-1">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#2B1C12]"
      >
        <option value="">Skip</option>
        {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score}</option>)}
      </select>
    </div>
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
    <form className="rounded-2xl border border-[#D2C2AD] bg-[#FAF7F2] p-6 space-y-3" onSubmit={(event) => void save(event)}>
      <h2 className="font-display text-xl font-semibold text-[#2B1C12]">Edit this listing</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="edit-name" className="block text-xs font-semibold text-[#2B1C12] mb-1">Name</label>
          <input id="edit-name" value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="edit-hours" className="block text-xs font-semibold text-[#2B1C12] mb-1">Hours</label>
          <input id="edit-hours" value={hours} onChange={(event) => setHours(event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="edit-phone" className="block text-xs font-semibold text-[#2B1C12] mb-1">Phone</label>
          <input id="edit-phone" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label htmlFor="edit-about" className="block text-xs font-semibold text-[#2B1C12] mb-1">Description</label>
        <textarea id="edit-about" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="edit-offer" className="block text-xs font-semibold text-[#2B1C12] mb-1">Products or services</label>
        <textarea id="edit-offer" value={offerings} onChange={(event) => setOfferings(event.target.value)} rows={2} className="w-full rounded-lg border border-[#D2C2AD] bg-[#FFFFFF] px-3 py-2 text-sm" />
      </div>
      <button className="btn secondary" type="submit">Save listing</button>
    </form>
  );
}
