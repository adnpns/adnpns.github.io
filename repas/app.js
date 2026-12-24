{
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idAlea = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b%36).toString(36)).join('') + Date.now().toString(36).slice(-3);
const COUL = ['#c51d2a','#1f5fbf','#8a3ea8','#a34d00','#0b7285','#9c2463','#4d6b00','#5b46c9'];
const EX = 'exemple';

/* Sauvegarde sur le téléphone */
const loc = {get(k){ try { return JSON.parse(localStorage.getItem('repas.'+k)); } catch { return null; } }, set(k,v){ try { localStorage.setItem('repas.'+k, JSON.stringify(v)); } catch {} }};
let moi = loc.get('moi'), lien = loc.get('lien'), attente = loc.get('attente') || {}, rev = loc.get('rev') || 0;
S = loc.get('S') || {};
const h = new URLSearchParams(location.hash.slice(1)), inv = /^([\w-]{20,200})\.([0-9a-f]{32})$/.exec(h.get('f') || '');
if (inv && (!lien || lien.id !== inv[1] || lien.code !== inv[2])) {
  if (Object.keys(S).length) loc.set('avant', S);
  S = {}; attente = {}; rev = 0; lien = {id:inv[1], code:inv[2]}; loc.set('lien', lien);
}
if (h.get('moi') && inv) moi = h.get('moi').slice(0,40);
const sauver = () => { loc.set('S', S); loc.set('attente', attente); loc.set('rev', rev); loc.set('moi', moi); };

/* Vue courante */
const auj = () => isoJour(new Date());
let vue = 'repas', sel = auj() + (new Date().getHours() >= 14 ? 's' : 'm'), nbCourses = 7, filtre = '', goutDe = null, complet = false, etat = lien ? 'Connexion…' : '';
let annule = null, lot = null, minuteur;

/* Toute modification passe par ici : elle est annulable, et les menus se réajustent derrière. */
function poser(k, v, faible) {
  if (lot && !(k in lot)) lot[k] = S[k] ? S[k].v : null;
  S[k] = {v, t: faible ? 1 : Math.max(Date.now(), (S[k] ? S[k].t : 0) + 1)};
  attente[k] = 1;
}
function changer(couples, msg, muet) {
  lot = {};
  couples.forEach(([k,v]) => poser(k, v));
  const ch = gens().length ? ajuster(poser, true) : [];
  annule = lot; lot = null; sauver(); rendre(); envoyer();
  if (!muet) toast(msg + (ch.length ? '. ' + (ch.length > 1 ? ch.length + ' repas adaptés' : 'Repas adapté : ' + titreC(ch[0]).toLowerCase()) : ''), true);
}
function toast(m, undo) {
  $('#toast').innerHTML = `<span>${esc(m)}</span>${undo ? '<button data-a="annuler">Annuler</button>' : ''}`;
  $('#toast').hidden = false; clearTimeout(minuteur); minuteur = setTimeout(() => $('#toast').hidden = true, 7000);
}

/* Partage entre téléphones */
let encours = false, encore = false, tmo;
function envoyer() { if (lien) { clearTimeout(tmo); tmo = setTimeout(synchro, 700); } }
async function synchro() {
  if (!lien) return;
  if (encours) { encore = true; return; }
  encours = true;
  const envoi = Object.keys(attente).filter(k => S[k]).map(k => [k, S[k].v, S[k].t]), ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await (await fetch('https://script.google.com/macros/s/' + lien.id + '/exec', {method:'POST', signal:ctl.signal, body:JSON.stringify({code:lien.code, depuis:rev, puts:envoi})})).json();
    if (!r.ok) throw r.err;
    envoi.forEach(([k,,t]) => { if (S[k] && S[k].t === t) delete attente[k]; });
    let neuf = false;
    r.items.forEach(([k,v,t]) => { if (!S[k] || !attente[k] || t > S[k].t) { if (JSON.stringify(S[k]) !== JSON.stringify({v,t})) neuf = true; S[k] = {v,t}; delete attente[k]; } });
    rev = r.rev; etat = 'À jour';
    const av = Object.keys(attente).length; if (gens().length) ajuster(poser); if (Object.keys(attente).length > av) { encore = true; neuf = true; }
    sauver(); if (neuf || !$('#page').firstChild) rendre();
  } catch (e) { etat = e === 'code' ? 'Code famille refusé' : 'Hors ligne, tout partira plus tard'; if (!gens().length) rendre(); }
  clearTimeout(to); encours = false; entete();
  if (encore) { encore = false; envoyer(); }
}
setInterval(() => { if (!document.hidden) synchro(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (sel.slice(0,10) < auj()) sel = auj()+'m'; if (gens().length && !lien) { ajuster(poser); sauver(); } rendre(); synchro(); } });

