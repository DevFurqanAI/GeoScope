export default function PrivacyPage() {
  return (
    <main className="page prose">
      <h1>Privacy</h1>
      <p>You can analyze a location without an account. A search query and the coordinates you select are sent to GeoScope’s server and then to the data providers needed for that request, such as Nominatim, OpenStreetMap, WorldPop, and Open-Meteo.</p>
      <p>Current location is read only after you press “Use my location” and the browser grants permission. It is not stored as a movement history.</p>
      <p>If you create an account, email and saved assessments are stored in your Supabase project. Row Level Security limits those rows to the signed-in user. Assessment snapshots include the location and the analytical result from that moment.</p>
      <p>Exports contain the analytical result, not your password. Gemini, when configured, receives the analytical facts and not your account credentials.</p>
      <p>This prototype does not sell personal data and does not include a payment provider.</p>
    </main>
  );
}
