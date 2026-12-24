// Relais Cloudflare de MISO (gratuit). À coller en entier sur dash.cloudflare.com → Workers → miso-relais → Modifier le code → Déployer.
// GET ?url=… : renvoie une page de recette. GET ?img=1&url=… : renvoie une photo. POST {prompt} : interroge Gemini (secret GEMINI_KEY).
const SITES = ["https://miso-cuisine.github.io"];        // seuls ces sites ont le droit de s'en servir
const PAR_MINUTE = { page: 240, ia: 6 }, IA_PAR_JOUR = 60; // par personne (adresse internet)
const vus = new Map();
// Compteur simple gardé en mémoire : il freine les abus, sans rien enregistrer
function trop(cle, max, duree) {
  const t = Date.now();
  if (vus.size > 5000) for (const [k, v] of vus) if (v.fin < t) vus.delete(k);
  const v = vus.get(cle);
  if (!v || v.fin < t) { vus.set(cle, { n: 1, fin: t + duree }); return false; }
  return ++v.n > max;
}
// Vraie adresse de site public (jamais une adresse interne)
function adresseOK(u) {
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) && !x.port && !x.username && /\.[a-z]{2,}$/i.test(x.hostname) && !/\.(local|internal|localhost)$/i.test(x.hostname);
  } catch (e) { return false; }
}
export default {
  async fetch(q, env) {
    const o = q.headers.get("Origin") || "";
    if (!SITES.includes(o)) return new Response("Acces refuse", { status: 403 });
    const h = { "Access-Control-Allow-Origin": o, "Vary": "Origin", "Access-Control-Allow-Headers": "Content-Type", "X-Content-Type-Options": "nosniff" };
    if (q.method === "OPTIONS") return new Response(null, { headers: { ...h, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400" } });
    const ip = q.headers.get("CF-Connecting-IP") || "?";
    const non = (t, s) => new Response(t, { status: s, headers: h });

    if (q.method === "POST") {
      if (!env.GEMINI_KEY) return non("Cle Gemini manquante", 501);
      if (trop("ia" + ip, PAR_MINUTE.ia, 60e3) || trop("jour" + ip, IA_PAR_JOUR, 864e5)) return non("Trop de demandes, patiente un peu", 429);
      const b = await q.json().catch(() => ({}));
      const p = String(b.prompt || "").slice(0, 8000);
      if (!p) return non("Demande vide", 400);
      const ms = (env.GEMINI_MODEL || "gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash,gemini-2.0-flash").split(",");
      let t = "", j = {}, s = 502;
      for (const m of ms) {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m.trim() + ":generateContent", {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
          body: JSON.stringify({ contents: [{ parts: [{ text: p }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.9 } })
        });
        s = r.status; j = await r.json().catch(() => ({}));
        t = j?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (t || ![404, 429, 500, 503].includes(s)) break;
      }
      return new Response(t || JSON.stringify({ error: j?.error?.message || "Pas de reponse" }), { status: t ? 200 : (s === 429 ? 429 : 502), headers: { ...h, "Content-Type": "application/json; charset=utf-8" } });
    }
    if (q.method !== "GET") return non("Non autorise", 405);

    const params = new URL(q.url).searchParams, c = params.get("url") || "", img = params.get("img") === "1";
    if (!adresseOK(c)) return non("Adresse manquante", 400);
    if (trop("page" + ip, PAR_MINUTE.page, 60e3)) return non("Trop de demandes, patiente un peu", 429);
    try {
      const p = await fetch(c, { headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", "Accept": img ? "image/avif,image/webp,image/*" : "text/html", "Accept-Language": "fr-FR,fr;q=0.9" }, redirect: "follow" });
      if (img) {
        const type = p.headers.get("Content-Type") || "";
        if (!p.ok || !/^image\/(jpeg|png|webp|avif|gif)/i.test(type) || +(p.headers.get("Content-Length") || 0) > 8e6) return non("Pas une photo", 415);
        return new Response(p.body, { headers: { ...h, "Content-Type": type, "Cache-Control": "max-age=86400" } });
      }
      const t = await p.text();
      return new Response(t.slice(0, 3000000), { status: p.status, headers: { ...h, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "max-age=3600" } });
    } catch (e) { return non("Page injoignable", 502); }
  }
};