/* Petits morceaux */
const titreC = c => { const n = Math.round((dateDe(c)-dateDe(auj()))/864e5), d = dateDe(c); return (n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : JOURS[jourSem(c)] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]) + (estSoir(c) ? ' soir' : ' midi'); };
const tete = p => `<i class="t" style="background:${COUL[(p.col||0) % COUL.length]}">${esc([...p.n][0] || '?').toUpperCase()}</i>`;
const duree = m => m < 60 ? m + ' min' : Math.floor(m/60) + ' h' + (m%60 ? ' ' + String(m%60).padStart(2,'0') : '');
const noms = l => l.map(p => p.n).join(', ').replace(/, ([^,]*)$/, ' et $1');
const pMoi = () => gens().find(p => p.id === moi);
const simple = () => !complet && pMoi()?.simple;
const avis = (pid, id) => { const g = gout(pid, id); return `<div class="av">${[[1,'Aime'],[0,'Ça va'],[-1,'N’aime pas']].map(([v,t]) => `<button data-a="gout" data-p="${esc(pid)}" data-id="${esc(id)}" data-v="${v}" aria-pressed="${g === v}">${t}</button>`).join('')}</div>`; };
const menuTxt = c => { const k = contexte(c), m = lire('m:'+c) || {}; return k.off ? 'Pas de repas à la maison' : !actif(c) ? 'Personne à table' : plat(m.d)?.n || 'Aucun plat ne convient à tous'; };

function entete() {
  const p = pMoi(), T = {repas:'À table', courses:'Courses', gouts:'Les goûts', famille:'La famille'};
  $('#haut').innerHTML = !gens().length ? '' : `<div><h1>${simple() && vue === 'repas' ? 'Bonjour ' + esc(p.n) : T[vue]}</h1>${etat && etat !== 'À jour' ? `<span class="g pt">${esc(etat)}</span>` : ''}</div><button data-a="qui">${p ? esc(p.n) : 'Qui es-tu ?'}</button>`;
}
function rendre() {
  const act = document.activeElement, cle = act && act.dataset && act.closest('main') ? JSON.stringify({...act.dataset}) : null, defil = $('.jours')?.scrollLeft;
  entete();
  const vide = !gens().length, s = simple();
  if (s && !['repas','gouts'].includes(vue)) vue = 'repas';
  $('#nav').hidden = vide;
  $('#nav').innerHTML = (s ? [['repas','Mes repas'],['gouts','Mes goûts']] : [['repas','Repas'],['courses','Courses'],['gouts','Goûts'],['famille','Famille']]).map(([v,t]) => `<button data-a="vue" data-v="${v}" ${vue === v ? 'aria-pressed="true" aria-current="page"' : ''}>${t}</button>`).join('');
  $('#page').innerHTML = vide ? accueil() : s && vue === 'repas' ? vSimple() : {repas:vRepas, courses:vCourses, gouts:vGouts, famille:vFamille}[vue]();
  if (defil && $('.jours')) $('.jours').scrollLeft = defil;
  if (cle) [...document.querySelectorAll('main [data-a]')].find(e => JSON.stringify({...e.dataset}) === cle)?.focus({preventScroll:true});
}

function accueil() {
  if (lien) return `<div class="ac"><h1>À table</h1><p class="g">${esc(etat)}</p><button data-a="resync">Réessayer</button></div>`;
  return `<div class="ac"><h1>Qui mange à la maison ?</h1><p>Ajoute chaque personne, ses goûts et les jours où elle est là. Les menus se font tout seuls et changent quand quelqu’un vient ou s’absente.</p>
  <div class="table" style="margin-block:18px"><div class="ass" role="img" aria-label="Une assiette vide sur une nappe à carreaux"><strong>Le menu s’affichera ici</strong></div></div>
  <button class="p" data-a="personne">Ajouter la première personne</button><button data-a="exemple">Essayer avec une famille d’exemple</button></div>`;
}

