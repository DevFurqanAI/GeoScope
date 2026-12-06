"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AnalysisResult } from "@/types/analysis";

type AssessmentRow = {
  id: string;
  location_name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  purpose: string;
  business_category: string | null;
  created_at: string;
};

type ComparisonRow = {
  id: string;
  name: string;
  created_at: string;
};

export function WorkspaceList() {
  const [assessments, setAssessments] = useState<AssessmentRow[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonRow[]>([]);
  const [message, setMessage] = useState("Loading your saved work…");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const router = useRouter();

  async function load() {
    const [assessmentResponse, comparisonResponse] = await Promise.all([
      fetch("/api/assessments"),
      fetch("/api/comparisons"),
    ]);
    if (assessmentResponse.status === 503) {
      setMessage("Saved work needs Supabase to be configured. Analysis itself still works without an account.");
      return;
    }
    if (assessmentResponse.status === 401) {
      setMessage("Sign in to view your workspace.");
      return;
    }
    const assessmentPayload = await assessmentResponse.json();
    const comparisonPayload = comparisonResponse.ok ? await comparisonResponse.json() : { comparisons: [] };
    setAssessments(assessmentPayload.assessments ?? []);
    setComparisons(comparisonPayload.comparisons ?? []);
    setMessage(assessmentPayload.assessments?.length ? "" : "You have no saved assessments yet.");
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function reopen(id: string) {
    const response = await fetch(`/api/assessments/open?id=${id}`);
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error);
      return;
    }
    sessionStorage.setItem("geoscope.reopen", JSON.stringify(payload.assessment.analysis_result));
    router.push("/explore");
  }

  async function rename(row: AssessmentRow) {
    const name = window.prompt("Name this saved location", row.location_name);
    if (!name) return;
    const response = await fetch("/api/assessments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, name }),
    });
    const payload = await response.json();
    if (!response.ok) setMessage(payload.error);
    else void load();
  }

  async function remove(id: string) {
    await fetch(`/api/assessments?id=${id}`, { method: "DELETE" });
    setPendingDelete(null);
    void load();
  }

  async function signOut() {
    await fetch("/api/session", { method: "POST" });
    router.push("/");
  }

  return (
    <div className="stack">
      <div className="choices">
        <Link className="btn" href="/explore">Run a fresh assessment</Link>
        <button className="btn secondary" type="button" onClick={() => void signOut()}>Sign out</button>
      </div>
      {message ? <p className="status" role="status">{message}</p> : null}
      <h2>Saved assessments</h2>
      <ul className="facility-list">
        {assessments.map((row) => (
          <li key={row.id}>
            <strong>{row.location_name}</strong>
            <div className="muted">{row.purpose}{row.business_category ? ` · ${row.business_category}` : ""} · {row.radius_meters} m · saved {new Date(row.created_at).toLocaleString()}</div>
            <div className="choices">
              <button className="btn secondary" type="button" onClick={() => void reopen(row.id)}>Reopen snapshot</button>
              <Link className="btn secondary" href={`/explore?lat=${row.latitude}&lng=${row.longitude}&name=${encodeURIComponent(row.location_name)}&purpose=${row.purpose}&radius=${row.radius_meters}${row.business_category ? `&category=${row.business_category}` : ""}&autostart=1`}>Run fresh</Link>
              <button className="btn secondary" type="button" onClick={() => void rename(row)}>Rename</button>
              {pendingDelete === row.id ? (
                <button className="btn" type="button" onClick={() => void remove(row.id)}>Confirm delete</button>
              ) : (
                <button className="btn secondary" type="button" onClick={() => setPendingDelete(row.id)}>Delete</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <h2>Saved comparisons</h2>
      <ul className="facility-list">
        {comparisons.map((row) => (
          <li key={row.id}>
            <strong>{row.name}</strong>
            <div className="muted">{new Date(row.created_at).toLocaleString()}</div>
            <button className="btn secondary" type="button" onClick={async () => {
              await fetch(`/api/comparisons?id=${row.id}`, { method: "DELETE" });
              void load();
            }}>Delete</button>
          </li>
        ))}
        {!comparisons.length ? <li>No comparisons saved yet.</li> : null}
      </ul>
      <p className="muted">A saved assessment is a snapshot from the time it was stored. It does not stay current by itself.</p>
    </div>
  );
}

export type { AnalysisResult };
