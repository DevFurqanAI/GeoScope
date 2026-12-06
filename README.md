# Merged GeoScope — quick start

This combined build uses the AI Studio brown/cream frontend and teammate's backend, migrations, auth confirmation, geocoding, map fitting, and lockfile. The break-even calculator is in Business Intelligence results. The calculator uses user-entered assumptions, not a forecast.

1. Install Node.js (use Node 22 or newer) and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Enter your existing Supabase URL and publishable key (or legacy anon key), optional Gemini key, and Nominatim contact email.
3. For a new database, execute both SQL files in `supabase/migrations/` in filename order. If already applied, do not blindly rerun migrations; check existing schema first.
4. Configure Supabase authentication redirect URLs including `http://localhost:3000/auth/confirm` and the corresponding production URL.
5. Run `npm run dev`. Open http://localhost:3000.
6. Run `npm run typecheck`, `npm test`, and `npm run build` before deploying to Vercel. Set the same environment variables in Vercel.

Merge checks: source syntax checked for all TypeScript files. Dependencies were not available in the offline package cache, so full type checking, production build, browser tests and live API checks were not performed. No credentials are included. The original package versions and lockfile are preserved. Existing provider coverage and quota limitations still apply.

---

# GeoScope

GeoScope is a location and market intelligence web application. It helps a person answer a practical question: what is around this place, and what should I verify before I live, build, invest, or open a business there?

It is one product with four analysis purposes: living, business, property, and community research. It is not a property listing site, a maps clone, or a chatbot.

## The problem

People choose homes, shops, and project sites with incomplete local knowledge. Public map, population, and environmental data already exists, but it is scattered, technical, and easy to over-claim. GeoScope puts a chosen point and radius through a documented analysis and shows both the figures and the limits of those figures.

## Who it is for

Residents, buyers, founders, expanding businesses, franchise teams, agencies, developers doing a first look, NGOs, researchers, and organisations checking access to infrastructure. Everyone uses the same application. The purpose changes how the same data is interpreted.

## What works now

- Search a place through Nominatim, or click and drag a point on an OpenStreetMap map.
- Choose a radius of 500 m, 1 km, 2 km, 3 km, or 5 km. The default is 1 km, drawn as a straight-line circle.
- Retrieve mapped facilities from OpenStreetMap in one Overpass request and show them on the map with distances and category counts.
- Business mode for pharmacy, grocery, restaurant, cafe, gym, clothing, school or academy, and clinic, with competitor and complementary-facility rules in `src/config/categories.ts`.
- A preliminary location assessment with visible indicators, weights, and excluded components. The score is withheld when essential evidence is missing. Zero mapped competitors are not treated as an opportunity.
- WorldPop population for the analysis polygon, Open-Meteo weather, air quality, and elevation. Each can fail without blocking the map analysis.
- Driving estimates for a few destinations only when `OPENROUTESERVICE_API_KEY` is set. Otherwise distances stay labeled as straight-line.
- Side-by-side comparison, printable report, and CSV or JSON export of the analytical result.
- Optional Gemini explanation of the calculated facts, with a deterministic summary when the model is absent or fails.
- Email and password accounts, a personal workspace, and Row Level Security for saved snapshots when Supabase is configured.

## Planned, not built

Batch analysis, organisation workspaces, branded report themes, historical climate, flood layers from an authoritative hazard dataset, payments, and a public API. The homepage describes these as proposed, not as a product you can buy. Location-specific flood hazard assessment is explicitly unavailable.

## Stack

Next.js App Router, TypeScript, Tailwind CSS, Leaflet, Turf.js, Recharts, Zod, Supabase Auth and Postgres, and the Google Gen AI SDK. Route handlers are the backend. There is no separate server process.

## Architecture

The browser collects a location and purpose, then calls `/api/analyze`. The route validates the body, builds the circle, and requests infrastructure, population, weather, air quality, and elevation independently. Successful responses are normalized. Distances, counts, density, and the assessment are calculated in code. Gemini only explains that result.

Provider adapters return a shared status object: success, partial, unavailable, or error, plus source, time, and limitations. The in-memory cache deduplicates repeated requests inside one server process. It is not a shared cache across Vercel instances.

## Data sources