function vRepas() {
  const c = sel, k = contexte(c), m = lire('m:'+c) || {}, d = plat(m.d), qui = presents(c), tous = gens(), act = actif(c);
  const j = d && act ? juger(d, qui) : null, moitie = Math.ceil(tous.length/2);
  const siege = p => { const la = estLa(p, c); return `<button data-a="la" data-p="${esc(p.id)}" aria-pressed="${la}" class="${la ? '' : 'non'}" style="color:var(--ink);background:var(--bg)">${tete(p)}${esc(p.n)}<small>${la ? 'est là' : 'absent'}</small></button>`; };
  const cote = (x, t) => { const e = plat(x); return e && act ? `<button data-a="fiche" data-c="${c}" data-id="${esc(x)}">${t} : ${esc(e.n)}</button>` : ''; };
  const jours = Array.from({length:14}, (_,i) => decale(auj(), i));
  return (lire('s:'+EX) ? `<div class="bl al li e"><span>Famille d’exemple, pour essayer.</span><button data-a="vider" style="color:#2b0f1a;background:#fff;border-color:#2b0f1a">Créer la mienne</button></div>` : '') +
  `<div class="jours">${jours.map(x => `<button data-a="jour" data-v="${x}" aria-pressed="${c.slice(0,10) === x}" aria-label="${titreC(x+'m').replace(' midi','')}"><span>${JOURS[jourSem(x)].slice(0,3)}</span><b>${+x.slice(8)}</b></button>`).join('')}</div>
  <div class="seg"><button data-a="soir" data-v="m" aria-pressed="${!estSoir(c)}">Midi</button><button data-a="soir" data-v="s" aria-pressed="${estSoir(c)}">Soir</button></div>
  <div class="table"><div class="gens">${tous.slice(0,moitie).map(siege).join('')}</div>
  <button class="ass ${d && d.n.length > 30 ? 'long' : ''}" data-a="${d && act ? 'fiche' : 'choisir'}" data-c="${c}" data-id="${esc(m.d)}" ${act ? '' : 'disabled'}><strong>${esc(menuTxt(c))}</strong>${d && act ? `<span>${duree(d.min)}, voir la recette</span>` : ''}</button>
  <div class="gens">${tous.slice(moitie).map(siege).join('')}</div></div>
  ${!act ? '' : `<div class="li" style="margin-top:14px"><button class="p" data-a="choisir" data-c="${c}">Changer de plat</button>${cote(m.e,'Entrée')}${cote(m.s,'Dessert')}</div>
  ${j && j.ko.length ? `<div class="bl al"><p><b>Attention.</b> ${j.ko.map(x => esc(x.p.n + ' : ' + x.quoi.join(', '))).join('. ')}</p></div>` : ''}
  ${!d ? '<div class="bl al"><p>Les allergies et régimes réunis à cette table ne laissent aucun plat. Ajoute un plat maison qui va à tout le monde, dans Goûts.</p></div>' : ''}
  ${j && (j.adapte.length || j.contre.length || j.fans.length || m.why) ? `<div class="bl">${j.adapte.map(x => `<p><b>${esc(x.p.n)}</b> : ${esc(x.txt)}</p>`).join('')}${j.contre.map(x => `<p><b>${esc(x.p.n)}</b> n’aime pas trop : ${esc(x.quoi.join(', '))}</p>`).join('')}${j.fans.length ? `<p>Plat aimé par ${esc(noms(j.fans))}</p>` : ''}${m.why ? `<p class="g pt">Changé tout seul. ${esc(m.why)}.</p>` : ''}</div>` : ''}`}
  <h2>Ce repas</h2><div class="li">${Object.entries(CTX).map(([v,t]) => `<button data-a="ctx" data-v="${v}" aria-pressed="${!k.off && k.ctx === v}">${t}</button>`).join('')}<button data-a="off" aria-pressed="${k.off}">On ne mange pas ici</button></div>
  <div class="li e" style="margin-top:14px"><span><b>Invités en plus</b><br><span class="g pt">Demande-leur leurs allergies.</span></span><span class="li" style="align-items:center"><button data-a="inv" data-v="-1" aria-label="Un invité de moins">−</button><b style="min-width:26px;text-align:center">${k.g}</b><button data-a="inv" data-v="1" aria-label="Un invité de plus">+</button></span></div>
  <h2>Les 7 prochains jours</h2><ul class="rg">${jours.slice(0,7).map(x => `<li><div><h3>${titreC(x+'m').replace(' midi','')}</h3>${['m','s'].map(z => `<button class="sem" data-a="aller" data-v="${x+z}"><span class="g">${z === 'm' ? 'Midi' : 'Soir'}</span><span><b>${esc(menuTxt(x+z))}</b><span class="g pt">${esc(noms(presents(x+z)))}</span></span></button>`).join('')}</div></li>`).join('')}</ul>
  <button data-a="refaire">Proposer d’autres menus</button>`;
}

function vSimple() {
  const p = pMoi();
  return `<p>Dis quand tu viens. Le menu s’adapte à toi.</p><div class="sm">${creneaux(7).filter(c => !contexte(c).off).map(c => { const la = estLa(p, c), autres = presents(c).filter(x => x.id !== p.id), d = plat((lire('m:'+c)||{}).d);
    return `<div><h3>${titreC(c)}</h3><p style="margin:4px 0 0">${actif(c) ? esc(menuTxt(c)) : 'Rien de prévu'}</p>${autres.length ? `<span class="g pt">Avec ${esc(noms(autres))}</span>` : ''}
    <div class="dx"><button class="oui" data-a="viens" data-c="${c}" data-v="1" aria-pressed="${la}">Je viens</button><button data-a="viens" data-c="${c}" data-v="0" aria-pressed="${!la}">Je ne viens pas</button></div>${d && actif(c) ? `<button class="l" data-a="fiche" data-c="${c}" data-id="${esc(d.id)}">Voir la recette</button>` : ''}</div>`; }).join('')}</div><button class="l" data-a="complet">Voir toute l’application</button>`;
}

