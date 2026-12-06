"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CategoryCount } from "@/types/analysis";

export function CategoryChart({ counts }: { counts: CategoryCount[] }) {
  const data = counts.filter((item) => item.count > 0).slice(0, 8).map((item) => ({
    label: item.label,
    count: item.count,
  }));
  if (!data.length) return null;
  return (
    <div style={{ width: "100%", height: Math.max(180, data.length * 36) }} role="img" aria-label="Mapped facility counts by category">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <XAxis type="number" allowDecimals={false} tick={{ fill: "#6b5344", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="label" width={108} tick={{ fill: "#2b1c12", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(43, 28, 18, 0.05)" }} contentStyle={{ background: "#f4efe6", border: "1px solid #d2c2ad", borderRadius: 0, color: "#2b1c12" }} />
          <Bar dataKey="count" name="Mapped places" fill="#7c4a28" radius={[0, 0, 0, 0]} barSize={10} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
