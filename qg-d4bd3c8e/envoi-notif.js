// Envoie une notif du QG (Web Push) à tous les appareils abonnés (clé « push/abos » de l'API du QG).
// Utilisé par les routines : npm i web-push@3.6.7 && NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 QG_API=… QG_JETON=… VAPID_PRIV=… node envoi-notif.js '{"title":"…","body":"…","url":"…"}'
// Option "etat": {"clé": "valeur"} pour ranger aussi des données dans le QG (ex. brief/AAAA-MM-JJ).
const webpush = require("web-push");
const { QG_API, QG_JETON, VAPID_PRIV } = process.env;
const VAPID_PUB = "BNk22N-3NtIoC-qWGmxAEpfNZ9j_YnYyva7ytDD52ZdPrxF-iQOiCpP-y3hjj6foavdb2blLQdYiZd1b5IxXlTU";
const n = JSON.parse(process.argv[2] || "{}");
async function api(corps) {
  corps.jeton = QG_JETON;
  const r = await fetch(QG_API, { method: "POST", body: JSON.stringify(corps), redirect: "follow" });
  const j = await r.json(); if (!j.ok) throw new Error(j.erreur || "API QG"); return j;
}
(async () => {
  for (const [k, v] of Object.entries(n.etat || {})) {
    await api({ action: "etat", k, v: typeof v === "string" ? v : JSON.stringify(v) });
    // brief du jour : on le marque « envoyé » pour que l'ancien relais (Mac / secours Apps Script) ne le renvoie pas par ntfy
    if (/^brief\/\d{4}-\d\d-\d\d$/.test(k) && n.title) await api({ action: "etat", k: "brief_envoye/" + k.slice(6), v: "push QG" });
  }
  if (!n.title) return console.log("rangé, pas de notif");
  const etat = (await api({ action: "lire" })).etat || {};
  let abos = []; try { abos = JSON.parse(etat["push/abos"] || "[]"); } catch (e) {}
  if (!abos.length) { console.log("AUCUN APPAREIL ABONNÉ : ouvre le QG et touche « 🔔 Activer les notifs »"); process.exitCode = 2; return; }
  webpush.setVapidDetails("https://adrienpons.com/", VAPID_PUB, VAPID_PRIV);
  const msg = JSON.stringify({ title: n.title, body: n.body || "", url: n.url || "https://adrienpons.com/qg-d4bd3c8e/pilote.html", tag: n.tag });
  const morts = [];
  for (const a of abos) {
    try { await webpush.sendNotification({ endpoint: a.endpoint, keys: a.keys }, msg, { TTL: 43200, urgency: "high", proxy: process.env.HTTPS_PROXY || process.env.https_proxy || undefined }); console.log("envoyé →", a.app); }
    catch (e) { console.log("échec →", a.app, e.statusCode || e.message); if (e.statusCode === 404 || e.statusCode === 410) morts.push(a.endpoint); }
  }
  if (morts.length) await api({ action: "etat", k: "push/abos", v: JSON.stringify(abos.filter(a => !morts.includes(a.endpoint))) });
})().catch(e => { console.error("ERREUR", e.message); process.exitCode = 1; });