function vCourses() {
  const L = courses(nbCourses), aj = cles('a:'), fait = L.filter(l => l.reste < .001), faire = L.filter(l => l.reste >= .001);
  const ligne = (l, ok) => `<li class="${ok ? 'fait' : ''}"><div><label class="c"><input type="checkbox" data-a="coche" data-id="${l.id}" ${ok ? 'checked' : ''}><span><b>${esc(ING[l.id].n)}</b><br><span class="g pt">${esc(l.pour.join(', '))}</span></span></label></div><b>${fmtQte(l.id, ok ? l.q : l.reste)}</b></li>`;
  const man = k => { const a = lire(k); return `<li class="${a.ok ? 'fait' : ''}"><div><label class="c"><input type="checkbox" data-a="cocheaj" data-k="${esc(k)}" ${a.ok ? 'checked' : ''}><b>${esc(a.n)}</b></label></div><button class="l" data-a="suppraj" data-k="${esc(k)}" aria-label="Retirer ${esc(a.n)}">Retirer</button></li>`; };
  return `<div class="li">${[3,7,14].map(n => `<button data-a="nb" data-v="${n}" aria-pressed="${nbCourses === n}">${n} jours</button>`).join('')}</div>
  <form data-f="achat" class="li" style="margin-block:16px;flex-wrap:nowrap"><input id="achat" aria-label="Ajouter à la liste" placeholder="Ajouter : lessive, café…" maxlength="80" autocomplete="off"><button class="p">Ajouter</button></form>
  ${aj.length ? `<h2>Ajouté à la main</h2><ul class="rg">${aj.map(man).join('')}</ul>` : ''}
  ${Object.entries(RAYONS).map(([r,t]) => { const x = faire.filter(l => ING[l.id].r === r).sort((a,b) => ING[a.id].n.localeCompare(ING[b.id].n,'fr')); return x.length ? `<h2>${t}</h2><ul class="rg">${x.map(l => ligne(l)).join('')}</ul>` : ''; }).join('')}
  ${!faire.length ? '<div class="bl"><p>Tout est dans le panier pour cette période.</p></div>' : ''}
  <p class="g pt" style="margin-top:16px">Huile, sel, poivre et vinaigre ne sont pas comptés.</p>
  <button data-a="copier">Copier la liste</button>
  ${fait.length ? `<h2>Déjà pris</h2><ul class="rg">${fait.map(l => ligne(l,1)).join('')}</ul>` : ''}`;
}

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase();
function listeGouts() {
  const p = gens().find(x => x.id === goutDe), T = Object.values(tousPlats()), sert = new Set(T.flatMap(d => [...d.ing, ...(d.v ? d.v.ing : [])].map(i => i.id)));
  const ok = n => !filtre || norm(n).includes(norm(filtre)), parGout = (a,b) => (gout(p.id,a.id) ? 0 : 1) - (gout(p.id,b.id) ? 0 : 1) || a.n.localeCompare(b.n,'fr');
  const banal = ['sucre','farine','bouillon','ail','lait','beurre','pbrisee','pfeuil','ppizza','painmie','soja','vin','galveg','biscuit','lasagne','tortilla'];
  const al = Object.values(ING).filter(i => sert.has(i.id) && ok(i.n) && (filtre || !banal.includes(i.id))).sort(parGout), pl = T.filter(d => ok(d.n)).sort(parGout);
  const li = x => `<li><span><b>${esc(x.n)}</b>${x.maison ? `<br><button class="l pt" data-a="maison" data-k="${esc(x.id)}">Modifier</button>` : ''}</span>${avis(p.id, x.id)}</li>`;
  return `<h2>Les aliments</h2><ul class="gt">${al.map(li).join('') || '<li>Rien à ce nom.</li>'}</ul><h2>Les plats</h2><ul class="gt">${pl.map(li).join('') || '<li>Rien à ce nom.</li>'}</ul>`;
}
function vGouts() {
  const G = simple() ? [pMoi()] : gens();
  if (!G.some(p => p.id === goutDe)) goutDe = (G.find(p => p.id === moi) || G[0]).id;
  return `${G.length > 1 ? `<div class="li">${G.map(p => `<button data-a="goutde" data-v="${esc(p.id)}" aria-pressed="${p.id === goutDe}">${esc(p.n)}</button>`).join('')}</div>` : ''}
  <p style="margin-top:14px">Seulement ce qui compte. Le reste, c’est « Ça va ».</p>
  <input id="cherche" type="search" aria-label="Chercher un aliment ou un plat" placeholder="Chercher : poireaux, lasagnes…" value="${esc(filtre)}" autocomplete="off">
  ${simple() ? '' : '<div style="margin-top:12px"><button data-a="maison">Ajouter un plat de la famille</button></div>'}<div id="lg">${listeGouts()}</div>`;
}

function vFamille() {
  return `<ul class="rg">${gens().map(p => `<li>${tete(p)}<div><b>${esc(p.n)}</b><br><span class="g pt">${esc([...(p.al||[]).map(a => 'Allergie : ' + ALLERG[a].toLowerCase()), ...(p.re||[]).map(r => REGIMES[r]), p.simple ? 'Vue simple' : ''].filter(Boolean).join(', ') || 'Ni allergie ni régime')}</span></div><button data-a="personne" data-p="${esc(p.id)}">Modifier</button></li>`).join('')}</ul>
  <button class="p" data-a="personne">Ajouter quelqu’un</button>
  <h2>Relier les téléphones</h2>${lien ? `<p>${esc(etat || 'Relié')}. Envoie à chacun son lien : il ouvre l’app déjà à son nom.</p><ul class="rg">${gens().map(p => `<li><div><b>${esc(p.n)}</b></div><button data-a="inviter" data-p="${esc(p.id)}">Copier son lien</button></li>`).join('')}</ul><p class="g pt">Toute personne qui a le lien voit et modifie les repas et les allergies. À garder en famille.</p><button class="l" data-a="delier">Détacher ce téléphone</button>`
  : `<p>Pour l’instant, tout reste sur cet appareil.</p><button data-a="relier">Relier</button>`}
  <h2>À savoir</h2><p>Les plats qui contiennent un allergène signalé ne sont jamais proposés, mais l’app ne connaît ni les traces ni la composition des produits du commerce. Il faut toujours lire les étiquettes.</p>`;
}