| Source | Use | Licence / policy |
| --- | --- | --- |
| OpenStreetMap tiles and features | Map and facilities | ODbL. Tile policy: limited prototype use, not unlimited commercial hosting. |
| Nominatim | Place search after submit | [Usage policy](https://operations.osmfoundation.org/policies/nominatim/). No autocomplete. |
| Overpass API | Nearby facilities | Public instances can be busy. Counts are mapped, not verified. |
| WorldPop API v3 | Modeled population inside the polygon | CC BY 4.0. Cite WorldPop, University of Southampton. |
| Open-Meteo | Weather, air quality, elevation | Public non-commercial API. Commercial use needs a licensed plan. |
| OpenRouteService | Optional driving matrix | Used only with an API key. |
| Gemini | Optional explanation | Does not calculate the data. |

## Methodology

Straight-line distance comes from Turf.js. Area comes from the circle geometry. Competitor density is mapped competitors divided by area in square kilometres. Population density is estimated residents divided by that same area. Residents per competitor are omitted when the competitor count is zero.

The business heuristic, before renormalizing missing parts, is 25% mapped transit access, 25% complementary facilities, 25% residential population context, and 25% mapped competitive environment. These weights are product choices, not a validated economic model. Bands are Favorable indicators, Mixed indicators, Limited favorable indicators, and Insufficient data.

## Known limitations

- A mapped business may be closed, miscategorised, or missing.
- No mapped competitors does not mean there is no competition.
- Population is a modeled residential grid, not footfall or demand.
- One weather or air-quality reading is not the climate, and it is not a sensor on the property.
- Elevation does not show flood safety or whether land can be built on.
- The assessment is not a valuation, title check, or success probability.
- Public geocoding, tiles, and Overpass are shared services with rate limits.

## Environment

Copy `.env.example` to `.env.local`. The application starts with only the defaults. Optional providers stay quiet when their keys are empty.

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
OPENROUTESERVICE_API_KEY=
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
NOMINATIM_CONTACT_EMAIL=
OVERPASS_API_URL=https://overpass.openstreetmap.fr/api/interpreter
OPEN_METEO_API_KEY=
MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
```

Set `NOMINATIM_CONTACT_EMAIL` to a real contact address before relying on public Nominatim. Do not put private keys in `NEXT_PUBLIC_` variables. The map tile URL is read on the server and passed to Leaflet, so a keyed tile URL would still be visible in the browser.

`GEMINI_MODEL` defaults to `gemini-3.8-flash`, the model named in the installed `@google/genai` quickstart. Change it if your API key uses a different current model.

## Database

In the Supabase SQL editor, run `supabase/migrations/20261206000000_geoscope.sql`. It creates `profiles`, `saved_locations`, `assessments`, and `comparisons`, enables Row Level Security, and grants access only to the signed-in owner. Do not use the service-role key in this app. Enable email/password auth in the Supabase project. If email confirmation is on, users confirm before the session exists.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000. Other checks:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Deployment

Deploy the `geoscope` directory to Vercel. Set the same environment variables in the project settings. The analysis route allows up to 60 seconds because Overpass and WorldPop can be slow. Apply the SQL migration before expecting saved work to succeed. Public OpenStreetMap tiles are for a limited prototype. A production deployment should move to a commercial tile provider.

## Verification status

Checked in this workspace:

- `npm test`: 8 unit tests passed, including circle area, zero-competitor handling, and missing population.
- `npm run typecheck` and `npm run lint` passed after the fixes recorded in the source.
- A live Lahore pharmacy analysis returned 95 mapped places, a WorldPop estimate, weather, air quality, and elevation. No pharmacy was mapped in that 1 km circle, so the result says field verification is required.
- Place search for Multan returned a real Nominatim result.
- A 500 m living analysis of central London returned mapped facilities.
- The public Overpass instance at `overpass-api.de` was slow or unavailable during testing. The default endpoint is `overpass.openstreetmap.fr`, with the German instance as a fallback.
- Playwright opened the homepage and an autostarted Lahore analysis. The map showed the pin and radius, and the panel showed the competitor warning. The browser console reported no errors. The “N” badge in development is the Next.js dev indicator, not part of the product.
- Supabase auth and saving were not exercised because no project URL or key is configured.
- Gemini and OpenRouteService were not called because their keys are not set.
- The app has not been deployed to Vercel from this machine.
