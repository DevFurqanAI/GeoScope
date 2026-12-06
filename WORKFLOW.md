# GeoScope workflow

GeoScope answers one question at a time: what is mapped around this point, for this purpose, inside this radius? Analysis starts only when a person chooses a place and presses a button. Nothing is scored from a keystroke.

## User workflow

### 1. Open the product

Go to the homepage. Search a place, pick Lahore, Karachi, or Islamabad, or choose **Explore a location**.

An account is not required to search, analyze, compare, or export.

### 2. Choose a location

On Explore:

1. Search a city, address, neighborhood, or landmark, or click the map.
2. Confirm the selected place. The pin can be moved.
3. **Use my location** only after the browser grants permission.
4. Exact coordinates stay under **Advanced settings**.

Place search runs after submit. There is no live autocomplete against Nominatim.

### 3. Choose a purpose

| Purpose | What it is for |
| --- | --- |
| Living | Schools, clinics, shops, parks, and transit around a home |
| Business | Mapped competitors and complementary places for one category |
| Property | Nearby services, elevation, and current environmental estimates for a site |
| Community | Mapped health and education facilities against a modeled population |

Business mode then asks for a category: pharmacy, grocery, restaurant, cafe, gym, clothing, school or academy, or clinic.

### 4. Set the surrounding area

Pick 500 m, 1 km, 2 km, 3 km, or 5 km. The default is 1 km.

The circle is straight-line distance. It is not a drive-time catchment unless a driving estimate is shown later, and that estimate appears only when an OpenRouteService key is configured.

### 5. Analyze the location

Press **Analyze location**. The app retrieves mapped facilities, population, weather, air quality, and elevation. A source that fails is marked unavailable. The rest of the result still appears.

Read the result in this order:

1. Location, purpose, radius, and time.
2. The finding. The preliminary indicator is a heuristic, not a valuation or a forecast. It is withheld when essential evidence is missing.
3. Four metrics for the chosen purpose. A missing value stays unavailable. It is not shown as zero.
4. Overview, facilities or market, environment, insights, and data sources.

If no competitor is mapped, the note is **field verification required**. That gap is not treated as demand.

### 6. Act on the result

| Action | What it does |
| --- | --- |
| Change location | Returns to the search without discarding the method |
| Compare | Opens the same purpose and radius against a second place |
| Save assessment | Stores a snapshot. Sign-in is required, and Supabase must be configured |
| Export report | Opens a printable page |
| JSON / CSV | Downloads the analytical result |

### 7. Compare two locations

On Compare, set one purpose and one radius for both places. Search or click each map, then press **Compare these locations**.

The notes describe measurable differences. They do not declare a universally better location. Scores that were built from different available indicators are labeled as not equivalent.

### 8. Return to saved work

Sign in, then open Workspace. A saved assessment is the snapshot from the time it was stored. **Run fresh** requests current data for the same place.

## System workflow

```text
Browser
  search or map click
    -> POST /api/geocode          Nominatim, after an explicit submit
  Analyze location
    -> POST /api/analyze
         validate the request
         build the straight-line circle
         request, in parallel:
           Overpass        mapped facilities
           WorldPop        modeled population
           Open-Meteo      weather, air, elevation
           OpenRouteService  driving estimates, only with a key
         calculate distances, counts, density, and the assessment
         optional Gemini explanation of those figures
         if Gemini is missing or fails, use the written summary
    <- analysis JSON
Map and panel render only returned figures
```

Saving and comparison use the signed-in user:

```text
Save assessment  -> POST /api/assessments
Save comparison  -> POST /api/comparisons
Workspace        -> GET those routes, then reopen or run fresh
```

Row Level Security limits each saved row to its owner. The service-role key is not used.

## What each step refuses to claim

- A missing map pin is not proof that a place is absent.
- A pin is not proof that a business is open.
- Population is a modeled residential grid, not customers or footfall.
- One weather or air reading is not the climate.
- Elevation is not a flood, soil, or construction judgement. Flood hazard assessment is not available.
- The indicator is not a price, a title search, or a probability of success.

## Marketplace and customer evidence

Marketplace and Intelligence share the same account, map, and database. Public discovery and location analysis stay open. Reviews, demand requests, business registration, and saved assessments require a signed-in account.

### Implemented

| Piece | What it does |
| --- | --- |
| Marketplace | Search a place, filter by category and radius, sort by straight-line distance, and show OpenStreetMap places beside registered GeoScope businesses |
| Distinction | A mapped place has no rating, phone, or chat. A registered listing shows only the contact the owner published. Verified is a database flag the app cannot set |
| Registration | An existing account places a listing on the map, with category, description, address, contact, hours, offerings, and an optional photograph URL |
| Owner edits | Only the owner can update that listing. The account id is not returned on public business reads |
| Reviews | Overall rating plus optional pricing, availability, service, and accessibility scores, written feedback, and missing items. One active review per account per business. The author can edit or delete it. A signed-in reader can report a review. Reviews are not labeled as verified purchases |
| Local needs | A signed-in person submits a category, an area name, a description, and an optional budget. The stored point is rounded to about one kilometre. The account is not shown on the public view |
| Business Intelligence | Estimated market potential stays the mapped-place and WorldPop result. Expressed customer demand is a separate block: review count, demand-request count, registered businesses, and the observation period. Counts are withheld as unavailable when Supabase is not connected. Fewer than five reviews and fewer than five requests is an insufficient-data state, and complaint themes are not listed in that state |
| Aggregation | Complaint themes are counted from scores of 2 or below and from non-empty missing-item text. Demand phrases are counted by keyword. Gemini does not supply these numbers |

Apply `supabase/migrations/20261206120000_marketplace.sql` after the original GeoScope migration. Without that database, mapped places still list and location analysis still runs. Registered listings, reviews, and demand requests return an unavailable state instead of zero.

### Tested

- Theme counts, the five-contribution threshold, and coordinate rounding are covered by `src/lib/marketplace/aggregate.test.ts`.
- The marketplace page, a business analysis, and the existing explorer were exercised in the browser after this change. Supabase writes were not exercised here because this workspace has no Supabase project.

### Not finished

- Messages, including the inbox, realtime chat, unread counts, and block or report controls. The conversation tables exist. There is no Messages link until that flow works.
- Discover Opportunities. Candidate areas are not ranked, and no success probability is shown.
- The retailer page lists businesses the account registered. It does not yet show a review inbox, inquiries, or a local-insights dashboard.
- Review moderation is stored as a report. There is no reviewer queue.
- Verification and promoted listings cannot be turned on from the app. Promoted placement is not shown, so it cannot change an analytical ranking.
- Gemini does not summarize review text. Counts stay deterministic.
- No payment gateway.
