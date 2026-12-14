// Relais « MISO » pour Cloudflare Workers (gratuit)
// Il va chercher la page d'une recette et la renvoie à l'appli, qui en extrait la recette.
// 
// Seules les applis hébergées sur GitHub Pages (….github.io) peuvent l'utiliser.

export default {
  async fetch(request) {
    const origineDemandee = request.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": origineDemandee, "Vary": "Origin" };
    if (request.method === "OPTIONS") return new Response(null, { headers: { ...cors, "Access-Control-Allow-Methods": "GET" } });
    const origine = request.headers.get("Origin") || "";
    if (!/^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origine)) return new Response("Accès refusé", { status: 403 });
    const cible = new URL(request.url).searchParams.get("url") || "";
    if (!/^https?:\/\//i.test(cible)) return new Response("Adresse manquante", { status: 400, headers: cors });
    try {
      const page = await fetch(cible, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
          "Accept": "text/html,application/xhtml+xml",
          "Accept-Language": "fr-FR,fr;q=0.9"
        },
        redirect: "follow"
      });
      const texte = await page.text();
      return new Response(texte.slice(0, 3000000), { status: page.status, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "max-age=3600" } });
    } catch (e) {
      return new Response("Page injoignable", { status: 502, headers: cors });
    }
  }
};
