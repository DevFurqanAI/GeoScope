export default function MethodologyPage() {
  return (
    <main className="page prose">
      <h1>Data and methodology</h1>
      <p>GeoScope is a decision-support view of public geographical data. Every distance, count, and score on an assessment comes from a retrieved source or a documented calculation. The preliminary location assessment is a heuristic, not a market valuation, a safety certificate, or a probability of business success.</p>
      <nav className="index-row" aria-label="On this page">
        <a href="#area">Area</a>
        <a href="#facilities">Mapped facilities</a>
        <a href="#business">Business indicators</a>
        <a href="#population">Population</a>
        <a href="#environment">Environment</a>
        <a href="#limitations">Limitations</a>
        <a href="#attribution">Attribution</a>
      </nav>
      <h2 id="area">Area</h2>
      <p>The selected radius is a straight-line circle. Its area is calculated from that geometry and used for density. A radius is not a driving-time catchment unless a route estimate is explicitly shown for a selected destination.</p>
      <h2 id="facilities">Mapped facilities</h2>
      <p>Facilities come from OpenStreetMap through the public Overpass API. Nodes, ways, and relations are reduced to a representative point. Counts are labeled as mapped places. Duplicate representations of the same named place are removed only when the name, category, and position closely match. Unrelated nearby businesses are kept separate.</p>
      <h2 id="business">Business indicators</h2>
      <p>For a chosen category, competitors and complementary facilities come from a configuration file. Competitor density is the mapped competitor count divided by the analysis area in square kilometers. Estimated residents per mapped competitor is shown only when both numbers exist and the competitor count is above zero. If no competitor is mapped, the assessment says field verification is required and does not treat the gap as demand.</p>
      <p>The business assessment can combine mapped transit access, complementary facilities, residential population context, and the mapped competitive environment. Missing indicators are excluded and the remaining weights are renormalized. The result is labeled partial. If essential evidence is missing, the combined score is withheld.</p>
      <h2 id="population">Population</h2>
      <p>When the WorldPop API responds, the circle is sent as a polygon and the returned modeled population is shown with the dataset year and version. Density in GeoScope is that population divided by the analysis area. It is not a census and not a forecast of customers.</p>
      <h2 id="environment">Environment and terrain</h2>
      <p>Open-Meteo supplies current model weather, model air quality, and dataset elevation when those requests succeed. A single reading is not a climate. Elevation is not a construction or flood judgement.</p>
      <h2 id="limitations">Limitations</h2>
      <ul>
        <li>OpenStreetMap coverage is uneven. A missing pin is not proof of absence, and a pin is not proof a business is operating.</li>
        <li>Public Overpass, Nominatim, and Open-Meteo services can be busy or unavailable. The rest of the assessment continues.</li>
        <li>Location-specific flood hazard assessment is not currently available.</li>
        <li>GeoScope does not verify ownership, title, society approval, building regulations, structural safety, or price.</li>
        <li>The product does not claim an area is safe, affordable, or socially suitable.</li>
        <li>Scores built from different available indicators should not be compared as equivalent.</li>
      </ul>
      <h2 id="attribution">Attribution and licences</h2>
      <table className="source-table">
        <thead>
          <tr><th>Question</th><th>Source</th><th>What it is not</th></tr>
        </thead>
        <tbody>
          <tr><td>Where is this place?</td><td>Nominatim and OpenStreetMap</td><td>A commercial geocoder with a service guarantee</td></tr>
          <tr><td>What is mapped nearby?</td><td>OpenStreetMap via Overpass</td><td>A verified business directory or proof a shop is open</td></tr>
          <tr><td>How many people may live here?</td><td>WorldPop modeled grids</td><td>A census count, daytime population, or customer forecast</td></tr>
          <tr><td>What is the weather and air like now?</td><td>Open-Meteo models</td><td>A climate study or a sensor on the property</td></tr>
          <tr><td>How high is the point?</td><td>Open-Meteo elevation</td><td>A construction, soil, or flood assessment</td></tr>
        </tbody>
      </table>
      <ul>
        <li>Map tiles and facility data © OpenStreetMap contributors, available under the Open Database License. Tile use follows the OpenStreetMap tile usage policy and is appropriate for a limited prototype, not unlimited commercial hosting.</li>
        <li>Nominatim search follows the Nominatim usage policy. Requests are sent from the server, throttled, and cached. There is no live autocomplete against the public endpoint.</li>
        <li>WorldPop Global2 estimates are used under CC BY 4.0. Cite WorldPop, University of Southampton, when reproducing population figures.</li>
        <li>Open-Meteo’s public API is used for non-commercial prototype requests. Commercial deployment needs Open-Meteo’s commercial service or another licensed provider.</li>
        <li>OpenRouteService is used only when an API key is configured.</li>
        <li>Explanations may be rewritten by Gemini from the calculated JSON. The figures themselves are not generated by the model.</li>
      </ul>
      <p>Selected analysis coordinates are sent to these providers when you run an analysis. GeoScope does not track movement.</p>
    </main>
  );
}
