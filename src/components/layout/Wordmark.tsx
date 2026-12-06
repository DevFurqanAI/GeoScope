import Image from "next/image";

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <Image src="/geoscope-logo.png" alt="" width={32} height={32} unoptimized className="shrink-0" />
      <span className="font-display text-[1.22rem] font-semibold tracking-[-0.02em] text-[#FAF7F2]">
        GeoScope
      </span>
    </span>
  );
}
