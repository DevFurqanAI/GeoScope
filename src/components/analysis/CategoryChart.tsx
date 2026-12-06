"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CategoryCount } from "@/types/analysis";

export function CategoryChart({ counts }: { counts: CategoryCount[] }) {
  const data = counts
    .filter((item) => item.count > 0)
    .slice(0, 8)
    .map((item) => ({
      label: item.label,
      count: item.count,
    }));

  if (!data.length) return null;

  return (
    <div
      style={{ width: "100%", height: Math.max(190, data.length * 36) }}
      role="img"
      aria-label="Mapped facility counts by category"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid horizontal={false} stroke="#E7DCCB" strokeDasharray="3 3" />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: "#6B5344", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={120}
            tick={{ fill: "#2B1C12", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(124, 74, 40, 0.06)" }}
            contentStyle={{
              background: "#FAF7F2",
              border: "1px solid #D2C2AD",
              borderRadius: "8px",
              color: "#2B1C12",
              fontSize: "13px",
              boxShadow: "0 4px 12px rgba(43, 28, 18, 0.08)",
            }}
          />
          <Bar dataKey="count" name="Mapped places" fill="#7C4A28" radius={[0, 4, 4, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistanceBandChart({ bands }: { bands: { label: string; count: number }[] }) {
  if (!bands.length) return null;

  return (
    <div
      style={{ width: "100%", height: 190 }}
      role="img"
      aria-label="Competitors and relevant places by distance ring"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bands} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="#E7DCCB" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fill: "#6B5344", fontSize: 11 }}
            axisLine={{ stroke: "#D2C2AD" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#6B5344", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(124, 74, 40, 0.06)" }}
            contentStyle={{
              background: "#FAF7F2",
              border: "1px solid #D2C2AD",
              borderRadius: "8px",
              color: "#2B1C12",
              fontSize: "13px",
              boxShadow: "0 4px 12px rgba(43, 28, 18, 0.08)",
            }}
          />
          <Bar dataKey="count" name="Mapped competitors" fill="#3C2616" radius={[4, 4, 0, 0]} barSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