/* Fenêtres */
const ouvrir = (titre, corps) => { $('#dlg').innerHTML = `<div class="hd"><h2 style="margin:0">${esc(titre)}</h2><button data-a="fermer">Fermer</button></div>${corps}`; if (!$('#dlg').open) $('#dlg').showModal(); $('#dlg').scrollTop = 0; };
const fermer = () => $('#dlg').open && $('#dlg').close();
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) fermer(); });

function dFiche(c, id) {
  const d = plat(id), q = quantites(d, c), j = juger(d, presents(c)), n = presents(c).length + contexte(c).g;
  ouvrir(d.n, `<p class="g">${titreC(c)}, ${n} personne${n > 1 ? 's' : ''}, ${duree(d.min)}</p>
  ${j.adapte.length ? `<div class="bl">${j.adapte.map(x => `<p><b>${esc(x.p.n)}</b> : ${esc(x.txt)}</p>`).join('')}</div>` : ''}
  <h3 style="margin-top:18px">Il faut</h3><div style="margin-top:8px">${Object.keys(q).map(i => `<div class="deux"><span>${esc(ING[i].n)}</span><b>${fmtQte(i, q[i])}</b></div>`).join('')}</div>
  ${d.rec.length ? `<h3 style="margin-top:22px">La recette</h3><ol>${d.rec.map(r => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}
  <h3 style="margin:22px 0 4px">Alors, c’était bon ?</h3>${(simple() ? [pMoi()] : gens()).map(p => `<p style="margin:12px 0 4px"><b>${esc(p.n)}</b></p>${avis(p.id, d.id)}`).join('')}`);
}
function dChoisir(c, cat = 'plat', q = '') {
  const L = classer(c, cat), actuel = (lire('m:'+c)||{})[{plat:'d',ent:'e',des:'s'}[cat]];
  const li = x => { const bad = x.j.ko[0], moins = x.j.contre[0]; return `<li><div><b>${esc(x.d.n)}</b><br><span class="g pt">${duree(x.d.min)}. ${bad ? 'Interdit pour ' + esc(bad.p.n + ' : ' + bad.quoi[0]) : moins ? esc(noms(x.j.contre.map(y => y.p))) + ' n’aime pas : ' + esc(moins.quoi[0]) : x.j.fans.length ? 'Aimé par ' + esc(noms(x.j.fans)) : 'Va à tout le monde'}</span></div>${bad ? '' : `<button data-a="prendre" data-c="${c}" data-cat="${cat}" data-id="${esc(x.d.id)}" ${x.d.id === actuel ? 'disabled' : ''}>${x.d.id === actuel ? 'Prévu' : 'Prendre'}</button>`}</li>`; };
  const res = () => { const f = norm($('#qp').value); $('#rp').innerHTML = (f ? L.filter(x => norm(x.d.n).includes(f)) : L.filter(x => !x.j.ko.length).slice(0,6)).map(li).join('') || '<li>Aucun plat à ce nom.</li>'; };
  ouvrir('Changer de plat', `${besoin(c,'des') ? `<div class="li" style="margin-bottom:12px">${[['ent','Entrée'],['plat','Plat'],['des','Dessert']].filter(x => besoin(c,x[0])).map(([v,t]) => `<button data-a="cat" data-c="${c}" data-v="${v}" aria-pressed="${cat === v}">${t}</button>`).join('')}</div>` : ''}
  <input id="qp" type="search" aria-label="Chercher un plat" placeholder="Chercher un plat précis" autocomplete="off"><ul class="rg" id="rp" style="margin-top:12px"></ul>`);
  $('#qp').oninput = res; res();
}
let brouillon = null;
function dPersonne(id) {
  brouillon = id ? structuredClone(lire('p:'+id)) : {id:idAlea(), n:'', age:'adulte', re:[], al:[], sem:[...RYTHMES.toujours[1]], col:gens().length, o:Date.now()};
  const p = brouillon, puce = (l, o) => Object.entries(o).map(([k,t]) => `<button type="button" data-a="puce" data-l="${l}" data-v="${k}" aria-pressed="${p[l].includes(k)}">${t}</button>`).join('');
  ouvrir(id ? p.n : 'Nouvelle personne', `<form data-f="personne"><label class="b" for="pn">Prénom</label><input id="pn" required maxlength="24" autocomplete="off" value="${esc(p.n)}">
  <label class="b" for="pa">C’est</label><select id="pa"><option value="adulte">Un adulte</option><option value="enfant">Un enfant</option><option value="senior">Un grand-parent</option></select>
  <label class="b">Quand est-ce qu’il ou elle mange ici ?</label><div class="li">${Object.entries(RYTHMES).map(([k,[t]]) => `<button type="button" data-a="rythme" data-v="${k}">${t}</button>`).join('')}</div><div class="sg" id="sg" style="margin-top:12px"></div>
  <label class="b">Allergies</label><div class="li">${puce('al', ALLERG)}</div>
  <label class="b">Régime</label><div class="li">${puce('re', REGIMES)}</div>
  <label class="c" style="margin-top:16px"><input type="checkbox" id="ps" ${p.simple ? 'checked' : ''}><span><b>Vue simple</b><br><span class="g pt">Juste le menu et « Je viens / Je ne viens pas »</span></span></label>
  <div class="li e" style="margin-top:20px"><button class="p">Enregistrer</button>${id ? '<button type="button" class="l" data-a="suppr">Retirer de la famille</button>' : ''}</div></form>`);
  $('#pa').value = p.age; $('#pa').onchange = e => { if (!id && e.target.value === 'senior') { $('#ps').checked = true; p.sem = [...RYTHMES.dimanche[1]]; grille(); } }; grille();
}
const grille = () => $('#sg').innerHTML = '<span></span>' + JOURS.map(j => `<b>${j.slice(0,2)}</b>`).join('') + ['Midi','Soir'].map((t,s) => `<span>${t}</span>` + JOURS.map((j,i) => { const on = !!brouillon.sem[i*2+s]; return `<button type="button" data-a="case" data-v="${i*2+s}" aria-pressed="${on}" aria-label="${j} ${t.toLowerCase()}">${on ? 'oui' : ''}</button>`; }).join('')).join('');

function dMaison(k) {
  brouillon = k ? structuredClone(lire(k)) : {n:'', min:40, ing:[], x:[], m:false, f:false, rec:''}; brouillon.k = k || 'x:' + idAlea();
  const p = brouillon;
  ouvrir(k ? p.n : 'Plat de la famille', `<form data-f="maison"><label class="b" for="mn">Nom du plat</label><input id="mn" required maxlength="60" autocomplete="off" value="${esc(p.n)}">
  <label class="b" for="mt">Temps total</label><select id="mt">${[15,25,40,60,90,150].map(m => `<option value="${m}">${duree(m)}</option>`).join('')}</select>
  <label class="b" for="mi">Ajouter un ingrédient</label><select id="mi"><option value="">Choisir…</option>${Object.values(ING).sort((a,b) => a.n.localeCompare(b.n,'fr')).map(i => `<option value="${i.id}">${esc(i.n)}</option>`).join('')}</select><div id="ml"></div>
  <label class="b">Contient aussi (allergènes)</label><div class="li">${Object.entries(ALLERG).map(([a,t]) => `<button type="button" data-a="puce" data-l="x" data-v="${a}" aria-pressed="${p.x.includes(a)}">${t}</button>`).join('')}</div>
  <label class="c" style="margin-top:12px"><input type="checkbox" id="mm" ${p.m ? 'checked' : ''}>Facile à mâcher</label><label class="c"><input type="checkbox" id="mf" ${p.f ? 'checked' : ''}>Plat de fête</label>
  <label class="b" for="mr">Recette ou astuce</label><textarea id="mr" rows="4" maxlength="1500">${esc(p.rec)}</textarea>
  <div class="li e" style="margin-top:18px"><button class="p">Enregistrer</button>${k ? '<button type="button" class="l" data-a="supprmaison">Supprimer</button>' : ''}</div></form>`);
  $('#mt').value = p.min; $('#mi').onchange = e => { const i = e.target.value; if (i && !p.ing.some(x => x.id === i)) p.ing.push({id:i, q:ING[i].u === 'pc' ? 1 : 100}); e.target.value = ''; ingr(); }; ingr();
}
const ingr = () => { $('#ml').innerHTML = brouillon.ing.length ? '<p class="g pt" style="margin-top:10px">Quantité pour un adulte</p>' + brouillon.ing.map((i,n) => `<div class="deux" style="grid-template-columns:1fr 96px 34px auto;align-items:center"><span>${esc(ING[i.id].n)}</span><input type="number" id="q${n}" data-n="${n}" min="0.05" step="any" value="${+i.q}" aria-label="Quantité de ${esc(ING[i.id].n)}"><span>${ING[i.id].u === 'pc' ? '' : ING[i.id].u}</span><button type="button" class="l" data-a="oteing" data-v="${n}">Ôter</button></div>`).join('') : '<p class="g pt" style="margin-top:10px">Aucun ingrédient pour l’instant.</p>'; };
document.addEventListener('input', e => {
  if (e.target.id === 'cherche') { filtre = e.target.value; $('#lg').innerHTML = listeGouts(); }
  if (e.target.dataset.n !== undefined && brouillon?.ing) brouillon.ing[e.target.dataset.n].q = Math.max(+e.target.value || 0, .05);
});

function dRelier() {
  if (/claude/.test(location.hostname)) return ouvrir('Relier les téléphones', '<p>Cette page est un aperçu. Le partage fonctionne depuis la version installée sur ton site.</p>');
  if (lire('s:'+EX)) return ouvrir('Relier les téléphones', '<p>Tu utilises la famille d’exemple. Crée d’abord la tienne, depuis Repas.</p>');
  ouvrir('Relier les téléphones', `<p>À faire une seule fois, par une seule personne. Le script à installer s’appelle serveur.gs.</p><form data-f="relier"><label class="b" for="ra">Adresse de l’application Web</label><input id="ra" required placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"><label class="b" for="rc">Code famille</label><input id="rc" required autocomplete="off"><p id="re" class="g" style="margin-top:10px"></p><button class="p">Relier</button></form>`);
}
function copier(t, ok) {
  const repli = () => ouvrir('À copier', `<textarea id="cp" rows="9" readonly>${esc(t)}</textarea>`);
  try { navigator.clipboard.writeText(t).then(() => toast(ok), repli); } catch { repli(); }
}
function exemple() {
  const P = (id,n,age,ry,o,x) => ['p:'+id, {id, n, age, sem:[...RYTHMES[ry][1]], al:[], re:[], col:o, o, ...x}];
  moi = 'ex1'; S = {}; attente = {};
  changer([['s:'+EX, 1], P('ex1','Claire','adulte','toujours',0), P('ex2','Marc','adulte','soirs',1), P('ex3','Zoé','enfant','soirs',2,{re:['vege']}), P('ex4','Tom','enfant','soirs',3), P('ex5','Mamie Jo','senior','dimanche',4,{re:['mache'],simple:true}), P('ex6','Papi René','senior','dimanche',5,{re:['mache'],simple:true}),
    ['g:ex4:champignon',-1],['g:ex4:epinard',-1],['g:ex4:bolo',1],['g:ex2:endive',-1],['g:ex5:blanquette',1],['g:ex6:curry',-1],['g:ex6:hachis',1],['g:ex1:saumon',1],['g:ex3:lasagnev',1]], '', true);
}

/* Actions */
const A = {
  vue: b => { vue = b.v; $('#toast').hidden = true; rendre(); scrollTo(0,0); }, jour: b => { sel = b.v + sel[10]; rendre(); }, soir: b => { sel = sel.slice(0,10) + b.v; rendre(); },
  aller: b => { sel = b.v; rendre(); scrollTo({top:0}); },
  la: b => { const p = lire('p:'+b.p), v = !estLa(p, sel); changer([['r:'+sel+':'+p.id, v]], p.n + (v ? ' est là' : ' n’est pas là')); },
  viens: b => { const p = pMoi(), v = b.v === '1'; if (estLa(p, b.c) !== v || lire('r:'+b.c+':'+p.id) === null) changer([['r:'+b.c+':'+p.id, v]], v ? 'C’est noté, tu viens' : 'C’est noté, tu ne viens pas'); },
  ctx: b => { const m = lire('m:'+sel) || {}; changer([['k:'+sel, {...(lire('k:'+sel)||{}), ctx:b.v, off:false}], ...(m.d ? [['m:'+sel, {...m, man:'', why:undefined}]] : [])], CTX[b.v]); },
  off: () => { const k = lire('k:'+sel) || {}; changer([['k:'+sel, {...k, off:!k.off}]], k.off ? 'Repas à la maison' : 'Pas de repas ici'); },
  inv: b => { const k = lire('k:'+sel) || {}, g = Math.min(30, Math.max(0, (k.g||0) + +b.v)); changer([['k:'+sel, {...k, g}]], g + (g > 1 ? ' invités' : ' invité')); },
  refaire: () => { changer([['s:graine', idAlea()], ...creneaux(14).filter(c => lire('m:'+c) && !lire('m:'+c).man).map(c => ['m:'+c, null])], 'Nouveaux menus, tes choix sont gardés'); },
  choisir: b => dChoisir(b.c), cat: b => dChoisir(b.c, b.v), fiche: b => dFiche(b.c, b.id),
  prendre: b => { const m = {...(lire('m:'+b.c)||{})}, ch = {plat:'d',ent:'e',des:'s'}[b.cat]; m[ch] = b.id; m.man = [...new Set((m.man||'') + ch)].join(''); if (ch === 'd') delete m.why; fermer(); changer([['m:'+b.c, m]], plat(b.id).n); },
  gout: (b, el) => { const v = +b.v; changer([['g:'+b.p+':'+b.id, v]], lire('p:'+b.p).n + (v > 0 ? ' aime' : v < 0 ? ' n’aime pas' : ' : ça va')); if (el.closest('dialog')) el.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === el)); },
  goutde: b => { goutDe = b.v; rendre(); }, maison: b => dMaison(b.k), personne: b => dPersonne(b.p),
  nb: b => { nbCourses = +b.v; rendre(); },
  coche: b => { const l = courses(nbCourses).find(x => x.id === b.id), deja = (lire('c:'+b.id)||[]).filter(x => x.slice(0,10) >= auj()), ok = l.reste >= .001; changer([['c:'+b.id, ok ? [...new Set([...deja, ...l.cles])] : deja.filter(x => !l.cles.includes(x))]], '', true); },
  cocheaj: b => { const a = lire(b.k); changer([[b.k, {...a, ok:!a.ok}]], '', true); }, suppraj: b => changer([[b.k, null]], 'Retiré'),
  copier: () => { const L = courses(nbCourses).filter(l => l.reste >= .001); copier([...cles('a:').map(lire).filter(a => !a.ok).map(a => '- ' + a.n), ...Object.entries(RAYONS).flatMap(([r,t]) => { const x = L.filter(l => ING[l.id].r === r); return x.length ? ['', t, ...x.map(l => '- ' + ING[l.id].n + ' : ' + fmtQte(l.id, l.reste))] : []; })].join('\n').trim(), 'Liste copiée'); },
  annuler: () => { if (!annule) return; Object.entries(annule).forEach(([k,v]) => poser(k, v)); annule = null; sauver(); rendre(); envoyer(); toast('Annulé'); },
  fermer, exemple, relier: dRelier, resync: synchro,
  vider: () => { S = {}; attente = {}; rev = 0; moi = null; goutDe = null; sauver(); rendre(); dPersonne(); },
  qui: () => ouvrir('Qui es-tu ?', `<div class="li">${gens().map(p => `<button data-a="jesuis" data-v="${esc(p.id)}" aria-pressed="${p.id === moi}">${esc(p.n)}</button>`).join('')}</div>`),
  jesuis: b => { moi = b.v; complet = false; goutDe = b.v; vue = 'repas'; sauver(); fermer(); rendre(); scrollTo(0,0); }, complet: () => { complet = true; rendre(); scrollTo(0,0); },
  puce: (b, el) => { const l = brouillon[b.l], i = l.indexOf(b.v); i < 0 ? l.push(b.v) : l.splice(i,1); el.setAttribute('aria-pressed', i < 0); },
  rythme: b => { brouillon.sem = [...RYTHMES[b.v][1]]; grille(); }, case: b => { brouillon.sem[b.v] = brouillon.sem[b.v] ? 0 : 1; grille(); $(`#sg [data-v="${b.v}"]`).focus(); },
  suppr: () => { fermer(); changer([['p:'+brouillon.id, null]], brouillon.n + ' est retiré'); },
  supprmaison: () => { fermer(); changer([[brouillon.k, null]], 'Plat supprimé'); }, oteing: b => { brouillon.ing.splice(b.v,1); ingr(); },
  inviter: b => copier(location.origin + location.pathname + '#f=' + lien.id + '.' + lien.code + '&moi=' + encodeURIComponent(b.p), 'Lien copié, à envoyer à ' + lire('p:'+b.p).n),
  delier: () => { lien = null; rev = 0; etat = ''; loc.set('lien', null); try { history.replaceState(null, '', location.pathname); } catch {} rendre(); toast('Ce téléphone est détaché. Les repas restent dessus.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b.dataset, b); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'achat') { const n = $('#achat').value.trim(); if (n) { $('#achat').value = ''; changer([['a:'+idAlea(), {n}]], '', true); $('#achat').focus(); } }
  if (f === 'personne') { const p = brouillon; p.n = $('#pn').value.trim(); if (!p.n) return; p.age = $('#pa').value; p.simple = $('#ps').checked; const neuf = !lire('p:'+p.id); if (!gens().length) moi = p.id; fermer(); if (vue === 'repas' && neuf) vue = 'famille'; changer([['p:'+p.id, p]], p.n + (neuf ? ' est à table' : ' est à jour')); }
  if (f === 'maison') { const {k, ...x} = brouillon; x.n = $('#mn').value.trim(); if (!x.n) return; if (!x.ing.length) { $('#ml').innerHTML = '<p class="bl al">Ajoute au moins un ingrédient, pour les courses et les allergies.</p>'; $('#mi').focus(); return; } x.min = +$('#mt').value; x.m = $('#mm').checked; x.f = $('#mf').checked; x.rec = $('#mr').value.trim(); fermer(); changer([[k, x]], x.n + ' est enregistré'); }
  if (f === 'relier') {
    const a = /^https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec$/.exec($('#ra').value.trim()), c = $('#rc').value.trim();
    if (!a || !/^[0-9a-f]{32}$/.test(c)) { $('#re').textContent = 'L’adresse doit finir par /exec et le code fait 32 caractères.'; return; }
    $('#re').textContent = 'Connexion…'; lien = {id:a[1], code:c}; rev = 0; Object.keys(S).forEach(k => attente[k] = 1); await synchro();
    if (etat === 'À jour') { loc.set('lien', lien); fermer(); rendre(); toast('Relié. Envoie les liens à la famille.'); } else { lien = null; $('#re').textContent = 'Échec : ' + etat + '.'; etat = ''; entete(); }
  }
});

/* Démarrage : menus passés oubliés après 60 jours */
{ const lim = decale(auj(), -60); for (const k in S) { const d = /^[mkr]:(\d{4}-\d\d-\d\d)/.exec(k); if (d && d[1] < lim) { delete S[k]; delete attente[k]; } } }
if (gens().length && !lien) ajuster(poser);
sauver(); rendre(); synchro();
}
