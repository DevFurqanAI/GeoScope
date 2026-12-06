import { Building2, Home, Store, Users } from "lucide-react";
import { HomeHero } from "@/components/layout/HomeHero";
import { ProductFrame } from "@/components/layout/ProductFrame";
import { mapConfig } from "@/config/env";
import Link from "next/link";

const USES = [
  {
    title: "Find a place to live.",
    copy: "See mapped schools, clinics, shops, parks, and transit within the radius you choose.",
    href: "/explore?purpose=living",
    icon: Home,
  },
  {
    title: "Find a business location.",
    copy: "Compare mapped competitors with nearby complements and modeled residential population.",
    href: "/explore?purpose=business&category=pharmacy",
    icon: Store,
  },
  {
    title: "Evaluate a property.",
    copy: "Place a pin and review nearby services, elevation, and current environmental estimates.",
    href: "/explore?purpose=property",
    icon: Building2,
  },
  {
    title: "Understand a community.",
    copy: "Compare mapped health and education facilities with a modeled population.",
    href: "/explore?purpose=community",
    icon: Users,
  },
];

const SOURCES = [
  ["Place names", "Nominatim"],
  ["Mapped facilities", "OpenStreetMap"],
  ["Population", "WorldPop"],
  ["Weather and air", "Open-Meteo"],
  ["Elevation", "Open-Meteo"],
];

export default function HomePage() {
  const map = mapConfig();
  return (
    <main>
      <HomeHero tileUrl={map.tileUrl} attribution={map.attribution} />
      <section className="section">
        <div className="section-inner">
          <h2>What you can decide with it</h2>
          <div className="use-grid">
            {USES.map((use) => {
              const Icon = use.icon;
              return (
                <Link key={use.title} href={use.href} className="use-link">
                  <Icon size={20} />
                  <span>
                    <strong>{use.title}</strong>
                    <em>{use.copy}</em>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <section className="section band">
        <div className="section-inner">
          <h2>See the product, not a mock score</h2>
          <p className="lede">These views use the live map. Counts and assessments appear only after you run an analysis.</p>
          <ProductFrame tileUrl={map.tileUrl} attribution={map.attribution} />
        </div>
      </section>
      <section className="section" id="how-it-works">
        <div className="section-inner">
          <h2>How it works</h2>
          <ol className="steps">
            <li>
              <span>1</span>
              <h3>Choose a location</h3>
              <p>Search a place or click the map.</p>
            </li>
            <li>
              <span>2</span>
              <h3>Analyze the area</h3>
              <p>Pick a purpose and a radius.</p>
            </li>
            <li>
              <span>3</span>
              <h3>Make a decision</h3>
              <p>Read the evidence, then compare or save it.</p>
            </li>
          </ol>
        </div>
      </section>
      <section className="section">
        <div className="section-inner">
          <h2>Public sources, named in the result</h2>
          <ul className="source-row">
            {SOURCES.map(([question, source]) => (
              <li key={question}><strong>{question}</strong><span>{source}</span></li>
            ))}
          </ul>
          <p className="muted">A source is listed only when this application requests it. Limits and licences are on the <Link href="/methodology">methodology</Link> page.</p>
        </div>
      </section>
      <section className="closing">
        <h2>Your next decision starts with a location.</h2>
        <Link className="btn" href="/explore">Explore a location</Link>
      </section>
    </main>
  );
}
