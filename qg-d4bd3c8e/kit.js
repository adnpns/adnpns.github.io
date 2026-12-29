// Kit commun des pages privées d'Adrien (QG + pages projet, adrienpons.com et mauvaiscabots.fr).
// Se branche tout seul dès que le contenu déchiffré contient <script type="application/json" id="qg-cfg">.
// Apporte : menu commun, « ← QG », fil d'Ariane, style commun, liste de tâches partagée (API Apps Script),
// fiches complètes, lien direct vers une fiche (#t-<id>), cases et notes synchronisées entre appareils.
(function () {
  "use strict";
  var NOMS_STATUT = { a_faire: "À faire", en_cours: "En cours", attente: "En attente", bloque: "Bloqué", fait: "Fait" };
  var C, ETAT = { taches: [], etat: {} }, PRET = false, applique = false;

  // ---------- petits outils ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem("qgk_" + k)); } catch (e) { return null; } }
  function lsSet(k, v) {
    var x = JSON.stringify(v);
    try { localStorage.setItem("qgk_" + k, x); } catch (e) { menageCache(); try { localStorage.setItem("qgk_" + k, x); } catch (e2) {} } // mémoire pleine : on vide les vieilles copies, jamais la file d'envoi
  }
  // 22/12 : une seule copie des données pour toutes les pages d'un site. Avant, chaque page gardait la sienne (≈ 0,5 Mo) :
  // la mémoire du téléphone se remplissait et plus rien ne s'affichait tout de suite.
  function cleCache() { return "cache_commun" + (String(C.page).indexOf("mc/") === 0 ? "_mc" : ""); }
  function cleDocs() { return "docs_commun" + (String(C.page).indexOf("mc/") === 0 ? "_mc" : ""); }
  function menageCache() { try { Object.keys(localStorage).forEach(function (k) { if (/^qgk_(cache|docs)_/.test(k) && !/^qgk_(cache|docs)_commun/.test(k)) localStorage.removeItem(k); }); } catch (e) {} }
  function jour() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function q(s) { return encodeURIComponent(s || ""); }
  function memePage(u) {
    var a = document.createElement("a"); a.href = u;
    var n = function (h, p) { return h + p.replace(/index\.html$/, "").replace(/\/$/, ""); };
    return n(a.host, a.pathname) === n(location.host, location.pathname);
  }
  function avecCode(u, ancre) {
    var a = document.createElement("a"); a.href = u; var c = C.codes && C.codes[a.host];
    if (!c || a.host === location.host) return u + (ancre ? "#" + ancre : "");
    // ap=1 : le lien vient d'une page d'Adrien → sur Mauvais Cabots, cet appareil garde la barre « QG · Adrien » (Mona ne reçoit jamais ce lien)
    return u.split("#")[0] + "#c=" + encodeURIComponent(c) + "&ap=1" + (ancre ? "&" + ancre : "");
  }
  function urlTache(t) { var p = C.projets[t.projet]; return avecCode(t.page || (p && p.url) || C.qg, "t-" + t.id); }
  function dateCourte(s) { if (!s) return ""; var p = String(s).split("-"); return p.length === 3 ? p[2] + "/" + p[1] : s; }

  // ---------- API (POST text/plain : pas de pré-vol CORS) ----------
  function appel(corps) {
    corps.jeton = C.jeton;
    return fetch(C.api, { method: "POST", body: JSON.stringify(corps) }).then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.erreur); return r; });
  }
  function fileAttente() { return lsGet("file_" + C.cle) || []; }
  function envoyer(op, silence) { GEN++; if (silence) op.silence = true; // pas de message « Enregistré »
    if (op.action === "etat") { ETAT.etat = ETAT.etat || {}; ETAT.etat[op.k] = op.v; lsSet(cleCache(), ETAT); } // gardé tout de suite sur l'appareil
    var f = fileAttente(); f.push(op); lsSet("file_" + C.cle, f); vider(); }
  var enCours = false, premier = false, muet = false, GEN = 0, LU = 0, RELIRE = false; // GEN : n° de la dernière écriture ; LU : heure de la dernière lecture
  function vider() {
    if (enCours) return; var f = fileAttente(); if (!f.length) { if (RELIRE || Date.now() - LU > 30000) charger(); else indic("à jour"); return; } // 22/12 : pas de relecture complète après chaque case cochée
    enCours = true; indic("…");
    appel(f[0]).then(function (r) {
      var g = fileAttente(); g.shift(); lsSet("file_" + C.cle, g);
      if (f[0].action !== "etat" && !(f[0].tache && f[0].tache.id)) RELIRE = true; // création : on relit pour avoir la vraie ligne
      if (r.tache && !g.some(function (o) { return o.tache && o.tache.id === r.tache.id; })) { majLocale(r.tache); rendre(); } // une modification plus récente attend encore : la réponse est déjà dépassée
      if (r.affaire) { var ia = (ETAT.affaires || []).findIndex(function (x) { return x.id === r.affaire.id; }); if (ia >= 0) ETAT.affaires[ia] = r.affaire; else (ETAT.affaires = ETAT.affaires || []).push(r.affaire); }
      if (!g.length && !muet && !f[0].silence) toast("Enregistré ✓");
      muet = false;
      enCours = false; vider();
    }).catch(function () { enCours = false; indic("hors ligne", true); toast("Pas de réseau : gardé ici, envoyé dès le retour du réseau", true); });
  }
  function charger() {
    if (fileAttente().length) return vider();
    var g = GEN;
    appel({ action: "lire" }).then(function (r) {
      if (g !== GEN) { vider(); return; } // 22/12 : quelque chose a été coché pendant la lecture → réponse périmée, on relit
      LU = Date.now(); RELIRE = false;
      ETAT = { taches: r.taches, etat: r.etat, agenda: r.agenda || [], affaires: r.affaires || [] }; menageCache(); lsSet(cleCache(), ETAT); indic("à jour");
      if (!premier) { premier = true; visee = null; } rendre();
    }).catch(function () { indic("hors ligne", true); });
  }
  var DOCS = null, docsEnCours = false;
  // 24/12 : la page où Adrien trie les designs proposés par Claude, toujours en tête de « QG et organisation »
  var DESIGNS = "https://claude.ai/artifact/3NHxAqptoEA3xRtyCWh7Z7";
  function avecDesigns(l) {
    l = (l || []).filter(function (d) { return String(d.url).indexOf(DESIGNS) !== 0; });
    return [{ projet: "qg", type: "outil", titre: "Designs à trier", note: "Mes goûts et les propositions de Claude", url: DESIGNS + "#propositions" }].concat(l);
  }
  function chargerDocs() {
    if (docsEnCours) return; docsEnCours = true;
    appel({ action: "docs" }).then(function (r) { DOCS = avecDesigns(r.docs); lsSet(cleDocs(), DOCS); docsEnCours = false; rendre(); })
      .catch(function () { docsEnCours = false; });
  }
  function majLocale(t) {
    var i = ETAT.taches.findIndex(function (x) { return x.id === t.id; });
    if (i >= 0) ETAT.taches[i] = t; else ETAT.taches.push(t);
    lsSet(cleCache(), ETAT);
  }
  // 22/12 : les vieilles tâches finies arrivent sans leur fiche (allege) ; on la demande seulement si on l'ouvre
  function completer(t, fait) {
    if (!t.allege) return fait(t);
    appel({ action: "fiche", id: t.id }).then(function (r) { delete t.allege; for (var k in r.tache) t[k] = r.tache[k]; majLocale(t); fait(t); })
      .catch(function () { toast("Fiche pas chargée : réessaie avec du réseau", true); });
  }
  function changerTache(t, champs, silence) {
    for (var k in champs) t[k] = champs[k];
    majLocale(t); rendre();
    var o = { id: t.id }; for (var k2 in champs) o[k2] = champs[k2];
    envoyer({ action: "tache", tache: o, par: "page " + C.page }, silence);
  }
  var tmToast;
  function toast(txt, alerte, action) {
    var t = $("#qk-toast"); if (!t) { t = el("div"); t.id = "qk-toast"; document.body.appendChild(t); }
    t.textContent = txt; t.className = "on" + (alerte ? " off" : "");
    if (action) { var b = el("button", "", esc(action.label)); b.onclick = function () { t.className = ""; action.fn(); }; t.appendChild(b); t.classList.add("act"); }
    clearTimeout(tmToast); tmToast = setTimeout(function () { t.className = ""; }, action ? 6000 : 2600);
  }
  function indic(txt, alerte) { var i = $("#qk-sync"); if (i) { i.textContent = alerte ? txt : ""; i.title = txt; i.classList.toggle("qk-off", !!alerte); } }

  // ---------- barre du haut : un seul bouton retour, rien d'autre (10/11 : le menu de 10 onglets dispersait) ----------
  var EMO = { argent: "💶", boutique: "🧥", mc: "🐾", stylisme: "✂️", emploi: "💼", sport: "🏃", po: "💛", idees: "💡", reels: "🎬", outils: "🧰", creuser: "⏱️", docs: "📄" };
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function dateLongue() { var n = new Date(); return JOURS[n.getDay()] + " " + n.getDate() + " " + MOIS[n.getMonth()]; }
  // 22/12 : style « Mosaïque » de l'accueil sur toutes les pages du QG (kit.css, classe qk-mo). Mêmes couleurs et images que la table TU de pages/pilote.html.
  var TUI = { argent: ["#f2b705", "#d18c00", "#1d1500"], boutique: ["#b9532c", "#77300f"], stylisme: ["#0b7894", "#06435a"], emploi: ["#8a3fd1", "#4f1c8a"], sport: ["#1a7534", "#0c5222"],
    po: ["#b83a72", "#6d1743"], reels: ["#3d44b8", "#20266f"], idees: ["#5d5a7a", "#35334c"], outils: ["#0a63d1", "#0036a8"], creuser: ["#4a4a51", "#2c2c31"] };
  var MO = false, BAS = '<a href="@"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>Jour</a><a href="@#sujets" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>Sujets</a><a href="@#note" class="fab"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>Dicter</a><a href="@#argent"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 6.5a6.5 6.5 0 1 0 0 11M4 10.5h9M4 13.5h8"/></svg>Argent</a><a href="@#notes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/></svg>Notes</a>';
  // l'image montre le sujet de la tâche : mêmes règles que l'accueil (copie de REGLES/visuel de pages/pilote.html, à changer aux deux endroits)
  function hash(s) { for (var h = 0, i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  var REGLES=[
  ["offre.webp",/pi[èe]ce juste|personn?al? shop|personnel shop|stylisme perso/i],
  ["route.svg",/code de la route|\bpermis\b/i],
  ["owen.webp",/\bowen\b/i],
  ["piece.svg",/investissement/i],
  ["patte.svg",/minerva|balades et|\bchiens?\b|dog|sitters|v[ée]to|cabots sont|[ée]ducateurs/i],
  ["cuir.webp",/nettoyer les cuirs/i],
  ["cadenas.svg",/wi-?fi|s[ée]curit[ée]|mots? de passe/i],
  ["note.svg",/spotify|playlist|musique/i],
  ["valise.svg",/voyage|s[ée]n[ée]gal|dakar/i],
  ["appareil.svg",/cam[ée]ra|canon|ixus|\bphotos?\b|shooter|\bbook\b/i],
  ["clap.svg",/casting|figuration|tournage|\bs[ée]ries?\b|\bfilms?\b|spirale|everwood|vid[ée]o|\breels?\b|montage/i],
  ["loupe.svg",/\bseo\b|\bbing\b|google|r[ée]f[ée]rencement|recherche|chercher/i],
  ["plan.svg",/city guide|\blieux\b|adresses/i],
  ["cle.svg",/\bimmo\b|\bappart|quitter la boutique|am[ée]nagement|\bmaison\b|^local\b/i],
  ["enveloppe.svg",/\bmails?\b|messages?|relances? clients|whatsapp|\bvocal|[ée]crire|envoyer|r[ée]pondre|prospection/i],
  ["cadeau.svg",/cadeau|\bno[ëe]l\b|anniv/i],
  ["verre.svg",/\bbars?\b|resto|soir[ée]e|\bf[êe]te\b/i],
  ["telephone.svg",/linkedin|insta\b|tiktok|\bposts?\b|stor(y|ies)|r[ée]seaux|contenu|t[ée]l[ée]phone|\bcomm\b|3115/i],
  ["sante.svg",/mutuelle|sant[ée]|\bpsy\b|\bror\b|p[ée]rin[ée]e|\backaced\b/i],
  ["calendrier.svg",/cycle|calendrier|planning|grille|programme|30 jours|\bf[êe]tes\b/i],
  ["cintre.svg",/manteau/i],
  ["VINTED",/vinted|\bfinds\b/i],
  ["etiquette.svg",/\bstocks?\b|[ée]tiquette|d[ée]p[ôo]ts?\b|pricing|\bvendue\b|fid[ée]lit|marketing|offre des/i],
  ["piece.svg",/banque|bancaire|bankin|bourso|paiement|\bargent\b|abonnements|canal\+|tarifs?|business angels/i],
  ["papier.svg",/imp[ôo]t|urssaf|\bcaf\b|dossier|d[ée]clar|revenus|\bants\b|papier|france travail|candidature|questionnaire|fiches?\b|assistante sociale|check-?list|\bliste\b|classer|valider|v[ée]rifs?|imprim|cartes? de visite|vendre mes services|[ée]tude|portfolio|compte rendu|r[ée]cap/i],
  ["curseurs.svg",/claude|\bappli|configurer|automat|neuroprofile|\bqg\b|\bux\b/i]],
  PAR_PROJET={argent:"piece",idees:"ampoule",reels:"lecture",sport:"haltere",outils:"curseurs",po:"coeur",mc:"patte",stylisme:"cintre",boutique:"etiquette",emploi:"papier",creuser:"horloge"},
  PIECES=["teddy","cuir","bomber","adidas","teddy2","bateau"];
  function visuel(t){var p=t.projet,x=String(t.titre||""),v=t.fiche&&t.fiche.visuel,i;
    if(v&&/^[a-z0-9-]+(\.webp)?$/.test(v))return/\./.test(v)?v:v+".svg";
    if(p==="sport")return"haltere.svg";
    for(i=0;i<REGLES.length;i++)if(REGLES[i][1].test(x)&&!(p==="po"&&REGLES[i][0]==="papier.svg"))return REGLES[i][0]==="VINTED"?PIECES[hash(t.id)%PIECES.length]+".webp":REGLES[i][0];
    return(PAR_PROJET[p]||"horloge")+".svg"}
  function sansEmo(x) { return String(x).replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D✓☰◐▦]|\s)+/u, ""); }
  function plat(x) { return sansEmo(x).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""); }
  function navMo(main) {
    var p = C.projets[C.projet] || {}, sous = C.titre && p.url && !memePage(p.url), b = el("div", "qk-bar"), nom = sansEmo(C.vue === "docs" ? "Mes pages" : C.vue === "auto" ? "Ce qui tourne tout seul" : C.vue === "qg" ? "Liste et brief" : sous ? C.titre : p.nom || C.titre || "");
    b.innerHTML = '<a class="qk-retour" href="' + (sous ? avecCode(p.url) : C.qg + (C.vue === "docs" ? "#pages" : "#sujets")) + '" aria-label="Retour ' + esc(sous ? "à " + p.nom : "au QG") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg></a><h1 class="qk-ici' + (nom.length > 16 ? " lg" : "") + '">' + esc(nom) + '</h1><span id="qk-sync" class="qk-sync" title="à jour"></span>';
    main.insertBefore(b, main.firstChild); bande(b);
    var h = $$("h1", main).filter(function (x) { return !x.classList.contains("qk-ici") && !x.closest(".qk-hero"); })[0]; // le titre de la page est déjà en haut : pas deux fois
    if (h) { var a1 = plat(h.textContent), a2 = plat(nom); if (a1 && a2 && (a1.indexOf(a2) >= 0 && a1.length < a2.length + 14 || a2.indexOf(a1) >= 0)) h.hidden = true; }
    var c = TUI[C.projet]; if (c) { var st = document.documentElement.style; st.setProperty("--pa", c[0]); st.setProperty("--pb", c[1]); if (c[2]) st.setProperty("--px", c[2]); }
  }
  // pages sans grande tuile : un bandeau à la couleur du sujet, avec son image
  var BANDES = { "p-bce6b24780/mails": ["enveloppe.svg", "#8a3fd1", "#4f1c8a"], "p-bce6b24780/suivi": ["papier.svg", "#8a3fd1", "#4f1c8a"], "p-bce6b24780/linkedin": ["telephone.svg", "#8a3fd1", "#4f1c8a"], "p-bce6b24780/permis": ["route.svg", "#8a3fd1", "#4f1c8a"], "p-bce6b24780/pauline": ["coeur.svg", "#b52a62", "#741642"], "p-bce6b24780/vinted": ["teddy.webp", "#b9532c", "#77300f"], "/documents": ["papier.svg", "#0a63d1", "#0036a8"], "/immo": ["cle.svg", "#0b7894", "#06435a"], "/auto": ["curseurs.svg", "#0a63d1", "#0036a8"], "/reels": ["lecture.svg", "#b52a62", "#741642"], "/bibliotheque": ["loupe.svg", "#0b7894", "#06435a"], "/etude-partenaire": ["ampoule.svg", "#0a63d1", "#0036a8"] };
  function bande(b) {
    var c = Object.keys(BANDES).filter(function (x) { return location.pathname.replace(/\.html$/, "").slice(-x.length) === x; })[0]; if (!c) return;
    c = BANDES[c]; b.classList.add("qk-bande"); b.style.setProperty("--ba", c[1]); b.style.setProperty("--bb", c[2]);
    var i = el("img", "qk-img"); i.alt = ""; i.onerror = function () { i.hidden = true; }; i.src = C.kit.replace(/kit\.js.*$/, "accueil/" + c[0]); b.appendChild(i);
  }
  // Emploi, Boutique, Argent : l'ancienne page détaillée se replie sous les tâches (tout y est, les liens directs l'ouvrent)
  function replier(zone) {
    if (!/^(emploi|boutique|argent)$/.test(C.projet) || document.getElementById("qk-detail") || !$(".qk-premiere", zone)) return;
    var d = el("details", "qk-plus"), n = zone.nextSibling, s; d.id = "qk-detail"; d.appendChild(el("summary", "", { emploi: "CV, candidatures et réseau", boutique: "Stock, prix et fiches des pièces", argent: "Trésorerie en détail" }[C.projet]));
    while (n) { s = n.nextSibling; if (!(n.nodeType === 1 && /^(SCRIPT|STYLE)$/.test(n.tagName))) d.appendChild(n); n = s; }
    zone.parentNode.insertBefore(d, zone.nextSibling);
  }
  // émojis décoratifs en début de texte : retirés partout, fenêtres comprises. Gardés : les signes utiles (✅ ⚠️ ❌ ✓) et tes propres textes.
  var DECO = /^(\s*)(?:(?![✅⚠❌✓✔★▶↗])(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]*)+\s+/u;
  function sansDeco(racine) {
    if (racine.nodeType === 3) racine = racine.parentNode;
    if (!racine || racine.nodeType !== 1) return;
    var w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), n, l = [];
    while ((n = w.nextNode())) if (DECO.test(n.nodeValue)) l.push(n);
    l.forEach(function (x) { if (!x.parentNode.closest("textarea,pre,script,style,option,[contenteditable],.qk-note")) x.nodeValue = x.nodeValue.replace(DECO, "$1"); });
  }
  function veilleDeco() {
    sansDeco(document.body);
    new MutationObserver(function (m) { m.forEach(function (x) { for (var i = 0; i < x.addedNodes.length; i++) sansDeco(x.addedNodes[i]); }); }).observe(document.body, { childList: true, subtree: true });
  }
  function titresNets() { // titres sans émoji, comme l'accueil
    $$("h1,h2,h3,.qk-lab2,.qk-plus>summary", MAIN).forEach(function (h) { var n = h.firstChild; while (n && n.nodeType === 1 && n.firstChild) n = n.firstChild; if (n && n.nodeType === 3) { var v = sansEmo(n.data); if (v !== n.data.replace(/^\s+/, "")) n.data = v; } });
  }
  function nav(main) {
    if (MO) { veilleDeco(); return navMo(main); }
    var b = el("div", "qk-bar"), p = C.projets[C.projet] || {}, mc = String(C.page).indexOf("mc/") === 0;
    if (C.vue === "qg") b.innerHTML = '<span class="qk-jour">' + dateLongue() + "</span>";
    else if (mc && memePage(C.projets.mc.url)) b.innerHTML = '<span class="qk-ici">🐾 Mauvais Cabots</span>';
    else {
      var sous = C.titre && p.url && !memePage(p.url), dest = mc ? C.projets.mc.url : sous ? avecCode(p.url) : C.qg;
      b.innerHTML = '<a class="qk-retour" href="' + dest + '">← ' + esc(mc ? "Accueil" : sous ? p.nom : "QG") + "</a>"
        + '<span class="qk-ici">' + (C.vue === "docs" ? "📄 Mes pages" : C.vue === "auto" ? "⚙️ Ce qui tourne tout seul" : (EMO[C.projet] || "") + " " + esc(sous ? C.titre : p.nom || C.titre || "")) + "</span>";
    }
    b.innerHTML += '<span id="qk-sync" class="qk-sync" title="à jour"></span>';
    main.insertBefore(b, main.firstChild);
  }


  // ---------- 27/11 : cadre du QG v2 sur toutes les pages (barre latérale sur ordinateur, 4 onglets en bas sur téléphone) ----------
  var COUL = { argent: "#f5b544", boutique: "#e0457b", mc: "#ff5a4e", stylisme: "#f2f2f3", emploi: "#a78bfa", sport: "#4fd1a5", po: "#f2a7c3", idees: "#8b8b95", reels: "#ff9f0a", outils: "#5ac8fa", creuser: "#5b5b63" };
  var MCP = [["accueil-55073c9c.html", "◐", "Accueil"], ["plan-argent-68a2bc7d.html", "€", "Argent"], ["messages-da531680.html", "✉", "Messages"], ["avis-3e81b7d4.html", "★", "Avis"],
    ["instagram-f5d0d940.html", "◎", "Instagram"], ["visibilite-20414c5a.html", "↗", "Référencement"], ["partenariats-163bb299.html", "✦", "Partenariats"], ["strategie-071d688b.html", "▦", "Stratégie"]];
  // Chiens & éducation (27/11) : fiches chiens (Drive 02 CHIENS), Dog Intelligence (appli locale du Mac, port 8830), vue client Minerva
  var MCX = [["https://drive.google.com/drive/folders/1V-KmKQtgJhKKXo36rsDgM6tl0IXU9845", "🐕", "Fiches chiens"],
    ["http://localhost:8830/", "🧠", "Dog Intelligence"], ["minerva-rdv-42bb7ac2.html", "🐶", "Minerva · éducation & RDV"], ["chien-minerva-df2e3e1d.html", "🐾", "Minerva · vue client"], ["chiens-semaine-16e78bf5.html", "🐕", "Chiens · cette semaine"], ["chiens-orga-7d416d65.html", "🐕", "Chiens · organisation"]];
  function cadre() {
    $$(".qk-side,.qk-tabs,.qk-bas").forEach(function (x) { x.remove(); });
    if (C.vue === "pilote") return;
    if (MO) { var nb = el("nav", "qk-bas", BAS.replace(/@/g, C.qg)); nb.setAttribute("aria-label", "Navigation"); if (C.projet === "argent") { $("[aria-current]", nb).removeAttribute("aria-current"); $$("a", nb).filter(function (x) { return /Argent/.test(x.textContent); })[0].setAttribute("aria-current", "page"); } else $("[aria-current]", nb).setAttribute("aria-current", "true"); document.body.appendChild(nb); return; }
    var mc = String(C.page).indexOf("mc/") === 0, ici = location.pathname.split("/").pop(), side = el("aside", "qk-side"), tabs = el("nav", "qk-tabs"), h = "", t = "";
    function lien(u, ic, nom, on) { return '<a href="' + u + '"' + (on ? ' class="on"' : "") + "><i>" + ic + "</i>" + esc(nom) + "</a>"; }
    if (mc && /(^#|&)ap=1/.test(location.hash)) {
      lsSet("adrien", 1);
      var rh = location.hash.replace(/(^#|&)ap=1/, "$1").replace(/^#&/, "#").replace(/^#$/, "");
      try { history.replaceState(null, "", location.pathname + location.search + rh); } catch (e) {}
    }
    var base = C.projets.mc.url.replace(/[^\/]*$/, "");
    if (mc && !lsGet("adrien")) {
      var base = C.projets.mc.url.replace(/[^\/]*$/, "");
      h = '<div class="qk-brand"><i>MC</i>Mauvais Cabots</div><nav><div class="qk-sl">Pages</div>';
      MCP.forEach(function (m, n) { h += lien(base + m[0], m[1], m[2], ici === m[0]); if (n < 4) t += lien(base + m[0], m[1], m[2], ici === m[0]); });
      h += '</nav><nav><div class="qk-sl">Chiens & éducation</div>';
      MCX.forEach(function (m) { h += '<a href="' + (m[0].indexOf("http") ? base + m[0] : m[0]) + '"' + (ici === m[0] ? ' class="on"' : "") + (m[0].indexOf("http") ? "" : ' target="_blank" rel="noopener"') + "><i>" + m[1] + "</i>" + esc(m[2]) + "</a>"; });
      h += "</nav>";
    } else {
      var Q = C.qg, docs = C.vue === "docs";
      h = '<div class="qk-brand"><i>AP</i>QG · Adrien</div><nav><div class="qk-sl">Essentiel</div>' + lien(Q, "◐", "Aujourd'hui") + lien(Q + "#sujets", "▦", "Sujets")
        + lien(Q + "#ens", "✦", "Vue d'ensemble") + lien(Q + "#aff", "◎", "Affaires") + lien(Q + "documents.html", "▤", "Mes pages", docs) + lien(Q + "ancien.html", "☰", "Liste & brief", C.vue === "qg") + '</nav><nav><div class="qk-sl">Activités</div>';
      (C.ordre || []).forEach(function (k) { var p = C.projets[k]; if (p) h += '<a href="' + avecCode(p.url) + '"' + (C.projet === k && !docs ? ' class="on"' : "") + '><span class="qk-sq" style="background:' + (COUL[k] || "#888") + '"></span>' + esc(p.nom) + "</a>";
        if (k === "mc" && mc) MCP.concat(MCX).forEach(function (m) { var ext = !m[0].indexOf("http"); h += '<a class="qk-sous' + (ici === m[0] ? " on" : "") + '" href="' + (ext ? m[0] : base + m[0]) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + "><i>" + m[1] + "</i>" + esc(m[2]) + "</a>"; }); });
      h += '</nav><div class="qk-goal"><div class="qk-sl">Objectif 26/11 → 10/12</div><div class="qk-gv"><b class="qk-enc">…</b> <small>/ 3 000 €</small></div><div class="qk-gb"><i></i></div><div class="qk-gr"></div></div>';
      t = lien(Q, "◐", "Aujourd'hui", C.vue === "qg") + lien(Q + "#sujets", "▦", "Sujets", !!C.projet && !docs) + lien(Q + "#ens", "✦", "Ensemble") + lien(Q + "#aff", "◎", "Affaires");
    }
    side.innerHTML = h; tabs.innerHTML = t;
    document.body.appendChild(side); document.body.appendChild(tabs);
    objectif();
  }
  function objectif() {
    if (ETAT.affaires && ETAT.affaires.length) lsSet("affaires", ETAT.affaires);
    var g = $(".qk-goal"), AF = (ETAT.affaires && ETAT.affaires.length ? ETAT.affaires : lsGet("affaires")); if (!g) return; if (!AF) { g.style.display = "none"; return; } g.style.display = "";
    var DEB = "2026-11-26", FIN = "2026-12-10", auj = jour(), tot = AF.filter(function (a) { return a.statut === "encaisse" && String(a.encaisse_le || a.date) >= DEB; })
      .reduce(function (s, a) { return s + (+a.montant || 0); }, 0), jr = Math.max(0, Math.round((new Date(FIN) - new Date(auj)) / 864e5));
    $(".qk-enc", g).textContent = Math.round(tot).toLocaleString("fr-FR") + " €";
    $(".qk-gb i", g).style.width = Math.min(100, tot / 30) + "%";
    $(".qk-gr", g).textContent = tot >= 3000 ? "Objectif atteint" : "Il reste " + Math.round(3000 - tot).toLocaleString("fr-FR") + " € en " + jr + " jours";
  }

  // ---------- fiche complète ----------
  function boutonsTexte(x) {
    var t = x.texte || "", h = "";
    if (x.gmail) h += '<a class="qk-btn plein" target="_blank" rel="noopener" href="https://mail.google.com/mail/?authuser=' + q(C.compte) + "&view=cm&fs=1&to=" + q(x.gmail.to) + "&su=" + q(x.gmail.sujet) + "&body=" + q(t) + '">Ouvrir le mail prêt</a>';
    if (x.mail) h += '<a class="qk-btn plein" href="mailto:' + esc(x.mail.to || "") + "?subject=" + q(x.mail.sujet) + "&body=" + q(t) + '">Ouvrir le mail</a>';
    if (x.wa != null) h += '<a class="qk-btn plein" target="_blank" rel="noopener" href="https://wa.me/' + esc(x.wa) + "?text=" + q(t) + '">WhatsApp</a>';
    if (x.sms != null) h += '<a class="qk-btn plein" href="sms:' + esc(x.sms) + "?&body=" + q(t) + '">SMS</a>';
    if (x.ig) h += '<a class="qk-btn plein" target="_blank" rel="noopener" data-qk-copie="1" href="https://ig.me/m/' + esc(x.ig) + '">Instagram (copie + ouvre)</a>';
    (x.boutons || []).forEach(function (b) { h += '<a class="qk-btn plein" target="_blank" rel="noopener" href="' + esc(b.url) + '">' + esc(b.label) + "</a>"; });
    return h + '<button class="qk-btn" data-qk-copier="1">Copier</button>';
  }
  var CHS = [["fait", "✓ Fait"], ["attente", "⏳ J'attends"], ["bloque", "✋ Bloqué"], ["a_faire", "↺ À faire"], ["congele", "🧊 Au congélateur"]];
  function fiche(t, surQG) {
    var d = el("details", "qk-fiche" + (t.statut === "fait" ? " fait" : ""));
    d.id = "t-" + t.id; d.dataset.id = t.id;
    var p = C.projets[t.projet] || { nom: t.projet };
    var meta = [];
    if (t.statut !== "a_faire") meta.push(NOMS_STATUT[t.statut] || t.statut);
    if (t.echeance) { var rj = MO && t.statut !== "fait" && /^\d{4}-\d\d-\d\d$/.test(t.echeance) ? Math.round((new Date().setHours(12, 0, 0, 0) - new Date(t.echeance + "T12:00")) / 864e5) : 0; meta.push(rj > 0 && rj < 150 ? '<span class="qk-ret">' + (rj === 1 ? "prévu hier" : rj < 60 ? "prévu il y a " + rj + " jours" : "prévu il y a " + Math.round(rj / 30) + " mois") + "</span>" : "pour le " + dateCourte(t.echeance)); }
    if (t.resume) meta.push(esc(t.resume));
    var s = '<summary><input type="checkbox" class="qk-fait"' + (t.statut === "fait" ? " checked" : "") + ' aria-label="Fait">'
      + '<span class="qk-tt"><b>' + esc(t.titre) + "</b>" + (meta.length || surQG ? "<small>" + (surQG ? esc(p.nom) + (meta.length ? " · " : "") : "") + meta.join(" · ") + "</small>" : "") + "</span></summary>";
    d.innerHTML = s + '<div class="qk-corps">' + corpsFiche(t, surQG) + "</div>";
    brancherFiche(d, t);
    if (t.allege) d.addEventListener("toggle", function charge() {
      if (!d.open) return; d.removeEventListener("toggle", charge);
      completer(t, function () { $(".qk-corps", d).innerHTML = corpsFiche(t, surQG); brancherFiche(d, t); });
    });
    return d;
  }
  // ---------- liens automatiques : chaque tâche reçoit les boutons des fichiers/sites dont elle parle ----------
  // [mots repérés dans le titre/résumé/fiche, libellé, adresse]. Ajouter ici toute ressource utile (règle 18/11).
  var GD = "https://drive.google.com/", GS = "https://docs.google.com/spreadsheets/d/";
  var RESSOURCES = [
    [/portfolio|\bbook\b/i, "📕 Portfolio (PDF le plus récent)", GD + "file/d/1H7mGyFB9vnp6jbKg363pa8nZ_oVER3-C/view"],
    [/portfolio|\bbook\b/i, "✏️ Éditeur du portfolio (sur le Mac)", "http://localhost:8802"],
    [/portfolio|\bbook\b|\bCV\b|candidature|Carne Bollente/i, "📁 Drive · Candidatures 2026", GD + "drive/folders/1v-SszfeawtDLcuqmjMg0qFFj0lfPfFhO"],
    [/candidature|Carne Bollente/i, "📊 Suivi des candidatures", GD + "file/d/1dbWuh5iTg94Hmg_JdcmnWBcGZe_S3jc-/view"],
    [/linkedin/i, "💼 LinkedIn", "https://www.linkedin.com/feed/"],
    [/linkedin/i, "📁 Photos des posts LinkedIn", GD + "drive/folders/1_YC72ikTgcWvrFuF17rzT75IRrBEEoSi"],
    [/agences|prospection|relances? .*stylisme|stylisme.*relance|missions? stylisme/i, "📊 Prospection stylisme", GS + "1-m4rSS0O6tYqmuxvG008pg0i6d1dtONySOnaGQAYcJk/edit"],
    [/brouillon|gmail|relance/i, "✉️ Brouillons Gmail", "GMAIL#drafts"],
    [/stock|étiquette|avis prix|ADN\d{3}|inventaire|\bréfs?\b|floor|cuirs?\b|grosses pièces/i, "📊 Suivi ADN (stock, prix)", GS + "1RjJ8-o_KHMBeGc-_9ZjtHtQKCQWPwatBJQgtV6T2iMg/edit"],
    [/Pauline|dépôt/i, "📊 Suivi Adrien & Po", GS + "1M7l-TH8AFx81MViSX--SsDI8_J0-x18-oUSC8iQt22g/edit"],
    [/stories|stickers|photo de profil|posts? .*marque/i, "🎨 DA ADN prête à utiliser", GD + "drive/folders/1YQCJGJlOl3u2b87YvMU3Mc-ZsincdWGW"],
    [/insta(gram)?/i, "📷 Instagram", "https://www.instagram.com/"],
    [/vinted/i, "🛍 Vinted", "https://www.vinted.fr/"],
    [/bijou|médaillon|locket/i, "💍 Page des lockets (dernière fouille)", "https://claude.ai/artifact/CEwCcLRqerWPMYpMEw27H3"],
    [/leboncoin|ikea/i, "📁 Annonces Leboncoin IKEA", GD + "drive/folders/1RImg5WaCBB9Jsoed-bxXubPAnfNOAYAn"],
    [/leboncoin|ikea/i, "📢 Déposer sur Leboncoin", "https://www.leboncoin.fr/deposer-une-annonce"],
    [/urssaf/i, "🏛 URSSAF", "https://www.urssaf.fr/accueil/se-connecter.html"],
    [/\bAPL\b|\bCAF\b/i, "🏛 CAF · mon compte", "https://wwwd.caf.fr/wps/portal/caffr/login"],
    [/france travail|actualisation|\bASS\b/i, "🏛 France Travail", "https://candidat.francetravail.fr/espacepersonnel/"],
    [/ameli|\bCSS\b|complémentaire santé|mutuelle|bilan de santé|prévention/i, "🏥 Mon compte ameli", "https://assure.ameli.fr/"],
    [/soutien psy|\bpsy\b/i, "🧠 Mon soutien psy", "https://monsoutienpsy.ameli.fr/"],
    [/navigo|solidarité transport/i, "🚇 Solidarité Transport", "https://www.iledefrance-mobilites.fr/titres-et-tarifs/tarifs-solidarite"],
    [/\bCPF\b/i, "🎓 Mon compte formation", "https://www.moncompteformation.gouv.fr/"],
    [/NEPH|ANTS|permis de conduire/i, "🚗 ANTS permis", "https://permisdeconduire.ants.gouv.fr/"],
    [/code de la route|test de code|\bcode\b.*score|permis/i, "🚗 En Voiture Simone", "https://www.envoituresimone.com/"],
    [/impôts|déclarer ses revenus|chèque énergie/i, "🏛 impots.gouv", "https://www.impots.gouv.fr/accueil"],
    [/figura(nt|tion)/i, "🎬 Figurants.com", "https://www.figurants.com/"],
    [/droits|aides?\b|mutuelle|FSL|frais bancaires/i, "📂 Mes droits & argent", "https://claude.ai/artifact/H3WJfF6YSGPMtRS21vbPtj"],
    [/supabase/i, "⚙️ Supabase", "https://supabase.com/dashboard"],
    [/cloudflare/i, "⚙️ Cloudflare", "https://dash.cloudflare.com/"],
    [/adrienpons\.com|article|référencement|bing/i, "🌐 adrienpons.com", "https://adrienpons.com/"],
    [/bing/i, "🔎 Bing Webmaster", "https://www.bing.com/webmasters"],
    [/malt/i, "💼 Malt", "https://www.malt.fr/"],
    [/spotify/i, "🎵 Spotify", "https://open.spotify.com/collection/tracks"],
    [/uber one/i, "🚕 Uber One", "https://www.uber.com/fr/fr/u/uber-one/"],
    [/cleanmymac/i, "🔍 Reçu CleanMyMac dans Gmail", "GMAIL#search/CleanMyMac"],
    [/propriétaire|loyer|Tristan/i, "✉️ Brouillons Gmail", "GMAIL#drafts"],
    [/\bMona\b|Marcel/i, "💬 WhatsApp", "https://web.whatsapp.com/"],
    [/posts?\b/i, "📷 Instagram", "https://www.instagram.com/"],
    [/carte de visite|supports imprimés|affiches/i, "📁 Drive · Personal Styling (cartes)", GD + "drive/folders/1ZAToVKmiNwRPLWOt5kexqPLG2Z9ebuvk"],
    [/photos iphone/i, "🖼 Photos iCloud", "https://www.icloud.com/photos/"],
    [/bankin/i, "🏦 Bankin", "https://app.bankin.com/"],
    [/wi-?fi|freebox|\bbox\b/i, "📶 Freebox OS", "http://mafreebox.freebox.fr/"],
    [/coiffeur/i, "✂️ Planity (coiffeurs)", "https://www.planity.com/"],
    [/laverie/i, "🔎 Laveries à vendre (Leboncoin)", "https://www.leboncoin.fr/recherche?category=1&text=laverie"]
  ];
  // 29/12 : mots entiers seulement (« désodorisants » n'est pas ANTS, « café » n'est pas CAF, « installer » n'est pas Insta). \b ne connaît pas les accents.
  var LET = /[0-9A-Za-zÀ-ÖØ-öø-ÿœŒ]/;
  function motEntier(re, txt) {
    var g = new RegExp(re.source, "gi"), m;
    while ((m = g.exec(txt))) {
      var fin = txt.slice(m.index + m[0].length).replace(/^(es|er|s|x|r)(?![0-9A-Za-zÀ-ÖØ-öø-ÿœŒ])/i, "");
      if (!(m.index && LET.test(txt[m.index - 1]) && LET.test(m[0][0])) && !(LET.test(m[0].slice(-1)) && fin && LET.test(fin[0]))) return true;
      g.lastIndex = m.index + 1;
    }
    return false;
  }
  function lienPropre(l) { return typeof l === "string" ? { label: l.replace(/^https?:\/\/(www\.)?/, "").split("/")[0], url: l } : l; }
  function liensAuto(t) {
    var f = t.fiche || {}, morceaux = [t.titre, t.resume, t.note];
    ["mini", "pourquoi", "gain", "deja", "etapes", "materiel"].forEach(function (k) { morceaux = morceaux.concat(liste(f[k])); });
    var txt = morceaux.join(" \n "), vus = {}, res = [];
    liste(f.liens).map(lienPropre).forEach(function (l) { vus[l.url] = 1; });
    function ajoute(label, url) { if (!vus[url]) { vus[url] = 1; res.push({ label: label, url: url }); } }
    RESSOURCES.forEach(function (r) { if (motEntier(r[0], txt)) ajoute(r[1], r[2].replace(/^GMAIL/, "https://mail.google.com/mail/?authuser=" + q(C.compte))); });
    (txt.match(/https?:\/\/[^\s<>"'«»)]+/g) || []).forEach(function (u) {
      u = u.replace(/[.,;:]+$/, ""); var h = u.replace(/^https?:\/\//, "").split("/")[0];
      ajoute((/^(localhost|127\.)/.test(h) ? "💻 " : "🔗 ") + h, u);
    });
    return res;
  }
  function ficheVide(t) { var f = t.fiche || {}; return !["pourquoi", "gain", "deja", "etapes", "materiel", "html", "textes", "liens"].some(function (k) { return f[k] && f[k].length; }); }
  function liste(x) { return x == null || x === "" ? [] : [].concat(x); }
  // ---------- 29/12 : fiche simple (choix d'Adrien) : une phrase, un gros bouton, Fait / Pas maintenant, le reste sous « Plus » ----------
  function ficheMC() { return String(C.page).indexOf("mc/") === 0; }
  function sansHtml(x) { var d = el("div"); d.innerHTML = String(x || "").replace(/</g, "&lt;").replace(/&lt;(\/?(b|i|em|strong|a|br)\b[^>]*)>/gi, " "); return d.textContent.replace(/\s+/g, " ").trim(); }
  function action(t) {
    var f = t.fiche || {}, ok = function (u) { return /^(https?:|mailto:|sms:|tel:|[\w./-]+\.html)/i.test(u || "") && !/^https?:\/\/(localhost|127\.)/.test(u); }, x = liste(f.textes)[0], l;
    if (f.action && ok(f.action.url)) return { label: f.action.label || "Ouvrir", url: f.action.url };
    if (x && typeof x === "object") {
      if (x.wa != null) return { label: "Envoyer sur WhatsApp", url: "https://wa.me/" + x.wa + "?text=" + q(x.texte || "") };
      if (x.sms != null) return { label: "Envoyer le SMS", url: "sms:" + x.sms + "?&body=" + q(x.texte || "") };
      if (x.gmail) return { label: "Ouvrir le mail prêt", url: "https://mail.google.com/mail/?authuser=" + q(C.compte) + "&view=cm&fs=1&to=" + q(x.gmail.to) + "&su=" + q(x.gmail.sujet) + "&body=" + q(x.texte || "") };
      if (x.mail) return { label: "Ouvrir le mail prêt", url: "mailto:" + (x.mail.to || "") + "?subject=" + q(x.mail.sujet) + "&body=" + q(x.texte || "") };
      if (x.ig) return { label: "Copier et ouvrir Instagram", url: "https://ig.me/m/" + x.ig, copie: x.texte || "" };
    }
    l = liste(f.liens).map(lienPropre).filter(function (y) { return y && ok(y.url); })[0];
    // une version mini parle d'autre chose que le lien → pas de gros bouton trompeur
    if (l && f.mini) { var mi = sansHtml(f.mini).toLowerCase(); if (!(sansHtml(l.label).toLowerCase().match(/[0-9a-zà-ÿœ]{4,}/g) || []).some(function (w) { return mi.indexOf(w) >= 0; })) return null; }
    if (l) { var n = sansHtml(l.label).replace(/^[^0-9A-Za-zÀ-ÿ]+/, ""); return { label: /^(ouvrir|voir|faire|chercher|installer|remplir|lire|écrire|choisir|noter|réserver|envoyer|déposer|acheter|appeler|créer|trier|essayer|tester) /i.test(n) && n.length <= 32 ? n : n && n.length <= 24 ? "Ouvrir " + n.replace(/^page /i, "la page ") : "Ouvrir la page", url: l.url }; }
    return null;
  }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  // « Pas maintenant » : demain, lundi prochain, ou congélateur. fiche.pas_avant = l'accueil ne la propose pas avant ce jour.
  function reporter(t, quand) {
    if (t.allege) return completer(t, function () { reporter(t, quand); });
    var f0 = t.fiche || {}, e0 = t.echeance || "", f = {}, ch, d = new Date(); for (var k in f0) f[k] = f0[k];
    if (quand === "gel") { f.congele = true; delete f.pas_avant; ch = { fiche: f }; }
    else {
      d.setDate(d.getDate() + (quand === "demain" ? 1 : (8 - d.getDay()) % 7 || 7)); f.pas_avant = iso(d); ch = { fiche: f };
      if (e0 && String(e0).slice(0, 10) < jour()) ch.echeance = f.pas_avant; // une date encore valable ne bouge jamais
    }
    muet = true; changerTache(t, ch);
    toast(quand === "gel" ? "Gardée au congélateur" : quand === "demain" ? "À demain" : "À lundi", false, { label: "Annuler", fn: function () { var r = { fiche: f0 }; if (ch.echeance) r.echeance = e0; changerTache(t, r); } });
  }
  function corpsSimple(t, surQG) {
    var f = t.fiche || {}, p = C.projets[t.projet] || { nom: t.projet }, a = action(t), et = liste(f.etapes), fait = t.statut === "fait";
    var phrase = sansHtml(f.mini || t.resume || et[0] || ""), page = p.url && surQG ? urlTache(t) : "";
    var c = '<div class="qf">' + (phrase ? '<p class="qf-ph">' + esc(phrase) + "</p>" : "");
    if (a) c += '<a class="qf-go" target="_blank" rel="noopener" href="' + esc(a.url) + '"' + (a.copie ? ' data-qf-copie="' + esc(a.copie) + '"' : "") + ">" + esc(a.label) + "</a>";
    else if (page && !f.mini) c += '<a class="qf-go" href="' + esc(page) + '">Ouvrir la page</a>';
    c += '<div class="qf-duo"><button type="button" class="qf-b" data-s="' + (fait ? "a_faire" : "fait") + '">' + (fait ? "Remettre à faire" : "Fait") + '</button><button type="button" class="qf-b" data-qf-pm aria-expanded="false">Pas maintenant</button></div>'
      + '<div class="qf-pm" hidden><button type="button" data-r="demain">Demain</button><button type="button" data-r="semaine">La semaine prochaine</button><button type="button" data-r="gel">Plus tard, sans date</button></div>';
    var ti = function (x) { return '<p class="qf-t">' + x + "</p>"; }, ul = function (l) { return "<ul>" + l.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul>"; }, r = "";
    if (et.length) r += ti("Étapes") + "<ol>" + et.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ol>";
    if (f.mini && t.resume) r += ti("À savoir") + "<p>" + esc(t.resume) + "</p>";
    if (f.pourquoi) r += ti("Pourquoi") + "<p>" + esc(f.pourquoi) + "</p>";
    if (f.gain) r += ti("Ce que ça rapporte") + "<p>" + esc(f.gain) + "</p>";
    if (liste(f.deja).length) r += ti("Déjà fait") + ul(liste(f.deja));
    if (liste(f.materiel).length) r += ti("Matériel") + ul(liste(f.materiel));
    if (f.html) r += '<div class="qk-html">' + f.html + "</div>";
    liste(f.textes).forEach(function (x) { if (typeof x === "string") x = { texte: x }; r += ti(esc(x.titre || "Texte prêt")) + '<pre class="qk-texte">' + esc(x.texte) + '</pre><div class="qk-acts">' + boutonsTexte(x) + "</div>"; });
    var lk = liste(f.liens).map(lienPropre).concat(liensAuto(t)).map(function (l) { return '<a target="_blank" rel="noopener" href="' + esc(l.url) + '">' + esc(sansHtml(l.label).replace(/^[^0-9A-Za-zÀ-ÿ]+/, "") || l.url) + "</a>"; });
    (t.liens || []).forEach(function (k) { var pp = C.projets[k]; if (pp && k !== t.projet) lk.push('<a href="' + esc(pp.url) + '">Fait avancer : ' + esc(pp.nom) + "</a>"); });
    if (page) lk.push('<a href="' + esc(page) + '">Page ' + esc(p.nom) + "</a>");
    if (lk.length) r += ti("Liens") + '<div class="qf-lk">' + lk.join("") + "</div>";
    r += ti("Note") + '<textarea class="qk-note" aria-label="Note" placeholder="Réponse reçue, payé le… Enregistrée toute seule.">' + esc(t.note) + "</textarea>";
    r += ti("Où ça en est") + '<div class="qf-st" role="group" aria-label="Où ça en est">' + [["attente", "J'attends"], ["bloque", "Bloqué"], t.statut === "a_faire" && !congele(t) ? 0 : congele(t) ? ["congele", "Réveiller"] : ["a_faire", "À faire"]].filter(Boolean).map(function (x) { return '<button type="button" class="qf-b" data-s="' + x[0] + '" aria-pressed="' + (x[0] === t.statut || x[0] === "congele") + '">' + x[1] + "</button>"; }).join("") + "</div>";
    return c + '<details class="qf-plus"><summary>Plus</summary><div class="qf-r">' + r + "</div></details></div>";
  }
  function corpsFiche(t, surQG) {
    if (!ficheMC()) return corpsSimple(t, surQG);
    var f0 = t.fiche || {}, f = {}, p = C.projets[t.projet] || { nom: t.projet };
    for (var k in f0) f[k] = f0[k];
    ["deja", "etapes", "materiel", "textes", "liens"].forEach(function (k) { f[k] = liste(f0[k]); });
    var c = "";
    if (f.mini) c += '<p class="qk-pq qk-mini"><b>Juste ça pour commencer</b> ' + esc(f.mini) + "</p>";
    if (f.pourquoi) c += '<p class="qk-pq"><b>Pourquoi</b> ' + esc(f.pourquoi) + "</p>";
    if (f.gain) c += '<p class="qk-pq"><b>Ce que ça rapporte</b> ' + esc(f.gain) + "</p>";
    if (f.deja && f.deja.length) c += '<p class="qk-st">Déjà fait</p><ul class="qk-mat">' + f.deja.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul>";
    if (f.etapes && f.etapes.length) c += '<ol class="qk-etapes">' + f.etapes.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ol>";
    if (f.materiel && f.materiel.length) c += '<p class="qk-st">Matériel</p><ul class="qk-mat">' + f.materiel.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul>";
    if (f.html) c += '<div class="qk-html">' + f.html + "</div>";
    (f.textes || []).forEach(function (x) { c += (x.titre ? '<p class="qk-st">' + esc(x.titre) + "</p>" : "") + '<pre class="qk-texte">' + esc(x.texte) + '</pre><div class="qk-acts">' + boutonsTexte(x) + "</div>"; });
    var lk = f.liens.concat(liensAuto(t)).map(function (l) { return '<a class="qk-btn" target="_blank" rel="noopener" href="' + esc(l.url) + '">' + esc(l.label) + "</a>"; });
    (t.liens || []).forEach(function (k) { var pp = C.projets[k]; if (pp && k !== t.projet) lk.push('<a class="qk-btn" href="' + pp.url + '">Fait avancer : ' + esc(pp.nom) + " →</a>"); });
    if (String(C.page).indexOf("mc/")) lk.unshift('<a class="qk-btn plein" target="_blank" rel="noopener" href="' + esc(urlClaude(t)) + '" data-app="' + esc(appClaude(t)) + '">🤝 Faire avec Claude</a>');
    if (surQG && p.url) lk.push('<a class="qk-btn" href="' + urlTache(t) + '">' + (EMO[t.projet] || "") + " Page " + esc(p.nom) + " →</a>");
    if (lk.length) c += '<div class="qk-acts">' + lk.join("") + "</div>";
    if (!c) c = p.url ? '<div class="qk-acts"><a class="qk-btn plein" href="' + urlTache(t) + '">Ouvrir le mode d\'emploi →</a></div>' : '<p class="qk-vide">Pas de mode d\'emploi pour celle-ci. Fais-la à ta façon.</p>';
    c += '<div class="qk-suivi"><div class="qk-chs">' + CHS.map(function (x) { return '<button type="button" data-s="' + x[0] + '"' + (x[0] === t.statut || x[0] === "congele" && congele(t) ? ' class="on"' : "") + ">" + x[1] + "</button>"; }).join("") + "</div>"
      + '<textarea class="qk-note" placeholder="Une note ? (réponse reçue, payé le…). Enregistrée toute seule.">' + esc(t.note) + "</textarea></div>";
    return c;
  }
  function brancherFiche(d, t, apres) {
    var cb = $(".qk-fait", d); if (cb) { cb.onclick = function (e) { e.stopPropagation(); };
      cb.onchange = function () { changerTache(t, { statut: cb.checked ? "fait" : "a_faire" }); if (cb.checked) bravoPetit(); }; }
    $$(".qk-chs button, .qf-b[data-s]", d).forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault(); var s = b.dataset.s;
        if (apres) { apres(s); return; }
        appliquer(t, s);
      };
    });
    var pm = $("[data-qf-pm]", d), pz = $(".qf-pm", d);
    if (pm) pm.onclick = function (e) { e.preventDefault(); pz.hidden = !pz.hidden; pm.setAttribute("aria-expanded", !pz.hidden); };
    if (pz) $$("button", pz).forEach(function (b) { b.onclick = function (e) { e.preventDefault(); if (apres) fermer(); reporter(t, b.dataset.r); }; });
    var pl = $(".qf-plus", d); if (pl) pl.addEventListener("toggle", function (e) { e.stopPropagation(); $("summary", pl).textContent = pl.open ? "Moins" : "Plus"; });
    var go = $("[data-qf-copie]", d); if (go) go.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(go.dataset.qfCopie); };
    var no = $(".qk-note", d), tm;
    var envoiNote = function () { clearTimeout(tm); if (no.value === (t.note || "")) { toast("Enregistré ✓"); return; } t.note = no.value; majLocale(t); envoyer({ action: "tache", tache: { id: t.id, note: no.value }, par: "page " + C.page }); };
    if (no) { no.oninput = function () { clearTimeout(tm); tm = setTimeout(envoiNote, 1500); }; no.onblur = envoiNote; }
  }

  // ---------- copier / boutons d'action (délégation) ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-qk-copier],[data-qk-copie]"); if (!b) return;
    var pre = b.closest(".qk-acts") && b.closest(".qk-acts").previousElementSibling;
    if (!pre || !pre.classList.contains("qk-texte")) return;
    navigator.clipboard && navigator.clipboard.writeText(pre.innerText);
    if (b.hasAttribute("data-qk-copier")) { b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = "Copier"; }, 1500); }
  });

  var TYPES = { doc: "Doc", sheet: "Tableur", form: "Formulaire", presentation: "Diapos", page: "Page", outil: "Outil" };
  function ligneDoc(d) {
    return '<a class="qk-doc" href="' + esc(avecCode(d.url)) + '" target="_blank" rel="noopener"><span class="qk-type t-' + esc(d.type) + '">' + (TYPES[d.type] || "Lien") + "</span>"
      + '<span class="qk-dt"><b>' + esc(d.titre) + "</b><small>" + [d.note, d.dossier, d.date ? dateCourte(String(d.date).slice(0, 10)) : ""].filter(Boolean).map(esc).join(" · ") + "</small></span></a>";
  }
  function blocDocs(liste, titre, max, lienTout) {
    var b = el("section", "qk-sec qk-docsbloc");
    var vus = max ? liste.slice(0, max) : liste;
    b.innerHTML = "<h2>" + titre + " <small>" + liste.length + "</small></h2>" + vus.map(ligneDoc).join("")
      + (max && liste.length > max ? '<a class="qk-btn" href="' + lienTout + '">Tout voir (' + liste.length + ")</a>" : "");
    return b;
  }
  function vueDocs(zone) {
    var D = DOCS || [], q0 = (zone.querySelector("#qk-cherche") || {}).value || "";
    zone.innerHTML = '<input id="qk-cherche" class="qk-cherche" type="search" placeholder="Chercher un document, une page, un outil…">';
    var champ = $("#qk-cherche", zone); champ.value = q0;
    var res = el("div"); zone.appendChild(res);
    function dessiner() {
      var q = champ.value.trim().toLowerCase(), f = function (d) { return !q || (d.titre + " " + (d.dossier || "") + " " + (d.note || "")).toLowerCase().indexOf(q) >= 0; };
      res.innerHTML = "";
      if (!DOCS) { res.appendChild(el("p", "qk-vide", "Chargement de tes documents…")); return; }
      var web = function (d) { return d.type === "page" || d.type === "outil"; };
      ["qg"].concat(C.ordre, ["autres"]).forEach(function (k) {
        var l = D.filter(function (d) { return d.projet === k && web(d) && f(d); }); if (!l.length) return;
        var nom = k === "qg" ? "QG et organisation" : k === "autres" ? "Autres" : C.projets[k].nom;
        var b = blocDocs(l, nom); b.id = "p-" + k; res.appendChild(b);
      });
      var gd = D.filter(function (d) { return !web(d) && d.projet !== "archive" && f(d); });
      if (!res.children.length) res.appendChild(el("p", "qk-vide", "Aucune page ne correspond."));
      if (gd.length) { var dg = el("details", "qk-archives", "<summary>Vieux fichiers Google (Docs, Sheets) · " + gd.length + "</summary>" + gd.map(ligneDoc).join("")); if (q) dg.open = true; res.appendChild(dg); }
      var ar = D.filter(function (d) { return d.projet === "archive" && f(d); });
      if (ar.length) { var de = el("details", "qk-archives", "<summary>Anciennes versions et archives (" + ar.length + ")</summary>" + ar.map(ligneDoc).join("")); if (q) de.open = true; res.appendChild(de); }
    }
    champ.oninput = dessiner; dessiner();
  }
  // ---------- petites joies : un retour immédiat quand une chose est faite ----------
  var BRAVO = ["Bien joué.", "Une de moins.", "C'est fait. Respire.", "Bravo.", "Joli.", "C'est derrière toi."];
  function bravoMot() { return BRAVO[Math.floor(Math.random() * BRAVO.length)]; }
  function vibre() { try { navigator.vibrate && navigator.vibrate(25); } catch (e) {} }
  function bravoPetit() { vibre(); toast("✓ " + bravoMot()); }
  function sansBalises(s) { var d = document.createElement("div"); d.innerHTML = s; return d.textContent || ""; }
  function couper(s, n) { s = String(s || "").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }

  // ---------- feuille : un panneau qui monte du bas (fiche, idée, projets, choix) ----------
  var OV = null, AVANT = null;
  function feuille(contenu, apres) {
    fermer(); AVANT = document.activeElement;
    OV = el("div", "qk-ov"); OV.innerHTML = '<div class="qk-pn" role="dialog" aria-modal="true"><button class="qk-x" aria-label="Fermer">✕</button><div class="qk-pc"></div></div>';
    var pc = $(".qk-pc", OV); if (typeof contenu === "string") pc.innerHTML = contenu; else pc.appendChild(contenu);
    OV.onclick = function (e) { if (e.target === OV) fermer(); }; $(".qk-x", OV).onclick = fermer;
    document.body.appendChild(OV); document.documentElement.classList.add("qk-bloque");
    var h3 = $("h3", pc), pn = $(".qk-pn", OV); if (h3) { h3.id = "qk-pn-titre"; pn.setAttribute("aria-labelledby", h3.id); } // 29/12 : nom et focus du panneau
    pn.tabIndex = -1; pn.style.outline = "none"; pn.focus({ preventScroll: true });
    requestAnimationFrame(function () { if (OV) OV.classList.add("on"); });
    if (apres) apres(pc);
    return pc;
  }
  function fermer() {
    if (!OV) return; OV.remove(); OV = null; if (AVANT && AVANT.isConnected && AVANT.focus) AVANT.focus({ preventScroll: true }); AVANT = null; document.documentElement.classList.remove("qk-bloque");
    if (C && C.vue === "qg" && /^#t-/.test(location.hash)) try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });

  // ---------- vue QG : un écran calme, une seule chose à la fois ----------
  // 10/11 (réponses d'Adrien) : bloque pour démarrer, choisir, et sur les sujets stressants.
  // → on demande l'énergie du jour, on montre UN petit geste (fiche.mini), un minuteur de 15 min, l'aide de Claude,
  //   et un congélateur (fiche.congele) pour que le stock ne pèse plus.
  var FETE = 0, DUREE = 15 * 60e3;
  var ENERGIES = [["forme", "🔋", "En forme"], ["moyen", "🙂", "Moyen"], ["plat", "🪫", "À plat"]];
  var OK_ENERGIE = { plat: ["facile"], moyen: ["facile", "moyen"], forme: ["facile", "moyen", "dur"] };
  function congele(t) { return !!(t.fiche && t.fiche.congele); }
  function ouverte(t) { return t.statut === "a_faire" || t.statut === "en_cours"; }
  function vivante(t) { return ouverte(t) && !congele(t); }
  function effort(t) { return (t.fiche && t.fiche.effort) || "moyen"; }
  function stressant(t) { return t.projet === "argent" || !!(t.fiche && t.fiche.stress); }
  function tri(a, b) { return (b.statut === "en_cours") - (a.statut === "en_cours") || a.priorite - b.priorite || String(a.echeance || "9").localeCompare(String(b.echeance || "9")); }
  function pourAuj(t, auj) { return t.aujourdhui || (t.echeance && t.echeance <= auj); }
  function miniPas(t) { var f = t.fiche || {}; return f.mini ? { lab: "Juste ça", txt: f.mini } : liste(f.etapes)[0] ? { lab: "Pour commencer", txt: sansBalises(liste(f.etapes)[0]) } : null; }
  function choix() {
    var auj = jour(), T = ETAT.taches, passe = lsGet("passe_" + auj) || [], pris = lsGet("choix_" + auj), en = lsGet("energie_" + auj);
    var ok = OK_ENERGIE[en] || OK_ENERGIE.forme;
    var libre = function (t) { return vivante(t) && passe.indexOf(t.id) < 0; };
    var va = function (t) { return ok.indexOf(effort(t)) >= 0; };
    var tous = T.filter(libre);
    var r = { passe: passe, t: null, mode: "", energie: en,
      dj: tous.filter(function (t) { return va(t) && pourAuj(t, auj); }).sort(tri),
      autres: tous.filter(function (t) { return va(t) && !pourAuj(t, auj); }).sort(tri),
      trop: tous.filter(function (t) { return !va(t); }).length,
      faits: T.filter(function (t) { return t.statut === "fait" && String(t.maj).slice(0, 10) === auj && !/^test/.test(t.id); }) };
    var pt = pris && T.filter(function (t) { return t.id === pris && ouverte(t); })[0];
    var bj = briefDuJour(), b1 = bj && bj.n1 && T.filter(function (t) { return t.id === bj.n1 && vivante(t); })[0];
    if (pt) { r.t = pt; r.mode = "Ton choix"; }
    else if (b1 && passe.indexOf(b1.id) < 0) { r.t = b1; r.mode = "Ce matin"; }
    else if (r.dj.length) { r.t = r.dj[0]; r.mode = "Pour aujourd'hui"; }
    else if (r.faits.length && !lsGet("encore_" + auj)) r.mode = "fini";
    else if (r.autres.length) { r.t = r.autres[0]; r.mode = "Si tu as l'énergie"; }
    else r.mode = r.trop ? "repos" : passe.length ? "passe" : "rien";
    return r;
  }
  function vueQG(zone) {
    if (Date.now() < FETE) return;
    var auj = jour(), m = lsGet("minuteur"), tm = m && ETAT.taches.filter(function (t) { return t.id === m.id && ouverte(t); })[0];
    if (m && !tm && premier) { lsSet("minuteur", null); m = null; }
    zone.innerHTML = "";
    if (tm) { zone.appendChild(heroMinuteur(tm, m)); gestes(zone, choix()); return; }
    if (!lsGet("energie_" + auj)) { zone.appendChild(heroEnergie()); gestes(zone, null); return; }
    if (!premier && !ETAT.taches.length) { zone.appendChild(el("section", "qk-hero calme", '<div class="qk-emo">☕</div><h1 class="qk-quoi">Je regarde…</h1>')); return; }
    var r = choix(), hero = el("section", "qk-hero"), en = ENERGIES.filter(function (e) { return e[0] === r.energie; })[0];
    var bEn = en ? '<button class="qk-enb" title="Changer mon énergie">' + en[1] + "</button>" : "";
    if (r.t) {
      var t = r.t, p = C.projets[t.projet] || { nom: t.projet }, mp = miniPas(t), aide = mp ? mp.txt : t.resume || (t.fiche || {}).pourquoi || "";
      hero.innerHTML = '<p class="qk-kick"><span>' + (EMO[t.projet] || "•") + "</span>" + esc(p.nom) + " · " + esc(r.mode) + bEn + "</p>"
        + '<h1 class="qk-quoi">' + esc(t.titre) + "</h1>"
        + (aide ? '<p class="qk-pas">' + (mp ? "<b>" + mp.lab + "</b>" : "") + esc(couper(aide, 160)) + "</p>" : "")
        + (stressant(t) ? '<p class="qk-rassure">Ça stresse, c\'est normal. Tu n\'as que ce petit geste à faire.</p>' : "")
        + '<button class="qk-go">▶ Je commence · 15 min</button>'
        + '<div class="qk-2"><button class="qk-ok">✓ Fait</button><button class="qk-voir">Comment faire</button><button class="qk-passe">Plus tard</button></div>';
      $(".qk-go", hero).onclick = function () { lsSet("minuteur", { id: t.id, debut: Date.now() }); vibre(); rendre(); };
      $(".qk-ok", hero).onclick = function () { faire(t, hero); };
      $(".qk-voir", hero).onclick = function () { if (ficheVide(t) && p.url) location.href = urlTache(t); else feuilleFiche(t); };
      $(".qk-passe", hero).onclick = function () { passer(t, hero); };
    } else {
      var n = r.faits.length, msg = {
        fini: ["🌿", "C'est bon pour aujourd'hui.", n + " chose" + (n > 1 ? "s faites" : " faite") + ". Le reste peut attendre."],
        repos: ["🪫", "Rien de léger en ce moment.", "Alors repos. Se reposer, c'est aussi avancer."],
        passe: ["☁️", "Tout est mis de côté.", "C'est ok. Reviens quand tu veux."],
        rien: ["🌿", "Rien à faire.", "Profite. Si une idée arrive, note-la en dessous."] }[r.mode];
      hero.className += " calme";
      hero.innerHTML = (bEn ? '<p class="qk-kick qk-kd">' + bEn + "</p>" : "") + '<div class="qk-emo">' + msg[0] + '</div><h1 class="qk-quoi">' + msg[1] + '</h1><p class="qk-pas">' + msg[2] + "</p>"
        + (r.mode === "fini" && (r.autres.length || r.dj.length) ? '<button class="qk-go qk-encore">Une de plus ?</button>' : "")
        + (r.mode === "repos" ? '<button class="qk-go qk-quand">Montre-moi quand même</button>' : "")
        + (r.mode === "passe" ? '<button class="qk-go qk-revoir">Revoir ce que j\'ai mis de côté</button>' : "");
      var e1 = $(".qk-encore", hero); if (e1) e1.onclick = function () { lsSet("encore_" + jour(), true); rendre(); };
      var e2 = $(".qk-revoir", hero); if (e2) e2.onclick = function () { lsSet("passe_" + jour(), []); rendre(); };
      var e3 = $(".qk-quand", hero); if (e3) e3.onclick = function () { lsSet("energie_" + jour(), "forme"); rendre(); };
    }
    var be = $(".qk-enb", hero); if (be) be.onclick = function () { lsSet("energie_" + jour(), null); rendre(); };
    zone.appendChild(hero);
    gestes(zone, r);
  }
  function heroEnergie() {
    var h = el("section", "qk-hero calme");
    h.innerHTML = '<h1 class="qk-quoi">Comment tu te sens ?</h1><p class="qk-pas">Je te propose une chose qui va avec.</p><div class="qk-en">'
      + ENERGIES.map(function (e) { return '<button data-e="' + e[0] + '"><span>' + e[1] + "</span>" + e[2] + "</button>"; }).join("") + "</div>";
    $$("[data-e]", h).forEach(function (b) { b.onclick = function () { lsSet("energie_" + jour(), b.dataset.e); vibre(); rendre(); }; });
    return h;
  }
  function gestes(zone, r) {
    var mins = lsGet("minutes_" + jour()) || 0, nf = r ? r.faits.length : 0, bits = [];
    if (nf) bits.push("<i>" + r.faits.slice(0, 10).map(function () { return "●"; }).join("") + "</i> " + nf + " faite" + (nf > 1 ? "s" : ""));
    if (mins >= 1) bits.push("⏱ " + Math.round(mins) + " min");
    if (bits.length) zone.appendChild(el("p", "qk-faits", bits.join(" · ") + " aujourd'hui"));
    if (r && r.t && r.dj.length + r.autres.length > 1) { var cb = el("button", "qk-lienbtn", "Choisir moi-même"); cb.onclick = feuilleChoix; zone.appendChild(cb); }
    blocMatin(zone, r);
    blocNews(zone);
    var g = el("div", "qk-gestes");
    g.innerHTML = '<button data-g="tete"><span>💭</span>Noter une idée</button><button data-g="projets"><span>🗂</span>Mes projets</button>'
      + '<a href="' + C.qg + 'documents.html"><span>📄</span>Documents</a>';
    $('[data-g="tete"]', g).onclick = feuilleTete; $('[data-g="projets"]', g).onclick = feuilleProjets;
    zone.appendChild(g);
    zone.appendChild(el("a", "qk-lienbtn qk-auto-lien", "⚙️ Ce qui tourne tout seul")).href = C.qg + "auto.html";
    var seul = navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !seul && !lsGet("pwa_vu")) {
      var ins = el("div", "qk-install", '<span>📲</span><p>Mets le QG sur ton écran d\'accueil : touche <b>Partager</b> puis <b>Sur l\'écran d\'accueil</b>. Tu tapes le code une dernière fois.</p><button aria-label="Fermer">✕</button>');
      $("button", ins).onclick = function () { lsSet("pwa_vu", true); ins.remove(); };
      zone.appendChild(ins);
    }
  }
  // ---------- « Ce matin » : le Brief de 7 h (gardé par le relais des notifs) + l'agenda du jour ----------
  // Docs complets mis à jour par la routine (les anciennes pages TeKrzqy…/R78HQ… lisaient une base plus remplie depuis le 17/11).
  var PAGE_POL = "https://claude.ai/artifact/TQryMHFS8xNt9HMvPbxUrq", PAGE_MODE = "https://claude.ai/artifact/5pQkgmRd4gByPGyScGEBVp";
  function lireBrief(v) {
    try { var b = JSON.parse(v); (b.notifs || []).forEach(function (n) { var m = String(n.click || "").match(/#t-([^&#]+)$/); if (m && !b.n1) b.n1 = decodeURIComponent(m[1]); }); return b; } catch (e) { return null; }
  }
  function briefDuJour() { var v = ETAT.etat && ETAT.etat["brief/" + jour()]; return v ? lireBrief(v) : null; }
  function dernierBrief() {
    var k = Object.keys(ETAT.etat || {}).filter(function (x) { return /^brief\/\d{4}-\d\d-\d\d$/.test(x); }).sort().pop();
    return k ? { jour: k.slice(6), b: lireBrief(ETAT.etat[k]) } : null;
  }
  function heureFr(h) { return String(h || "").replace(/^0?(\d+):(\d\d)$/, function (_, a, b) { return a + " h" + (b === "00" ? "" : " " + b); }); }
  function blocMatin(zone, r) {
    var b = briefDuJour(), tout = ETAT.agenda || [], ag = tout.slice(0, 6);
    if (!b && !ag.length) return;
    var s = el("section", "qk-matin"), h = '<p class="qk-ma-k"><span>Ce matin</span>' + (b && b.heure ? "brief reçu à " + heureFr(b.heure) : "") + "</p>";
    (b ? b.notifs || [] : []).forEach(function (n) {
      var tt = String(n.title || ""), msg = esc(String(n.message || "").replace(/\s*\n\s*/g, " · "));
      if (/^🎯/.test(tt)) {
        var t1 = b.n1 && ETAT.taches.filter(function (t) { return t.id === b.n1; })[0];
        if (!t1 || (r && r.t && r.t.id === t1.id)) return;
        h += '<a class="qk-news qk-n1' + (t1.statut === "fait" ? " fait" : "") + '" href="#t-' + esc(t1.id) + '"><span class="qk-news-k">🎯 Ta n°1 du jour</span><b>'
          + (t1.statut === "fait" ? "✓ " : "") + esc(t1.titre) + "</b></a>";
        return;
      }
      var pol = /^🇫🇷/.test(tt), mode = /^👗/.test(tt); if (!pol && !mode) return;
      if (fluxNews()) return; // depuis le 01/12 : les news viennent des flux RSS (bloc « 📰 Les news »)
      var doc = (pol ? PAGE_POL : PAGE_MODE), act = (n.actions || []).filter(function (a) { return /claude\.ai\/artifact\//.test(a.url || ""); })[0];
      if (act && !/TeKrzqy1jcA9y7VxLuzQM1|R78HQZcP7fUyvSZ2byt8vV/.test(act.url)) doc = act.url;
      var src = /^https?:/.test(n.click || "") ? n.click : "", titres = (n.titres || []).filter(function (x) { return x && x.t; }).slice(0, 6);
      h += '<div class="qk-news"><span class="qk-news-k">' + (pol ? "🇫🇷 Politique" : "👗 Mode") + '</span><b>' + esc(tt.replace(/^\S+\s*/, "")) + "</b><p>" + msg + "</p>"
        + (titres.length > 1 ? '<ul class="qk-news-t">' + titres.map(function (x) {
            return "<li>" + (/^https?:/.test(x.url || "") ? '<a target="_blank" rel="noopener" href="' + esc(x.url) + '">' + esc(x.t) + "</a>" : esc(x.t)) + "</li>";
          }).join("") + "</ul>" : "")
        + '<span class="qk-news-ls"><a class="qk-news-l" target="_blank" rel="noopener" href="' + esc(doc) + '">Lire le brief complet →</a>'
        + (src ? '<a class="qk-news-l qk-news-src" target="_blank" rel="noopener" href="' + esc(src) + '">L\'article</a>' : "") + "</span></div>";
    });
    if (ag.length) h += '<div class="qk-ma-ag"><p class="qk-news-k">📅 Ta journée</p>' + ag.map(function (e) {
      return '<div class="qk-ma-l"><span class="qk-ma-h">' + (e.h ? heureFr(e.h) : "Journée") + '</span><span class="qk-ma-t">' + esc(e.titre)
        + (e.ou ? "<small>" + esc(couper(e.ou, 42)) + "</small>" : "") + "</span></div>";
    }).join("") + (tout.length > ag.length ? '<p class="qk-ma-plus">+ ' + (tout.length - ag.length) + " autre" + (tout.length - ag.length > 1 ? "s" : "") + " dans ton agenda</p>" : "") + "</div>";
    s.innerHTML = h; zone.appendChild(s);
  }

  // ---------- « 📰 Les news » (01/12) : politique, mode, IA lus dans les flux RSS par qg/News.js toutes les 2 h ----------
  // + « news/ia_note » (ce que les nouveautés IA changent pour Adrien) et « news/outils » (outils à tester), écrits par la veille du lundi.
  function jsonEtat(k) { try { var v = ETAT.etat && ETAT.etat[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function fluxNews() { var f = jsonEtat("news/flux"); return f && f.rub ? f : null; }
  function ilYa(d) {
    if (!d) return ""; var m = Math.round((Date.now() - d) / 60000);
    return m < 60 ? "il y a " + Math.max(m, 1) + " min" : m < 1440 ? "il y a " + Math.round(m / 60) + " h" : m < 2880 ? "hier" : "il y a " + Math.round(m / 1440) + " j";
  }
  var RUBS = [["pol", "🇫🇷 Politique"], ["mode", "👗 Mode"], ["ia", "🤖 IA"], ["outils", "🧪 À tester"]];
  function blocNews(zone) {
    var f = fluxNews(); if (!f) return;
    var note = jsonEtat("news/ia_note"), outils = jsonEtat("news/outils");
    var s = el("section", "qk-matin qk-nw"), cur = lsGet("news_onglet") || "pol", tout = false;
    function dessine() {
      var aOutils = outils && outils.items && outils.items.length;
      if (cur === "outils" && !aOutils) cur = "pol";
      var h = '<p class="qk-ma-k"><span>📰 Les news</span>mis à jour ' + ilYa(new Date(f.maj).getTime()) + '</p><div class="qk-nw-tabs">'
        + RUBS.filter(function (r) { return r[0] !== "outils" || aOutils; })
          .map(function (r) { return '<button data-r="' + r[0] + '"' + (r[0] === cur ? ' class="on"' : "") + ">" + r[1] + "</button>"; }).join("") + '</div><div class="qk-news">';
      if (cur === "outils") {
        h += '<span class="qk-news-k">Repérés par la veille du ' + esc(outils.date || "") + '</span><ul class="qk-news-t">' + outils.items.map(function (o) {
          return '<li><a target="_blank" rel="noopener" href="' + esc(o.url) + '"><b class="qk-nw-o">' + esc(o.nom) + "</b></a>" + esc(o.pourquoi || "")
            + (o.tache ? ' <a class="qk-nw-src" href="#t-' + esc(o.tache) + '">→ la tâche</a>' : "") + "</li>";
        }).join("") + "</ul>";
      } else {
        if (cur === "ia" && note && note.texte) h += '<div class="qk-nw-note"><span class="qk-news-k">Ce que ça change pour toi · ' + esc(note.date || "") + "</span><p>" + esc(note.texte) + "</p></div>";
        var l = (f.rub[cur] || []).slice(0, tout ? 10 : 5);
        h += '<ul class="qk-news-t">' + l.map(function (x) {
          return '<li><a target="_blank" rel="noopener" href="' + esc(x.url) + '">' + esc(x.t) + '</a><small class="qk-nw-src">' + esc([x.s, ilYa(x.d)].filter(Boolean).join(" · ")) + "</small></li>";
        }).join("") + "</ul>";
        if (!tout && (f.rub[cur] || []).length > 5) h += '<button class="qk-lienbtn qk-nw-plus">Voir plus</button>';
      }
      s.innerHTML = h + "</div>";
      s.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { cur = b.dataset.r; tout = false; lsSet("news_onglet", cur); dessine(); }; });
      var p = s.querySelector(".qk-nw-plus"); if (p) p.onclick = function () { tout = true; dessine(); };
    }
    dessine(); zone.appendChild(s);
  }

  // ---------- « Ce qui tourne tout seul » : toutes les automatisations, au même endroit ----------
  // [quand, emoji, nom, ce que ça fait, où ça arrive, "on" | "off"]. À tenir à jour quand une automatisation change.
  var AUTOS = [
    ["En continu", [
      ["toujours allumé", "✏️", "Éditeur du portfolio", "Démarre avec le Mac et redémarre tout seul s'il s'arrête : le bouton « Éditeur du portfolio » des tâches ouvre toujours http://localhost:8802 (sur le Mac seulement). Lanceur : com.adn.portfolio-editeur.", "💻 localhost:8802", "on"],
      ["toutes les 3 min", "🏠", "Agent immobilier", "Cherche sur Bien'ici, Geolocaux, Paris Commerces, In'li, Point de Vente, RIVP, Foncia, Laforêt, Orpi et lit tes alertes Leboncoin/PAP. Si le Mac dort, Google prend le relais toutes les 2 h. Achat Paris et Marseille pour Pauline, sans alerte. Carte des quartiers sur la page. Recherches : local boutique (3e surtout, puis 4e, 1er, 2e, 10e), local crèche Mauvais Cabots (1er-4e, 9e-12e, 18e-20e, atypique, près d'un parc), appart plus tard (mêmes zones + proche banlieue nord/est). Note chaque annonce sur 10. Les mails d'alerte sont rangés dans Gmail (Immo/Boutique, Immo/Crèche, Immo/Appart), jamais dans la boîte de réception. Tourne sur le Mac (immo-agent/).", "📲 1 résumé max par demi-journée et par recherche, seulement ≥ 8/10 (rien pour l'appart)", "on"],
      ["chaque jour dès 10 h", "⏸", "Projets en plan", "Si un sujet (Argent, MC, ADN, Emploi, Styling, Sport) n'a pas bougé depuis 7 jours, tu reçois une notif avec la prochaine étape. Chaque projet au plus une fois par semaine. Script Google du QG (qg/Suivi.js) ; la notif part du Mac à son réveil.", "☁️ + 💻", "on"],
      ["dimanche dès 18 h", "🗓", "Bilan de la semaine", "Un mail « Ta semaine » : ce que tu as coché par sujet, ce qui est en retard, les projets à reprendre et la suite de chacun. Marche même Mac éteint (qg/Suivi.js).", "☁️ Toujours", "on"],
      ["toutes les 30 min", "✳︎", "Sessions Claude → QG", "La liste de tes sessions Claude Code rangées dans un groupe arrive dans le QG (Pages › Sessions Claude, et dans chaque sujet), avec un lien qui ouvre la session sur le Mac. Tourne sur le Mac (systeme-prive/sessions_qg.py, lanceur com.adn.sessions-qg).", "💻 Mac allumé", "on"],
      ["en quelques secondes", "🔁", "Rappels ↔ QG", "Chaque nouveau rappel, dans TOUTES tes listes (Rappels, Stylisme, ADN, Mauvais Cabots, Santé & Perso, Motivation, Divers), est rangé dans le bon sujet du QG ; les doublons sont reliés au lieu d'être recréés. (iPhone, Siri, Mac) arrive dans le QG avec sa date : s'il commence par « MC · », « Argent · », « Po · »… (raccourci « Note QG ») il va direct dans ce projet, sinon dans « 🎙 À trier ». Tu coches d'un côté, ça se coche de l'autre. Rien n'est jamais supprimé. Les rappels répétés (code de la route) gardent la même tâche. Tourne sur le Mac (systeme-prive/rappels_sync.py, lanceur com.adn.rappels-sync).", "💻 Mac allumé", "on"],
      ["toutes les 10 min", "🚗", "Code : défis de Po", "Quand Po lance un défi ou un duel dans l'appli Code, tu reçois une notif qui ouvre l'appli. Lit la petite base du duo (Apps Script à part, code-route/duo), rien d'autre. Les 3 rappels du code (8 h 45, 12 h 30, 19 h 15) partent aussi du Mac (relais-notifs/rappel_code.py). Lanceurs com.adn.duo-code et com.adn.rappel-code.", "📲 1 notif par défi · 💻 Mac allumé", "on"]]],
    ["Toutes les 2 h", [
      ["toutes les 2 h", "📰", "Les news", "Politique (Le Monde, franceinfo, Libération), mode (Vogue, M le Monde, WWD, Highsnobiety, Google Actualités) et IA (nouvelles versions de Claude Code, OpenAI, Google Actualités sur Claude et ChatGPT). Le script du QG lit directement les journaux : ni Claude ni le Mac, donc ça ne tombe pas en panne et ça ne coûte rien.", "QG « 📰 Les news »", "on"]]],
    ["Chaque matin", [
      ["7 h 50", "🧥", "Veille vintage", "Lit les ventes mode terminées d'Auctionet (vrais prix, nombre d'enchérisseurs) et tes Finds, calcule ce qui se vend le mieux et repère les lots encore sous le prix habituel. Vers 8 h 30, une session Claude analyse les grandes plateformes et t\'envoie une notification. Mac éteint : rattrapé au réveil. Lanceur : com.adn.veille-vintage.", "QG › Vintage", "on"],
      ["7 h", "☀️", "Brief du matin", "Lit ta liste du QG, ton agenda et tes mails, puis choisit ta tâche n°1. Prépare aussi la news politique et la news mode du jour.", "📲 3 notifs · QG « Ce matin »", "on", "brief"],
      ["7 h", "📡", "Relais des notifs", "Envoie les 3 notifs du brief sur ton iPhone, puis les range ici, en haut du QG.", "📲 Notif", "on"],
      ["9 h", "🌸", "Cycle de Po", "À partir des dates notées dans la carte « Cycle » du QG : prévient 5 jours avant ses règles (phase plus sensible), la veille, puis demande « Ça a commencé ? » le jour prévu (tous les 2 jours si ça tarde). Rappelle aussi ses dates clés (anniversaire 11/01, premier date 7/05, Saint-Valentin, Noël) 2 semaines avant et la veille.", "📲 Notif (seulement ces jours-là)", "on"]]],
    ["Chaque soir", [
      ["21 h", "🌙", "Bilan du soir", "Du dimanche au jeudi : ce qui a avancé, ce qui a coincé, ta priorité de demain. Ta réponse est rangée dans ton Journal. Range aussi les mails « Lecture ».", "✉️ Mail", "on"]]],
    ["Chaque lundi", [
      ["8 h 30", "🐾", "Nouveaux clients Mauvais Cabots", "Regarde qui a rempli le formulaire cette semaine et propose des créneaux pour la rencontre.", "✉️ Mail (seulement s'il y a du nouveau)", "on"],
      ["9 h", "💶", "Point finances", "Te demande tes encaissements de la semaine, puis calcule ce que chaque activité a rapporté.", "📲 Notif", "on"],
      ["9 h", "✍️", "Article + post LinkedIn", "Prépare l'article de la semaine pour adrienpons.com. Rien n'est publié sans ton OK.", "💻 Mac allumé", "on"],
      ["9 h 30", "🧥", "Point ADN", "Vérifie que le Suivi ADN se met à jour, fait le récap de la semaine et les rappels.", "💻 Mac allumé", "on"],
      ["10 h", "🧰", "Agent de veille GitHub + IA", "Écrit « ce que ça change pour toi » (nouveautés Claude/ChatGPT) dans l'onglet 🤖 IA. Cherche sur GitHub le top 5 de la semaine pour Claude, Mac, iPhone, tes business et toi, lit le code, et range chaque outil dans 🧰 Outils avec sa fiche : à quoi ça sert, comment, verdict ✅/⚠️/❌. Revérifie aussi les anciens (mis à jour ? abandonnés ?). N'installe rien sans ton OK.", "QG « 🧰 Outils »", "on"]]],
    ["Chaque dimanche", [
      ["20 h", "💛", "Liste Po", "Ce que Po montre ou demande dans ses nouveaux messages s’ajoute à la page « Ses envies ».", "💻 Mac allumé", "on"]]],
    ["Chaque mois", [
      ["Le 1er", "🔎", "Contrôle du site Mauvais Cabots", "Pages, Google, visibilité : un point court.", "💻 Mac allumé", "on"]]],
    ["En continu", [
      ["Toutes les 6 h", "📄", "Pages rangées", "Tes pages et outils classés par projet ; les vieux fichiers Google repliés en bas.", "QG › Mes pages", "on"]]],
    ["Coupé", [
      ["", "✉️", "Mail « Ta journée » (7 h 30)", "Remplacé par le Brief du matin.", "", "off"],
      ["", "📰", "Briefings politique et mode séparés", "Réunis dans le Brief du matin.", "", "off"],
      ["", "📋", "Ancien « Brief du jour » (8 h 15)", "Faisait doublon avec le Brief du matin.", "", "off"]]]
  ];
  function vueAuto(zone) {
    var d = dernierBrief(), h = '<p class="qk-auto-intro">Tout ce qui travaille pour toi sans que tu demandes. Aucun message ne part sans toi.</p>';
    AUTOS.forEach(function (g) {
      h += '<h2 class="qk-h2">' + esc(g[0]) + '</h2><div class="qk-autos">' + g[1].map(function (a) {
        var vu = "";
        if (a[6] === "brief") vu = d ? (d.jour === jour() ? "✓ Passé aujourd'hui" + (d.b && d.b.heure ? " à " + heureFr(d.b.heure) : "") : "Dernier passage : " + dateCourte(d.jour)) : "";
        if (MO) return '<details class="qk-auto' + (a[5] === "off" ? " off" : "") + '"><summary><b>' + esc(a[2]) + "</b>" + (a[0] ? '<span class="qk-auto-q">' + esc(a[0]) + "</span>" : "") + (vu ? '<span class="qk-auto-vu">' + vu + "</span>" : "") + "</summary><p>" + esc(a[3]) + "</p>" + (a[4] ? '<p class="qk-auto-o">' + esc(a[4]) + "</p>" : "") + "</details>";
        return '<div class="qk-auto' + (a[5] === "off" ? " off" : "") + '"><span class="qk-auto-e">' + a[1] + '</span><div><p class="qk-auto-t"><b>' + esc(a[2]) + "</b>"
          + (a[0] ? '<span class="qk-auto-q">' + esc(a[0]) + "</span>" : "") + "</p><p>" + esc(a[3]) + "</p>"
          + (a[4] || vu ? '<p class="qk-auto-o">' + esc(a[4]) + (vu ? '<span class="qk-auto-vu">' + vu + "</span>" : "") + "</p>" : "") + "</div></div>";
      }).join("") + "</div>";
    });
    zone.innerHTML = h;
  }

  // ---------- minuteur : 15 minutes, un cercle qui se vide, on peut s'arrêter ----------
  function heroMinuteur(t, m) {
    var h = el("section", "qk-hero qk-chrono"), mp = miniPas(t);
    h.innerHTML = '<p class="qk-kick"><span>' + (EMO[t.projet] || "•") + "</span>" + esc(t.titre) + "</p>"
      + '<div class="qk-rond"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="f"/><circle cx="60" cy="60" r="52" class="v" pathLength="100"/></svg><b class="qk-temps">15:00</b></div>'
      + (mp ? '<p class="qk-pas"><b>' + mp.lab + "</b>" + esc(couper(mp.txt, 160)) + "</p>" : "")
      + '<p class="qk-rassure">Tu n\'as pas à finir. Quand le cercle est vide, tu peux t\'arrêter.</p>'
      + '<button class="qk-go">✓ C\'est fait</button>'
      + '<div class="qk-2">' + (String(C.page).indexOf("mc/") ? '<a class="qk-claude" target="_blank" rel="noopener" href="' + esc(urlClaude(t)) + '" data-app="' + esc(appClaude(t)) + '">🤝 Avec Claude</a>' : "")
      + '<button class="qk-voir">Comment faire</button><button class="qk-stop">J\'arrête</button></div>';
    $(".qk-go", h).onclick = function () { finMinuteur(); faire(t, h); };
    $(".qk-voir", h).onclick = function () { if (ficheVide(t) && (C.projets[t.projet] || {}).url) location.href = urlTache(t); else feuilleFiche(t); };
    $(".qk-stop", h).onclick = function () { var mn = finMinuteur(); rendre(); toast(mn >= 1 ? "Tu t'y es mis " + Math.round(mn) + " min. C'est ça qui compte 🌱" : "Pas grave. Tu réessaies quand tu veux 🌱"); };
    tic(h, m);
    return h;
  }
  function finMinuteur() {
    var m = lsGet("minuteur"); if (!m) return 0;
    var mn = Math.min(Date.now() - m.debut, (m.duree || DUREE)) / 60e3, k = "minutes_" + jour();
    lsSet(k, (lsGet(k) || 0) + mn); lsSet("minuteur", null); return mn;
  }
  function tic(h, m) {
    var d = m.duree || DUREE, reste = Math.max(0, d - (Date.now() - m.debut));
    var v = $(".v", h); if (v) v.style.strokeDashoffset = String(100 * (1 - reste / d));
    var s = Math.ceil(reste / 1000), tp = $(".qk-temps", h);
    if (tp) tp.textContent = reste ? Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2) : "🎉";
    if (!reste && !h.classList.contains("fini")) {
      h.classList.add("fini"); if (!m.sonne) { vibre(); m.sonne = 1; lsSet("minuteur", m); }
      $(".qk-rassure", h).textContent = Math.round(d / 60e3) + " minutes ! Bravo. Tu continues ou tu t'arrêtes, les deux sont bien.";
      var plus = el("button", "qk-plus15", "+15 min"); plus.onclick = function () { var k = "minutes_" + jour(); lsSet(k, (lsGet(k) || 0) + d / 60e3); lsSet("minuteur", { id: m.id, debut: Date.now() }); rendre(); };
      $(".qk-stop", h).textContent = "Je m'arrête là"; var vo = $(".qk-voir", h); if (vo) vo.remove(); $(".qk-2", h).insertBefore(plus, $(".qk-2", h).firstChild);
    }
  }
  setInterval(function () { var h = document.querySelector(".qk-chrono"), m = lsGet("minuteur"); if (h && m && !document.hidden) tic(h, m); }, 1000);
  // ---------- faire avec Claude : la tâche déjà expliquée, une étape à la fois ----------
  // 01/12 : le bouton ouvre l'APP Claude (Mac : onglet Code dans projet-test ; iPhone : app Claude), le site web reste en secours.
  var DOSSIER_CLAUDE = "/Users/adnpns/Documents/09_Projets Claude/projet-test";
  function appareil() {
    var u = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "ios";
    return /Macintosh|Mac OS X/.test(u) ? "mac" : "";
  }
  function appClaude(t) {
    var a = appareil(); if (!a) return "";
    var q = encodeURIComponent(couper(texteClaude(t), 12000));
    return "claude://code/new?q=" + q + (a === "mac" ? "&folder=" + encodeURIComponent(DOSSIER_CLAUDE) : "");
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-app]"), app = a && a.getAttribute("data-app");
    if (!app || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    var web = a.href, parti = false, fin = function () { parti = true; };
    window.addEventListener("blur", fin, { once: true });
    document.addEventListener("visibilitychange", fin, { once: true });
    location.href = app;
    setTimeout(function () { // l'app n'a pas pris la main : on ouvre le site
      window.removeEventListener("blur", fin); document.removeEventListener("visibilitychange", fin);
      if (!parti && !document.hidden) window.open(web, "_blank", "noopener") || (location.href = web);
    }, 1600);
  }, true);
  function urlClaude(t) { return "https://claude.ai/new?q=" + encodeURIComponent(couper(texteClaude(t), 1800)); }
  function texteClaude(t) {
    var f = t.fiche || {}, p = C.projets[t.projet] || {}, l = [
      "Fais cette tâche avec moi, pas à pas : une toute petite étape à la fois, une seule question à la fois, en français très simple. "
      + "J'ai du mal à démarrer et je stresse vite : rassure-moi, commence par le plus petit geste possible, et prépare toi-même ce qui peut l'être (messages, calculs).",
      "", "Tâche : " + t.titre + " (" + (p.nom || t.projet) + ")"];
    if (f.mini) l.push("Premier petit geste prévu : " + f.mini);
    if (f.pourquoi) l.push("Pourquoi : " + sansBalises(f.pourquoi));
    if (liste(f.deja).length) l.push("Déjà fait : " + liste(f.deja).map(sansBalises).join(" ; "));
    if (liste(f.etapes).length) l.push("Étapes prévues : " + liste(f.etapes).map(sansBalises).join(" ; "));
    if (t.note) l.push("Ma note : " + t.note);
    return l.join("\n");
  }
  function geler(t, oui) { if (t.allege) return completer(t, function () { geler(t, oui); }); var f = {}; for (var k in (t.fiche || {})) f[k] = t.fiche[k]; if (oui) f.congele = true; else delete f.congele; changerTache(t, { fiche: f }); }
  function appliquer(t, s) {
    if (s === "congele") { var oui = !congele(t); geler(t, oui); toast(oui ? "Au congélateur 🧊 Rien ne se perd." : "Réveillée ✓"); return; }
    if (s === "fait") t.maj = jour();
    changerTache(t, { statut: s });
    if (s === "fait") bravoPetit(); else toast(s === "a_faire" ? "Remise à faire ✓" : NOMS_STATUT[s] + " ✓ Elle sort de ta vue en attendant.");
  }
  function faire(t, hero) {
    var avant = t.statut, auj = jour(); FETE = Date.now() + 1900; vibre();
    var etaitChoix = lsGet("choix_" + auj) === t.id; t.maj = auj; if (etaitChoix) lsSet("choix_" + auj, null);
    muet = true; changerTache(t, { statut: "fait" });
    hero.className = "qk-hero bravo"; hero.innerHTML = '<div class="qk-coche">✓</div><h1 class="qk-quoi">' + bravoMot() + "</h1>";
    toast("Fait ✓", false, { label: "Annuler", fn: function () { FETE = 0; if (etaitChoix) lsSet("choix_" + auj, t.id); changerTache(t, { statut: avant }); } });
    setTimeout(function () { FETE = 0; rendre(); window.scrollTo(0, 0); }, 1900);
  }
  function passer(t, hero) {
    var auj = jour(), l = lsGet("passe_" + auj) || []; l.push(t.id); lsSet("passe_" + auj, l);
    if (lsGet("choix_" + auj) === t.id) lsSet("choix_" + auj, null);
    hero.classList.add("part"); setTimeout(rendre, 230);
    toast("Mis de côté pour aujourd'hui. Pas de souci.", false, { label: "Annuler", fn: function () {
      lsSet("passe_" + auj, (lsGet("passe_" + auj) || []).filter(function (x) { return x !== t.id; })); rendre(); } });
  }
  function feuilleFiche(t) {
    if (t.allege) return completer(t, feuilleFiche);
    var p = C.projets[t.projet] || { nom: t.projet }, box = el("div", "qk-ff");
    if (!ficheMC()) box.classList.add("qf-f");
    box.innerHTML = '<p class="qk-kick">' + (ficheMC() ? "<span>" + (EMO[t.projet] || "•") + "</span>" : "") + esc(p.nom) + "</p><h3>" + esc(t.titre) + "</h3>" + corpsFiche(t, true);
    feuille(box);
    brancherFiche(box, t, function (s) {
      fermer();
      var c = choix(), hero = $(".qk-hero", ZONE);
      if (s === "fait" && c.t && c.t.id === t.id && hero && !hero.classList.contains("qk-chrono")) { faire(t, hero); return; }
      if (s === "fait" && lsGet("minuteur") && lsGet("minuteur").id === t.id && hero) { finMinuteur(); faire(t, hero); return; }
      appliquer(t, s);
    });
  }
  function feuilleTete() {
    var box = el("form", "qk-tete"), proj = "creuser", dom = grDefaut(proj);
    box.innerHTML = '<h3>💭 Noter une idée</h3><p class="qk-sub">Écris, puis oublie. C\'est gardé au frais 🧊, rien ne se perd.</p>'
      + '<textarea name="titre" rows="3" placeholder="Une idée, un truc à ne pas oublier…"></textarea>'
      + '<p class="qk-lbl">Ranger ailleurs ? (pas obligé)</p><div class="qk-chips">' + C.ordre.map(function (k) { return '<button type="button" data-p="' + k + '"' + (k === proj ? ' class="on"' : "") + ">" + (EMO[k] || "") + " " + esc(C.projets[k].nom) + "</button>"; }).join("") + "</div>"
      + '<p class="qk-lbl">Domaine de la grille</p><div class="qk-chips qk-doms">' + GR_CHOIX.map(function (c) { return '<button type="button" data-d="' + c[0] + '"' + (c[0] === dom ? ' class="on"' : "") + ">" + esc(c[1]) + "</button>"; }).join("") + "</div>"
      + '<label class="qk-auj"><input type="checkbox" name="auj"> À faire aujourd\'hui</label><button class="qk-go">Noter</button>';
    feuille(box, function () { setTimeout(function () { box.titre.focus(); }, 120); });
    $$(".qk-chips button[data-p]", box).forEach(function (b) { b.onclick = function () { proj = b.dataset.p; dom = grDefaut(proj); $$("button[data-p]", box).forEach(function (x) { x.classList.toggle("on", x === b); }); $$("button[data-d]", box).forEach(function (x) { x.classList.toggle("on", x.dataset.d === dom); }); }; });
    $$("button[data-d]", box).forEach(function (b) { b.onclick = function () { dom = b.dataset.d; $$("button[data-d]", box).forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
    box.onsubmit = function (e) {
      e.preventDefault(); var titre = box.titre.value.trim(); if (!titre) { box.titre.focus(); return; }
      var auj = box.auj.checked, t = { id: proj + "-" + Math.random().toString(36).slice(2, 8), projet: proj, titre: titre, statut: "a_faire", priorite: auj ? 2 : 3, aujourdhui: auj, fiche: auj ? {} : { congele: true }, liens: [], note: "", grille: dom };
      majLocale(t); muet = true; envoyer({ action: "tache", tache: t, par: "QG" }); fermer(); vibre();
      toast(auj ? "Noté ✓ C'est pour aujourd'hui." : "Noté ✓ Gardé au frais, tu peux l'oublier."); rendre();
    };
  }
  function feuilleProjets() {
    var T = ETAT.taches, nf = T.filter(function (t) { return ouverte(t) && congele(t); }).length;
    var pc = feuille('<h3>🗂 Mes projets</h3><div class="qk-tuiles">' + C.ordre.map(function (k) {
      var p = C.projets[k], n = T.filter(function (t) { return t.projet === k && vivante(t); }).sort(tri)[0];
      return '<a class="qk-tuile" href="' + esc(avecCode(p.url)) + '"><span class="e">' + (EMO[k] || "•") + "</span><b>" + esc(p.nom) + "</b><small>" + (n ? esc(n.titre) : "Rien en ce moment") + "</small></a>";
    }).join("") + '<button class="qk-tuile" data-frigo><span class="e">🧊</span><b>Congélateur</b><small>' + nf + " chose" + (nf > 1 ? "s" : "") + " au frais</small></button>"
      + '<a class="qk-tuile" href="' + C.qg + 'documents.html"><span class="e">📄</span><b>Documents</b><small>Tous tes Docs, pages et outils</small></a></div>');
    $("[data-frigo]", pc).onclick = feuilleFrigo;
  }
  function feuilleFrigo() {
    var l = ETAT.taches.filter(function (t) { return ouverte(t) && congele(t); }).sort(tri), box = el("div");
    box.innerHTML = '<h3>🧊 Congélateur</h3><p class="qk-sub">Tout est gardé ici, au frais. Rien ne se perd. Une fois par semaine, réveille 1 ou 2 choses, pas plus.</p>';
    if (!l.length) box.appendChild(el("p", "qk-vide", "Vide pour l'instant."));
    l.forEach(function (t) {
      var r = el("div", "qk-choix qk-frigo", '<span class="e">' + (EMO[t.projet] || "•") + "</span><span><b>" + esc(t.titre) + "</b><small>" + esc((C.projets[t.projet] || {}).nom || "") + "</small></span><button>Réveiller</button>");
      $("button", r).onclick = function () { geler(t, false); r.remove(); toast("Réveillée ✓ Elle revient dans ta liste."); };
      box.appendChild(r);
    });
    feuille(box);
  }
  function feuilleChoix() {
    var r = choix(), box = el("div");
    box.innerHTML = '<h3>Choisir moi-même</h3><p class="qk-sub">Prends celle qui te tente. Les autres attendent sans problème.</p>';
    r.dj.concat(r.autres).slice(0, 7).forEach(function (t) {
      var b = el("button", "qk-choix", '<span class="e">' + (EMO[t.projet] || "•") + "</span><span><b>" + esc(t.titre) + "</b><small>" + esc((C.projets[t.projet] || {}).nom || "") + "</small></span>");
      b.onclick = function () { lsSet("choix_" + jour(), t.id); fermer(); rendre(); window.scrollTo(0, 0); };
      box.appendChild(b);
    });
    feuille(box);
  }

  // ---------- page projet : la prochaine tâche en avant, le reste replié ----------
  var replis = {};
  function vueProjet(zone, main) {
    var ici = ETAT.taches.filter(function (t) { return memePage(urlTache(t).split("#")[0]); });
    var fixes = {}; ETAT.taches.forEach(function (t) { fixes[t.id] = t; });
    // Tâches déjà écrites dans la page (details avec une case data-k dans le titre) : id = t-<page>-<k>, case = statut partagé
    $$("details", main).forEach(function (d) {
      var i = $("summary input[type=checkbox][data-k]", d); if (!i || d.closest(".qk-fiche")) return;
      var id = C.cle + "-" + i.dataset.k; d.dataset.qkTache = id;
      if (!d.id) d.id = "t-" + id; else if (d.id !== "t-" + id && !document.getElementById("t-" + id)) { var ancre = el("span"); ancre.id = "t-" + id; $("summary", d).appendChild(ancre); }
      var t = fixes[id]; if (!t) return;
      if (i.checked !== (t.statut === "fait")) { applique = true; i.checked = t.statut === "fait"; i.dispatchEvent(new Event("change", { bubbles: true })); applique = false; }
    });
    var libres = ici.filter(function (t) { return !$('[data-qk-tache="' + t.id + '"]', main); });
    var ouverts = {}; $$(".qk-fiche[open]", zone).forEach(function (d) { ouverts[d.id] = 1; });
    zone.innerHTML = "";
    var mesDocs = (DOCS || []).filter(function (d) { return d.projet === C.projet && (d.type === "page" || d.type === "outil"); });
    if (!libres.length && !mesDocs.length) { zone.hidden = true; return; }
    zone.hidden = false;
    if (MO && !libres.length && zone.dataset.qkAuto && zone.nextElementSibling) main.appendChild(zone); // rien à faire ici : la liste des pages passe en bas
    var mk = function (t) {
      var d; try { d = fiche(t, false); } catch (e) { d = el("details", "qk-fiche", "<summary><span class=\"qk-tt\"><b>" + esc(t.titre) + "</b></span></summary>"); d.id = "t-" + t.id; }
      if (ouverts[d.id]) d.open = true; return d; };
    var pli = function (cle, titre) { var de = el("details", "qk-plus", "<summary>" + titre + "</summary>"); de.open = !!replis[cle]; de.ontoggle = function () { replis[cle] = de.open; }; return de; };
    var actifs = libres.filter(vivante).sort(tri), frigo = libres.filter(function (t) { return ouverte(t) && congele(t); }).sort(tri);
    var attente = libres.filter(function (t) { return t.statut === "attente" || t.statut === "bloque"; }).sort(tri);
    var faites = libres.filter(function (t) { return t.statut === "fait"; });
    if (actifs.length) { zone.appendChild(el("p", "qk-lab2", MO ? "À faire en premier" : "La prochaine ici")); var d0 = mk(actifs[0]); d0.classList.add("qk-premiere"); if (MO) { var im = el("img", "qk-img"); im.alt = ""; im.src = C.kit.replace(/kit\.js.*$/, "accueil/" + visuel(actifs[0])); im.onerror = function () { im.remove(); }; $("summary", d0).appendChild(im); } zone.appendChild(d0); if (MO) replier(zone); }
    else if (libres.length) zone.appendChild(el("p", "qk-lab2", "Rien à faire ici pour l'instant 🌿"));
    var reste = actifs.slice(1).concat(attente);
    if (reste.length) { var de = pli("reste", (reste.length > 1 ? "Voir les " + reste.length + " autres" : "Voir l'autre")); reste.forEach(function (t) { de.appendChild(mk(t)); }); zone.appendChild(de); }
    if (frigo.length) { var dg = pli("frigo", "🧊 Au congélateur (" + frigo.length + ")"); frigo.forEach(function (t) { dg.appendChild(mk(t)); }); zone.appendChild(dg); }
    if (faites.length) { var df = pli("faites", "✓ Déjà faite" + (faites.length > 1 ? "s" : "") + " (" + faites.length + ")"); faites.forEach(function (t) { df.appendChild(mk(t)); }); zone.appendChild(df); }
    if (mesDocs.length) {
      var dd = pli("docs", "📄 Pages et outils (" + mesDocs.length + ")");
      dd.insertAdjacentHTML("beforeend", mesDocs.slice(0, 8).map(ligneDoc).join("") + (mesDocs.length > 8 && String(C.page).indexOf("mc/") !== 0 ? '<a class="qk-btn" href="' + C.qg + "documents.html#p-" + C.projet + '">Tout voir</a>' : ""));
      zone.appendChild(dd);
    }
  }

  // ---------- cases et notes de la page (data-k / data-n) synchronisées ----------
  function cleChamp(x) { return C.cle + "/" + (x.dataset.k || x.dataset.n); }
  function appliquerEtat(main) {
    applique = true;
    $$("input[data-k],textarea[data-k],textarea[data-n],select[data-k]", main).forEach(function (x) {
      if (x.closest(".qk-fiche")) return;
      var d = x.closest("details"); if (d && d.dataset.qkTache && $("summary", d).contains(x) && ETAT.taches.some(function (t) { return t.id === d.dataset.qkTache; })) return;
      var v = ETAT.etat[cleChamp(x)]; if (v == null || x === document.activeElement) return;
      if (x.type === "checkbox") { var c = v === "1"; if (x.checked !== c) { x.checked = c; x.dispatchEvent(new Event("change", { bubbles: true })); } }
      else if (x.value !== v) { x.value = v; x.dispatchEvent(new Event(x.tagName === "SELECT" ? "change" : "input", { bubbles: true })); }
    });
    applique = false;
  }
  var tmChamp = {};
  function suivreChamps(main) {
    function ecoute(e) {
      var x = e.target; if (applique || !x.matches || !x.matches("input[data-k],textarea[data-k],textarea[data-n],select[data-k]") || x.closest(".qk-fiche")) return;
      var d = x.closest("details"), id = d && d.dataset.qkTache;
      if (id && x.type === "checkbox" && $("summary", d).contains(x)) {
        var t = ETAT.taches.filter(function (y) { return y.id === id; })[0];
        if (t) { changerTache(t, { statut: x.checked ? "fait" : "a_faire" }); return; }
      }
      var k = cleChamp(x), v = x.type === "checkbox" ? (x.checked ? "1" : "0") : x.value;
      ETAT.etat[k] = v; lsSet(cleCache(), ETAT);
      clearTimeout(tmChamp[k]); tmChamp[k] = setTimeout(function () { envoyer({ action: "etat", k: k, v: v }); }, x.type === "checkbox" ? 0 : 800);
    }
    main.addEventListener("change", ecoute, true); main.addEventListener("input", function (e) { if (e.target.type !== "checkbox") ecoute(e); }, true);
  }

  // ---------- aller à la fiche demandée (#t-…) ----------
  var visee = null;
  function allerA() {
    var h = decodeURIComponent(location.hash.slice(1)); if (!h || h === visee) return;
    if (C.vue === "qg") { var m = h.match(/^t-(.+)$/), tq = m && ETAT.taches.filter(function (y) { return y.id === m[1]; })[0]; if (tq) { visee = h; feuilleFiche(tq); } return; }
    var x = document.getElementById(h); if (!x) return;
    if (!DOCS && C.vue === "docs") return; // on attend la liste complète pour viser juste
    visee = h;
    for (var p = x; p; p = p.parentElement) { if (p.tagName === "DETAILS") p.open = true; if (p.classList && p.classList.contains("ferme")) p.classList.remove("ferme"); if (p.hidden && p.id !== "qk-zone") p.hidden = false; }
    var vise = Date.now(); window.__qkVise = vise;
    setTimeout(function () { x.scrollIntoView({ block: "start" }); x.classList.remove("qk-flash"); void x.offsetWidth; x.classList.add("qk-flash"); }, 60);
  }
  window.addEventListener("hashchange", function () { visee = null; allerA(); });

  // ---------- Grille 2027 (13/12) : données dans C.grille (grille.json) ; cases liées aux tâches ----------
  var GR_CHOIX = [["argent", "Argent"], ["boutique", "Boutique ADN · Iconic"], ["stylisme", "Stylisme & carrière"], ["mc", "Mauvais Cabots"], ["sport", "Sport & santé"], ["pauline", "Po & proches"], ["calme", "Calme & organisation"], ["visibilite", "Visibilité"], ["hors", "Hors grille"]];
  var GR_DEFAUT = { argent: "argent", boutique: "boutique", mc: "mc", stylisme: "stylisme", emploi: "stylisme", sport: "sport", po: "pauline", reels: "visibilite", outils: "calme", idees: "hors", creuser: "hors" };
  var GR_PERIODE = { "chaque jour": "jour", "chaque semaine": "semaine", "chaque mois": "mois" };
  function grDefaut(projet) { return GR_DEFAUT[projet] || "hors"; }
  function grPeriode(ry) {
    var p = GR_PERIODE[ry]; if (!p) return "";
    var d = new Date(), mm = ("0" + (d.getMonth() + 1)).slice(-2);
    if (p === "jour") return jour();
    if (p === "mois") return d.getFullYear() + "-" + mm;
    var l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); // lundi de la semaine
    return l.getFullYear() + "-" + ("0" + (l.getMonth() + 1)).slice(-2) + "-" + ("0" + l.getDate()).slice(-2);
  }
  function grTache(c) { if (!c.tache) return null; return ETAT.taches.filter(function (t) { return t.id === c.tache; })[0] || null; }
  function grCoche(c) {
    var t = grTache(c);
    if (GR_PERIODE[c.ry]) return ((ETAT.etat || {})["grille/" + c.k + "@" + grPeriode(c.ry)] === "1") || !!(t && t.statut === "fait" && String(t.maj).slice(0, 10) === jour());
    if (t) return t.statut === "fait";
    return (ETAT.etat || {})["grille/" + c.k] === "1";
  }
  function grCocher(c, on) {
    var t = grTache(c);
    if (t && !GR_PERIODE[c.ry]) { changerTache(t, { statut: on ? "fait" : "a_faire" }); return; } // « 1 fois » liée : la tâche fait foi
    var k = "grille/" + c.k + (GR_PERIODE[c.ry] ? "@" + grPeriode(c.ry) : ""), v = on ? "1" : "0";
    ETAT.etat = ETAT.etat || {}; ETAT.etat[k] = v; lsSet(cleCache(), ETAT); envoyer({ action: "etat", k: k, v: v }); rendre();
  }
  function grCases() { var r = []; ((C.grille && C.grille.domaines) || []).forEach(function (d) { d.cases.forEach(function (c) { r.push({ c: c, d: d }); }); }); return r; }
  function grCaseParK(k) { var x = grCases().filter(function (y) { return y.c.k === k; })[0]; return x || null; }
  function grGeste() { // plus petit geste : d'abord la liste « petit », puis le reste de la grille
    var toutes = grCases(), pet = ((C.grille && C.grille.petit) || []), ordre = [];
    pet.forEach(function (k) { var x = toutes.filter(function (y) { return y.c.k === k; })[0]; if (x) ordre.push(x); });
    toutes.forEach(function (x) { if (ordre.indexOf(x) < 0) ordre.push(x); });
    var g = ordre.filter(function (x) { return !grCoche(x.c); })[0];
    return g ? { c: g.c, d: g.d, t: grTache(g.c) } : null;
  }
  function grCase(c) {
    var t = grTache(c), on = grCoche(c);
    return '<li class="gr-c' + (on ? " on" : "") + '"><label><input type="checkbox" data-gk="' + esc(c.k) + '"' + (on ? " checked" : "") + '><span class="gr-t">' + esc(c.t) + "</span></label>"
      + '<span class="gr-ry">' + esc(c.ry) + "</span>" + (t ? '<button type="button" class="gr-v" data-gfiche="' + esc(t.id) + '">tâche ↗</button>' : "") + "</li>";
  }
  function grDomaine(d, mode) {
    var cpt = d.cases.filter(grCoche).length, liees = d.cases.map(function (c) { return c.tache; });
    var libres = ETAT.taches.filter(function (t) { return t.grille === d.cle && t.statut !== "fait" && liees.indexOf(t.id) < 0; }).sort(tri);
    var h = '<section class="gr-dom" id="gr-d' + d.h + '" style="--k:var(--h' + d.h + ')"><h2>' + esc(d.nom) + ' <small>' + cpt + " / " + d.cases.length + "</small></h2><ul>" + d.cases.map(grCase).join("") + "</ul>";
    if (libres.length) h += '<p class="gr-lab">Tâches de ce domaine, sans case</p><ul class="gr-libres">' + libres.map(function (t) { return '<li><button type="button" data-gfiche="' + esc(t.id) + '">' + esc(t.titre) + "</button></li>"; }).join("") + "</ul>";
    if (mode === "page") h += '<textarea data-n="g-note-' + esc(d.code) + '" aria-label="Notes du domaine ' + esc(d.nom) + '" placeholder="Ce qui bloque, une idée, une action à changer… (Claude le lira)"></textarea>';
    return h + "</section>";
  }
  function grHors() {
    var l = ETAT.taches.filter(function (t) { return t.statut !== "fait" && (!t.grille || t.grille === "hors"); }).sort(tri);
    if (!l.length) return "";
    return '<details class="gr-hors"><summary>Hors grille (' + l.length + ")</summary><ul>" + l.map(function (t) {
      var sel = '<select data-hors="' + esc(t.id) + '" aria-label="Domaine de grille">' + GR_CHOIX.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === (t.grille || "hors") ? " selected" : "") + ">" + esc(c[1]) + "</option>"; }).join("") + "</select>";
      return '<li><button type="button" class="gr-ht" data-gfiche="' + esc(t.id) + '">' + esc(t.titre) + "<small>" + esc((C.projets[t.projet] || {}).nom || t.projet) + "</small></button>" + sel
        + '<button type="button" class="gr-ok" data-gdone="' + esc(t.id) + '" aria-label="Fait">✓</button></li>';
    }).join("") + "</ul></details>";
  }
  function grMandala() {
    return '<div class="gr-mandala">' + ((C.grille && C.grille.domaines) || []).map(function (d) {
      var f = d.cases.filter(grCoche).length, s = d.cases.filter(function (c) { return !grCoche(c); })[0];
      return '<a class="gr-mb" href="#gr-d' + d.h + '" style="--k:var(--h' + d.h + ')"><b>' + esc(d.nom) + '</b><span class="gr-n">' + f + "<small> / " + d.cases.length + '</small></span><span class="gr-mc">' + (s ? esc(s.t) : "Tout est fait") + "</span></a>";
    }).join("") + "</div>";
  }
  function rendreGrille(el) {
    var G = C.grille; if (!G || !G.domaines) { el.innerHTML = ""; return; }
    var af = document.activeElement; if (af && el.contains(af) && (af.tagName === "TEXTAREA" || af.tagName === "SELECT" || (af.tagName === "INPUT" && af.type !== "checkbox"))) return; // on ne redessine pas pendant une saisie
    var mode = C.page === "grille" ? "page" : "accueil", todas = grCases(), tot = todas.filter(function (x) { return grCoche(x.c); }).length, n = todas.length;
    var ouvert = {}; $$("details", el).forEach(function (d) { ouvert[d.className] = d.open; });
    var g = grGeste(), h = "";
    if (mode === "page") h += '<p class="gr-sur">Méthode du mandala · 1 objectif, 8 domaines, 64 petites actions</p><h1>Grille 2027</h1><p class="gr-lead">' + esc(G.objectif) + "</p>";
    h += g ? '<div class="gr-geste" style="--k:var(--h' + g.d.h + ')"><p class="gr-pt">Ton plus petit geste maintenant</p><p class="gr-gt">' + esc(g.c.t) + '</p><p class="gr-gs">' + esc(g.d.nom) + " · " + esc(g.c.ry) + '</p><button type="button" class="gr-gb" data-gfait="' + esc(g.c.k) + '">C\'est fait ✓</button></div>'
      : '<div class="gr-geste"><p class="gr-gt">Tout est coché. Bravo, vraiment. 🎉</p></div>';
    h += '<p class="gr-tot">' + (tot === 0 ? "Aucune case encore. Aucune urgence." : tot === 1 ? "1 case faite. C'est lancé." : tot + " cases faites sur " + n + ". Ça avance.") + "</p>";
    if (mode === "page") {
      h += '<div class="gr-barre"><div class="gr-jauge"><i style="width:' + Math.round(100 * tot / (n || 1)) + '%"></i></div></div>' + grMandala();
      h += '<div class="gr-mode"><b>Comment s\'en servir</b><ol>' + (G.mode || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>";
      h += G.domaines.map(function (d) { return grDomaine(d, mode); }).join("");
    } else {
      h += '<details class="gr-tout"><summary>Voir toute la grille (8 domaines, 64 cases)</summary>' + G.domaines.map(function (d) { return grDomaine(d, mode); }).join("") + "</details>";
    }
    h += grHors();
    el.innerHTML = h;
    $$("details", el).forEach(function (d) { if (ouvert[d.className] !== undefined) d.open = ouvert[d.className]; });
    if (!el.__gr) { // délégation : une seule fois par conteneur
      el.__gr = 1;
      el.addEventListener("change", function (e) {
        var x = e.target;
        if (x.matches && x.matches("input[data-gk]")) { var y = grCaseParK(x.dataset.gk); if (y) grCocher(y.c, x.checked); }
        else if (x.matches && x.matches("select[data-hors]")) { var t = ETAT.taches.filter(function (z) { return z.id === x.dataset.hors; })[0]; if (t) changerTache(t, { grille: x.value }); }
      });
      el.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("button"); if (!b) return;
        if (b.dataset.gfait) { var y = grCaseParK(b.dataset.gfait); if (y) grCocher(y.c, true); }
        else if (b.dataset.gdone) { var t = ETAT.taches.filter(function (z) { return z.id === b.dataset.gdone; })[0]; if (t) changerTache(t, { statut: "fait" }); }
        else if (b.dataset.gfiche) { var f = ETAT.taches.filter(function (z) { return z.id === b.dataset.gfiche; })[0]; if (f) feuilleFiche(f); }
      });
    }
  }
  window.QK_GRILLE = { geste: function () { return grGeste(); }, cocher: function (k, on) { var y = grCaseParK(k); if (y) grCocher(y.c, on); } };

  // ---------- rendu ----------
  var MAIN, ZONE;
  function rendre() {
    if (!PRET) return;
    var a = document.activeElement; if (a && ZONE.contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" && a.type !== "checkbox")) return;
    var y = window.scrollY; ZONE.style.minHeight = ZONE.offsetHeight + "px"; // la page ne saute pas pendant la mise à jour
    if (C.vue === "pilote") { try { window.dispatchEvent(new CustomEvent("qk-donnees", { detail: ETAT })); } catch (e) {} } else if (C.vue === "qg") vueQG(ZONE); else if (C.vue === "docs") vueDocs(ZONE); else if (C.vue === "auto") vueAuto(ZONE); else vueProjet(ZONE, MAIN);
    var gEl = document.getElementById("gr"); if (gEl) rendreGrille(gEl); // 13/12 : Grille 2027 (accueil ou page grille)
    ZONE.style.minHeight = ""; if (Math.abs(window.scrollY - y) > 2 && !(window.__qkVise && Date.now() - window.__qkVise < 2000)) window.scrollTo(0, y);
    appliquerEtat(MAIN); if (MO) titresNets(); allerA(); objectif();
  }
  var NOEUD = null, UNEFOIS = false;
  function demarrer(cfgEl) {
    NOEUD = cfgEl;
    C = JSON.parse(cfgEl.textContent); C.cle = C.page;
    MAIN = cfgEl.closest("main") || cfgEl.parentElement;
    document.documentElement.classList.add("qk"); if (String(C.page).indexOf("mc/") === 0) document.documentElement.classList.add("qk-mc"); if (C.sombre) document.documentElement.classList.add("qk-sombre"); if (C.clair) document.documentElement.classList.add("qk-clair"); MO = C.vue !== "pilote" && String(C.page).indexOf("mc/") !== 0 && !document.documentElement.classList.contains("qk-clair") && !document.documentElement.classList.contains("qk-pv"); document.documentElement.classList.toggle("qk-mo", MO); // 19/12 : Comptoir écrit en dur sur fond blanc, il reste en clair même si le téléphone est en sombre
    var css = C.kit.replace(/kit\.js.*$/, "kit.css");
    if (!$$("link[rel=stylesheet]").some(function (x) { return /qg-d4bd3c8e\/kit\.css/.test(x.href); })) { var st = el("link"); st.rel = "stylesheet"; st.href = css; document.head.appendChild(st); }
    if (window.__qkCode) lsSet("code", window.__qkCode); else if (!lsGet("code")) try { var ap = localStorage.getItem("ap_code"); if (ap) lsSet("code", ap); } catch (e) {}
    $$(".qk-nav,.qk-bar,#qk-zone[data-qk-auto],.qk-ov,.qk-side,.qk-tabs").forEach(function (x) { x.remove(); });
    nav(MAIN); if (C.vue === "pilote") document.documentElement.classList.add("qk-pv"); cadre();
    ZONE = document.getElementById("qk-zone");
    if (!ZONE) { ZONE = el("div"); ZONE.id = "qk-zone"; ZONE.dataset.qkAuto = "1"; var b = $(".qk-bar", MAIN); b.parentNode.insertBefore(ZONE, b.nextSibling); }
    window.QK = { cfg: C, etat: function () { return ETAT; }, envoyer: envoyer, changerTache: changerTache, majLocale: majLocale, rendre: function () { rendre(); },
      ouvrirFiche: feuilleFiche, action: action, reporter: reporter, liens: function (t) { return liste((t.fiche || {}).liens).map(lienPropre).concat(liensAuto(t)); } };
    ETAT = lsGet(cleCache()) || lsGet("cache_" + C.cle) || ETAT; DOCS = lsGet(cleDocs()) || lsGet("docs_" + C.cle); PRET = true;
    if (!MAIN.__qk) { MAIN.__qk = 1; suivreChamps(MAIN); }
    visee = null; rendre(); vider(); chargerDocs();
    if (UNEFOIS) return; UNEFOIS = true;
    document.addEventListener("visibilitychange", function () { if (!document.hidden) vider(); });
    window.addEventListener("online", vider);
    setInterval(function () { if (!document.hidden) vider(); }, 45000);
  }
  // Un seul code par appareil : on retient le code qui a ouvert une page, et on le propose aux autres pages du même site.
  function codeDansLien() {
    var m = location.hash.match(/(?:^#|&)c=([^&]+)/); if (!m) return null;
    var c = decodeURIComponent(m[1]), reste = location.hash.replace(/(?:^#|&)c=[^&]+/, "").replace(/^&/, "").replace(/^#?/, "");
    try { history.replaceState(null, "", location.pathname + location.search + (reste ? "#" + reste : "")); } catch (e) {}
    lsSet("code", c); try { localStorage.setItem("ap_code", c); } catch (e) {}
    return c;
  }
  function codeMemorise() {
    var lien = codeDansLien();
    var i = $("input[type=password]"); if (!i) return;
    var memo = function () { window.__qkCode = i.value.trim(); };
    i.addEventListener("input", memo); i.addEventListener("change", memo);
    var c = lsGet("code"); if (!c) try { c = localStorage.getItem("ap_code"); } catch (e) {} if (!c) return;
    // La page s'ouvre-t-elle déjà toute seule avec ce code ? (selon ce que son propre script mémorise)
    var src = $$("script:not([src])").map(function (x) { return x.textContent; }).join(" "), seule = false;
    try {
      if (src.indexOf('getItem("ap_code")') >= 0 && localStorage.getItem("ap_code") === c) seule = true;
      if (src.indexOf('getItem("tres-code")') >= 0 && sessionStorage.getItem("tres-code") === c) seule = true;
    } catch (e) {}
    if (seule && !lien) return;
    setTimeout(function () {
      if (document.getElementById("qg-cfg") || !document.body.contains(i) || i.value) return;
      i.value = c; window.__qkCode = c;
      var f = i.form, b = f ? $("button", f) : $("#gate button, #go");
      if (f && f.requestSubmit) f.requestSubmit(b || undefined); else if (b) b.click();
    }, lien ? 50 : 1200);
  }
  function guetter() {
    var c = document.getElementById("qg-cfg"); if (c) demarrer(c); else codeMemorise();
    // Toujours à l'écoute : si la page remet son contenu (2e déchiffrement), on rebranche le menu et les fiches.
    var o = new MutationObserver(function () { var c2 = document.getElementById("qg-cfg"); if (c2 && c2 !== NOEUD) demarrer(c2); });
    o.observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", guetter); else guetter();
})();
