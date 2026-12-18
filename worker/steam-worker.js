// Optionaler Cloudflare Worker: fragt bei Steam den aktuellen Download-Link des Workshop-Mods ab
// (Steam erlaubt diese Abfrage nicht direkt aus dem Browser). Nur nötig, wenn der Mod aktualisiert wurde.
// Einrichtung: Workers & Pages → Create Worker → diesen Code einfügen → Deploy → URL in der App unter ☰ eintragen.
const ALLOWED = ['https://harryer46.github.io']; // eigene Spiel-Adresse(n) eintragen
export default {
  async fetch(req) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0], 'Content-Type': 'application/json' };
    const id = new URL(req.url).searchParams.get('id');
    if (!/^\d{6,12}$/.test(id || '')) return new Response('{"error":"id"}', { status: 400, headers: cors });
    const body = new URLSearchParams({ itemcount: '1', 'publishedfileids[0]': id });
    const r = await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/', { method: 'POST', body });
    const j = await r.json(); const d = j.response.publishedfiledetails[0] || {};
    return new Response(JSON.stringify({ file_url: d.file_url, time_updated: d.time_updated }), { headers: cors });
  }
};
