{
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idAlea = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b%36).toString(36)).join('') + Date.now().toString(36).slice(-3);
const COUL = ['#d8392b','#1f4fbf','#532a66','#1c7d4d','#b8560f','#a3265b','#0b6b84','#17265c'];
const EX = 'exemple';

/* Sauvegarde sur le téléphone */
const loc = {plein:false, get(k){ try { return JSON.parse(localStorage.getItem('repas.'+k)); } catch { return null; } }, set(k,v){ try { localStorage.setItem('repas.'+k, JSON.stringify(v)); this.plein = false; } catch { this.plein = true; } }};
let moi = loc.get('moi'), lien = loc.get('lien'), attente = loc.get('attente') || {}, rev = loc.get('rev') || 0;
S = trier(loc.get('S'));
if (!attente || typeof attente !== 'object') attente = {}; if (!lien || !lien.id || !lien.code) lien = null;
const h = new URLSearchParams(location.hash.slice(1)), inv = /^([\w-]{20,200})\.([0-9a-f]{32})$/.exec(h.get('f') || '');
if (inv && (!lien || lien.id !== inv[1] || lien.code !== inv[2])) {
  if (Object.keys(S).length) loc.set('avant', S);
  S = {}; attente = {}; rev = 0; lien = {id:inv[1], code:inv[2]}; loc.set('lien', lien);
}
if (h.get('moi') && inv) moi = h.get('moi').slice(0,40);
const sauver = () => { loc.set('S', S); loc.set('attente', attente); loc.set('rev', rev); loc.set('moi', moi); };

/* Vue courante */
const auj = () => isoJour(new Date());
let vue = 'repas', sel = null, lot3 = false, rdvCourses = null, filtre = '', goutDe = null, serie = null, etat = lien ? 'Connexion…' : '';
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
  let ch = []; try { if (gens().length) ch = ajuster(poser, true); } catch (e) { console.error(e); }
  annule = lot; lot = null; sauver(); rendre(); envoyer();
  if (loc.plein) return toast('La mémoire du téléphone est pleine, retire des photos');
  if (!muet) toast(msg + (ch.length ? '. ' + (ch.length > 1 ? ch.length + ' repas adaptés' : 'Repas adapté : ' + titreC(ch[0])) : ''), true);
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
    r.items.forEach(([k,brut,t]) => { const v = propre(k, brut); if (v === undefined) return; if (!S[k] || !attente[k] || t > S[k].t) { if (JSON.stringify(S[k]) !== JSON.stringify({v,t})) neuf = true; S[k] = {v,t}; delete attente[k]; } });
    rev = r.rev; etat = 'À jour';
    const av = Object.keys(attente).length; try { if (gens().length) ajuster(poser); } catch (e) { console.error(e); } if (Object.keys(attente).length > av) { encore = true; neuf = true; }
    sauver(); if ((neuf || !$('#page').firstChild) && !$('main input:focus')) rendre();
  } catch (e) { etat = e === 'code' ? 'Code famille refusé' : 'Hors ligne, tout partira plus tard'; if (!gens().length) rendre(); }
  clearTimeout(to); encours = false; entete();
  if (encore) { encore = false; envoyer(); }
}
setInterval(() => { if (!document.hidden) synchro(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (gens().length && !lien) { try { ajuster(poser); } catch (e) { console.error(e); } sauver(); } rendre(); synchro(); } });

const ICONE = {'repas': '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-7h-2.5V7c0-2.5 1.2-4 2.5-4z"/>', 'courses': '<path d="M4 9h16l-1.6 10a2 2 0 0 1-2 1.7H7.600a2 2 0 0 1-2-1.700zM8.500 9l2-5.500M15.500 9l-2-5.500M10 13v4M14 13v4"/>', 'gouts': '<path d="M12 20.500C5 16 3 12.300 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.300-2 7-9 11.500z"/>', 'famille': '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14c2.200.8 3.500 2.900 3.500 6"/>'};
/* Deux onglets ouverts : le plus récent gagne, rien n'est écrasé. */
addEventListener('storage', e => { if (e.key !== 'repas.S' || !e.newValue) return; try { const N = trier(JSON.parse(e.newValue)); for (const k in N) if (!S[k] || N[k].t > S[k].t) S[k] = N[k]; if (!$('main input:focus') && !$('#dlg').open) rendre(); } catch {} });
/* Une erreur imprévue ne doit jamais laisser un écran figé. */
addEventListener('error', e => { console.error(e.error); if (!$('#page').firstChild) panne(); });
addEventListener('unhandledrejection', e => console.error(e.reason));
const panne = () => { $('#page').innerHTML = '<div class="vide"><h2>Petit souci</h2><p>Tes données sont toujours là.</p><button class="p plein" data-a="retour">Revenir à l’accueil</button><button class="plein" data-a="sauvegarde">Copier ma sauvegarde</button></div>'; };

/* Petits morceaux */
const jourTxt = c => { const n = Math.round((dateDe(c)-dateDe(auj()))/864e5), d = dateDe(c); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : JOURS[jourSem(c)] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; };
const titreC = c => jourTxt(c) + (estSoir(c) ? ' soir' : ' midi');
const tete = p => `<i class="t" style="background:${COUL[(p.col||0) % COUL.length]}">${esc([...p.n][0] || '?').toUpperCase()}</i>`;
const duree = m => m < 60 ? m + ' min' : Math.floor(m/60) + ' h' + (m%60 ? ' ' + String(m%60).padStart(2,'0') : '');
const noms = l => l.map(p => p.n).join(', ').replace(/, ([^,]*)$/, ' et $1');
const pMoi = () => gens().find(p => p.id === moi);
const simple = () => !!pMoi()?.simple;
const boutons = (pid, id, act, petit) => { const g = lire('g:'+pid+':'+id); return `<div class="av ${petit ? 's' : ''}">${GOUTS.map(([v,t]) => `<button data-a="${act}" data-p="${esc(pid)}" data-id="${esc(id)}" data-v="${v}" aria-pressed="${g === v}">${t}</button>`).join('')}</div>`; };
const nbT = c => presents(c).length + contexte(c).g;
const menuTxt = c => { const m = lire('m:'+c) || {}, d = plat(m.d); return contexte(c).off ? 'Pas de repas à la maison' : !actif(c) ? 'Personne à table' : !d ? 'Aucun plat ne convient à tous' : m.r ? 'Restes : ' + d.n : d.n; };
const nomRdv = e => e.n || (e.de === e.a ? 'Repas en famille' : 'Séjour');
const court = c => { const d = dateDe(c); return JOURS[jourSem(c)].slice(0,3).toLowerCase() + '. ' + d.getDate() + ' ' + MOIS[d.getMonth()]; };
const quand = e => e.de === e.a ? titreC(e.de) : 'Du ' + court(e.de) + ' au ' + court(e.a);
const deco = t => `<div class="im">${SVG(COMPO[t]({id:'x', ing:[]}, [PAP.orange, PAP.vert]))}</div>`;
const objet = id => plat(id) || ING[id];

function entete() {
  const p = pMoi(), T = {repas:'À table', courses:'Courses', gouts:'Les goûts', famille:'La famille'};
  $('#haut').innerHTML = !gens().length ? '' : `<div><h1>${T[vue]}</h1>${etat && etat !== 'À jour' ? `<span class="g pt">${esc(etat)}</span>` : ''}</div><button class="${p ? 'rond' : ''}" data-a="qui" aria-label="${p ? esc(p.n) + ', changer de personne' : ''}">${p ? tete(p) : 'Qui es-tu ?'}</button>`;
}
function rendre() { try { dessiner(); window.demarre = true; } catch (e) { console.error(e); window.demarre = true; panne(); } }
function dessiner() {
  const act = document.activeElement, cle = act && act.dataset && act.closest('main') ? JSON.stringify({...act.dataset}) : null;
  const vide = !gens().length, s = simple(); document.documentElement.classList.toggle('grand', s);
  if (s && vue === 'famille') vue = 'repas';
  entete();
  $('#nav').hidden = vide;
  $('#nav').innerHTML = [['repas','Repas'],['courses','Courses'],['gouts','Goûts'],...(s ? [] : [['famille','Famille']])].map(([v,t]) => `<button data-a="vue" data-v="${v}" aria-pressed="${vue === v}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[v]}</svg>${t}</button>`).join('');
  $('#page').innerHTML = vide ? accueil() : {repas:vRepas, courses:vCourses, gouts:vGouts, famille:vFamille}[vue]();
  if (cle) [...document.querySelectorAll('main [data-a]')].find(e => JSON.stringify({...e.dataset}) === cle)?.focus({preventScroll:true});
}

function accueil() {
  if (lien) return `<div class="vide" style="padding-top:60px"><h1>À table</h1><p class="g">${esc(etat)}</p><button data-a="resync">Réessayer</button></div>`;
  return `<div class="vide acc" style="background:${PAP.bleu};color:#fff"><h1>À table<br>en famille</h1><p>Qui vient, qui aime quoi,<br>et le menu se fait tout seul.</p>${deco('cocotte')}<button class="p plein" data-a="personne">Commencer</button><button class="l" data-a="exemple">Voir un exemple</button><button class="l" data-a="recuperer">J’ai une sauvegarde</button></div>`;
}

/* Accueil : une question s'il y en a une, le prochain repas, puis la suite, une ligne par repas. */
function vRepas() {
  const L = prevus(), ex = lire('s:'+EX) ? `<div class="bl fin li e" style="flex-wrap:nowrap"><span>Exemple</span><button class="l" data-a="vider">Créer la mienne</button></div>` : '';
  if (!L.length) return ex + `<div class="vide acc" style="background:${PAP.soleil};color:#1a1320;margin-top:0"><h2>Quand mangez-vous ensemble ?</h2><p>Un dimanche ou une semaine de vacances.</p>${deco('volaille')}<button class="p plein" data-a="rdv">Prévoir un repas ou un séjour</button></div>`;
  const futurs = L.filter(c => !(c === auj()+'m' && new Date().getHours() >= 15));
  if (!sel || !L.includes(sel)) sel = futurs.find(actif) || futurs[0] || L[0];
  const p = pMoi(), attend = p && !p.ici && rdvs().find(e => (e.inv||[]).includes(p.id) && !reponse(e, p));
  const passe = p && !attend && cles('m:').map(k => k.slice(2)).filter(c => c < auj()+(new Date().getHours() >= 15 ? 'n' : 'a') && c >= decale(auj(),-3) && (p.ici || lire('r:'+c+':'+p.id) || cles('e:').some(k => { const e = lire(k), q = lire('q:'+k.slice(2)+':'+p.id); return e.de <= c && c <= e.a && (e.inv||[]).includes(p.id) && (!q || q.v === 'oui'); }))).sort().reverse().map(c => plat(lire('m:'+c).d)).find(d => d && lire('g:'+p.id+':'+d.id) === null);
  const q = attend ? `<div class="bl"><h3>${esc(p.n)}, tu viens ?</h3><span class="g pt">${esc(nomRdv(attend))}. ${quand(attend)}</span>${repBtn(attend, p)}</div>`
    : passe ? `<div class="bl"><h3 style="margin-bottom:12px">C’était bon, ${esc(passe.n.toLowerCase())} ?</h3>${boutons(p.id, passe.id, 'gout', 1)}</div>` : '';
  let ev = null, jr = null;
  const liste = L.map(c => { const e = rdvDe(c), id = e ? e.id : 'q', m = lire('m:'+c) || {}, d = plat(m.d), act = actif(c); let h = '';
    if (id !== ev) { ev = id; jr = null; h += `<h2 style="margin-bottom:2px">${esc(e ? nomRdv(e) : 'Tous les jours')}</h2>${e ? `<span class="g">${quand(e)}</span><div class="deux2" style="margin-top:14px"><button data-a="venue" data-e="${esc(e.id)}">Qui vient ?</button><button data-a="carte" data-e="${esc(e.id)}">Voir la carte</button></div>` : ''}`; }
    if (c.slice(0,10) !== jr) { jr = c.slice(0,10); h += `<h3 class="jr">${jourTxt(c)}</h3>`; }
    return h + `<button class="sem" data-a="aller" data-v="${c}" aria-pressed="${c === sel}">${d && act ? vignette(d) : '<span class="vg" style="background:var(--carte)"></span>'}<span><span class="g pt">${estSoir(c) ? 'Soir' : 'Midi'}</span><b>${esc(menuTxt(c))}</b></span><span class="g chev" style="display:flex;align-items:center;gap:10px">${act ? nbT(c) : ''}</span></button>`; }).join('');
  return ex + q + hero(sel) + liste + `<button class="plein" data-a="rdv" style="margin-top:28px">Prévoir un autre repas</button>${simple() ? '' : '<button class="l" data-a="refaire" style="width:100%">Refaire tous les menus</button>'}`;
}
function hero(c) {
  const k = contexte(c), m = lire('m:'+c) || {}, d = plat(m.d), act = actif(c), qui = presents(c), j = d && act ? juger(d, qui) : null, n = nbT(c);
  const N = j ? [...j.adapte.map(x => [x.p, x.txt]), ...j.refus.map(x => [x.p, 'ne mange pas : ' + x.quoi.join(', ')]), ...j.contre.map(x => [x.p, 'bof : ' + x.quoi.join(', ')])] : [];
  const bon = d && act, f = bon ? fondDe(d) : PAP.ciel, ph = bon && photo(d.id), e = ph ? '#fff' : encre(f);
  const cote = act ? [['Entrée',m.e],['Dessert',m.s]].filter(x => plat(x[1])).map(([t,x]) => `<button class="chev" data-a="fiche" data-c="${c}" data-id="${esc(x)}">${vignette(plat(x))}<div><span class="g pt">${t}</span><br>${esc(plat(x).n)}</div></button>`).join('') : '';
  return `<section class="hero ${ph ? 'ph' : ''}" style="background:${f};color:${e};--hc:#fff;--hi:${e};--hb:${e === '#fff' ? '#111' : '#fff'}"><div class="haut"><span>${titreC(c)}</span><span>${bon && !m.r ? duree(d.min) : ''}</span></div>
  <div class="im">${bon ? image(d) : SVG(COMPO.cocotte({id:'x',ing:[]}, [PAP.creme]))}</div><div class="tx"><h2>${esc(menuTxt(c))}</h2>${bon && (m.r || VEILLE.has(d.id)) ? `<span>${m.r ? 'Cuisiné la veille, à réchauffer' : 'Peut se préparer la veille'}</span>` : ''}
  <button class="tetes" data-a="regler" data-c="${c}" aria-label="${n} à table, modifier">${qui.slice(0,7).map(tete).join('')}<span>${n ? n + ' à table' : 'Ajouter quelqu’un'}</span></button>
  ${bon ? `<div class="deux2"><button data-a="autre" data-c="${c}">Autre idée</button><button class="p" data-a="fiche" data-c="${c}" data-id="${esc(d.id)}">La recette</button></div>` : !d && act ? '<p>Les allergies et régimes réunis ne laissent aucun plat. Ajoute un plat maison qui va à tous, dans Goûts.</p>' : ''}</div></section>
  ${j && j.ko.length ? `<div class="bl al"><b>Attention.</b> ${j.ko.map(x => esc(x.p.n + ' : ' + x.quoi.join(', '))).join('. ')}</div>` : ''}
  <div class="grp">${N.map(([p,t]) => `<div>${tete(p)}<div><b>${esc(p.n)}</b> <span class="g">${esc(t)}</span></div></div>`).join('')}${cote}<button class="chev" data-a="regler" data-c="${c}">Régler ce repas</button></div>${m.why && act ? `<p class="g pt">Changé tout seul. ${esc(m.why)}.</p>` : ''}`;
}
function dCarte(id) {
  const e = rdvs().find(x => x.id === id); if (!e) return; let jr = '';
  ouvrir('La carte', `<div class="menu"><h2>${esc(nomRdv(e))}</h2><span class="g">${quand(e)}</span>${creneauxRdv(e).filter(actif).map(c => { const m = lire('m:'+c)||{}, h = jr === c.slice(0,10) ? '' : `<h3>${jourTxt(c)}</h3>`; jr = c.slice(0,10); return h + `<div style="margin-top:14px"><span class="g pt">${estSoir(c) ? 'Le soir' : 'À midi'}</span>${m.r || !plat(m.d) ? `<b>${esc(menuTxt(c))}</b>` : [m.e,m.d,m.s].map(plat).filter(Boolean).map(d => `<b>${esc(d.n)}</b>`).join('')}</div>`; }).join('')}</div><button class="p plein" data-a="copcarte" data-e="${esc(id)}">Copier pour la famille</button>`); $('#dlg').scrollTop = 0;
}
const repBtn = (e, p) => { const q = reponse(e, p); return `<div class="seg ${q ? '' : 'q'}">${[['oui','Oui'],...(e.de === e.a ? [] : [['partie','Une partie']]),['non','Non']].map(([v,t]) => `<button data-a="repond" data-e="${esc(e.id)}" data-p="${esc(p.id)}" data-v="${v}" class="${!q && v === 'oui' ? 'p' : ''}" aria-pressed="${!!q && q.v === v}">${t}</button>`).join('')}</div>`; };

function vCourses() {
  const E = rdvs(), choix = [...E.map(e => [e.id, nomRdv(e)]), ...(quotidien() ? [['q','Tous les jours']] : [])], aj = cles('a:');
  if (!choix.some(x => x[0] === rdvCourses)) rdvCourses = choix[0]?.[0] || null;
  const S0 = slotsCourses(), L = courses(S0), fait = L.filter(l => l.reste < .001), faire = L.filter(l => l.reste >= .001);
  const ligne = (l, ok) => `<li class="${ok ? 'fait' : ''}"><div><label class="c"><input type="checkbox" data-a="coche" data-id="${l.id}" ${ok ? 'checked' : ''}><span>${esc(ING[l.id].n)}</span></label></div><b>${fmtQte(l.id, ok ? l.q : l.reste)}</b></li>`;
  const man = k => { const a = lire(k); return `<li class="${a.ok ? 'fait' : ''}"><div><label class="c"><input type="checkbox" data-a="cocheaj" data-k="${esc(k)}" ${a.ok ? 'checked' : ''}><span>${esc(a.n)}</span></label></div><button class="l" data-a="suppraj" data-k="${esc(k)}" aria-label="Retirer ${esc(a.n)}">Retirer</button></li>`; };
  return `${choix.length > 1 ? `<div class="puces">${choix.map(([v,t]) => `<button data-a="rdvc" data-v="${esc(v)}" aria-pressed="${v === rdvCourses}">${esc(t)}</button>`).join('')}</div>` : ''}
  ${toutSlots().length > 6 ? `<div class="seg" style="margin:0 0 14px">${[[1,'3 premiers jours'],[0,'Tout']].map(([v,t]) => `<button data-a="lot" data-v="${v}" aria-pressed="${lot3 === !!v}">${t}</button>`).join('')}</div>` : ''}
  <form data-f="achat" class="li" style="flex-wrap:nowrap"><input id="achat" aria-label="Ajouter à la liste" placeholder="Ajouter : café, pain…" maxlength="80" autocomplete="off"><button>Ajouter</button></form>
  ${aj.length ? `<h2>En plus</h2><ul class="grp co">${aj.map(man).join('')}</ul>` : ''}
  ${Object.entries(RAYONS).map(([r,t]) => { const x = faire.filter(l => ING[l.id].r === r).sort((a,b) => ING[a.id].n.localeCompare(ING[b.id].n,'fr')); return x.length ? `<h2>${t}</h2><ul class="grp co">${x.map(l => ligne(l)).join('')}</ul>` : ''; }).join('')}
  ${!L.length ? '<p class="g" style="margin-top:28px">Prévois un repas, la liste se remplira toute seule.</p>' : !faire.length ? '<div class="bl"><b>Tout est pris.</b></div>' : ''}
  ${L.length ? '<button class="p plein" data-a="copier">Copier la liste</button><p class="g pt" style="margin-top:12px">Huile, sel, poivre et vinaigre ne sont pas comptés.</p>' : ''}
  ${fait.length ? `<h2>Déjà pris</h2><ul class="grp co">${fait.map(l => ligne(l,1)).join('')}</ul>` : ''}`;
}
const toutSlots = () => rdvCourses === 'q' ? creneaux(7) : (e => e ? creneauxRdv(e) : [])(rdvs().find(e => e.id === rdvCourses));
const slotsCourses = () => { const T = toutSlots(); return lot3 && T.length > 6 ? T.filter(c => c.slice(0,10) < decale(T[0], 3)) : T; };

/* Goûts : des cartes, une à la fois. Puis la liste, pour corriger. */
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase();
const BANAL = 'sucre farine bouillon ail lait beurre pbrisee pfeuil ppizza painmie soja vin galveg biscuit lasagne tortilla creme pain riz pates semoule coulis'.split(' ');
function aDemander(p) {
  const vu = id => lire('g:'+p.id+':'+id) !== null, T = Object.values(tousPlats()).filter(d => !estCours(d)), freq = {};
  T.forEach(d => d.ing.forEach(i => freq[i.id] = (freq[i.id]||0) + 1));
  const ok = id => { if (vu(id)) return false; if (plat(id)) return !assiette(plat(id), p).ko.length; const t = ING[id].t, r = p.re||[]; return !(p.al||[]).some(a => t.includes(a)) && !(r.includes('vege') && ['via','poi','cru'].some(x => t.includes(x))) && !(r.includes('porc') && t.includes('porc')); };
  const al = Object.keys(freq).filter(i => !BANAL.includes(i)).sort((a,b) => freq[b]-freq[a]), pl = T.map(d => d.id).sort((a,b) => hasard(a)-hasard(b)), mix = [];
  for (let i = 0; i < Math.max(al.length, pl.length); i++) mix.push(...[al[i], pl[i]].filter(Boolean));
  return [...new Set([...cles('x:'), ...CARTES, ...mix])].filter(ok);
}
function vCarte() {
  const p = lire('p:'+serie.p), id = serie.l[serie.i];
  if (!p) { serie = null; return vGouts(); }
  if (!id) return `<div class="vide">${deco('pomme')}<h2>Merci ${esc(p.n)}</h2><p class="g">Les menus en tiennent déjà compte.</p><form data-f="envie" style="text-align:left"><label class="b" for="envie">Un plat que tu adores et qui manque ?</label><div class="li" style="flex-wrap:nowrap"><input id="envie" maxlength="60" placeholder="Le gratin de Mamie…" autocomplete="off"><button>Ajouter</button></div></form>${aDemander(p).length ? `<button class="plein" data-a="cartes" data-p="${esc(p.id)}">Encore 20 cartes</button>` : ''}<button class="p plein" data-a="fincartes">Terminé</button></div>`;
  const x = objet(id);
  return `<div class="li e"><button class="l" data-a="recule" ${serie.i ? '' : 'style="visibility:hidden"'}>Retour</button><span class="g">${serie.i+1} sur ${serie.l.length}</span><button class="l" data-a="fincartes">Arrêter</button></div><div class="barre"><i style="width:${(serie.i+1)/serie.l.length*100}%"></i></div><div class="carte" style="background:${fondDe(x)};color:${encre(fondDe(x))}"><span>${esc(p.n)}, tu aimes ?</span>${image(x)}<h2>${esc(x.n)}</h2></div>${boutons(p.id, id, 'repcarte')}`;
}
function listeGouts() {
  const p = lire('p:'+goutDe), T = Object.values(tousPlats()), sert = new Set(T.flatMap(d => d.ing.map(i => i.id)));
  const tout = [...Object.values(ING).filter(i => sert.has(i.id)), ...T], g = x => lire('g:'+p.id+':'+x.id);
  const X = (filtre ? tout.filter(x => norm(x.n).includes(norm(filtre))) : tout.filter(x => g(x))).sort((a,b) => (g(b)||0) - (g(a)||0) || a.n.localeCompare(b.n,'fr'));
  return X.length ? `<ul class="gt">${X.map(x => `<li><div class="li">${vignette(x)}<b class="se">${esc(x.n)}</b></div>${boutons(p.id, x.id, 'gout', 1)}</li>`).join('')}</ul>` : `<p class="g">${filtre ? 'Rien à ce nom.' : 'Rien de particulier pour l’instant.'}</p>`;
}
function vGouts() {
  if (serie) return vCarte();
  const G = gens(); if (!G.some(p => p.id === goutDe)) goutDe = (G.find(p => p.id === moi) || G[0]).id;
  const p = lire('p:'+goutDe), n = cles('g:'+p.id+':').length, reste = aDemander(p).length, M = cles('x:'), I = cles('i:');
  return `${G.length > 1 ? `<div class="puces">${G.map(x => `<button data-a="goutde" data-v="${esc(x.id)}" aria-pressed="${x.id === goutDe}">${tete(x)}${esc(x.n)}</button>`).join('')}</div>` : ''}
  ${(x => `<section class="hero" style="min-height:0;background:${fondDe(x)};color:${encre(fondDe(x))};--hi:${encre(fondDe(x))};--hb:${encre(fondDe(x)) === '#fff' ? '#111' : '#fff'}"><div class="im">${image(x)}</div><div class="tx"><h2>${n ? 'On continue ?' : esc(p.n) + ', tu aimes quoi ?'}</h2><span>${n ? n + (n > 1 ? ' réponses déjà données' : ' réponse déjà donnée') : '20 cartes, une minute.'}</span>${reste ? `<div class="deux2" style="grid-template-columns:1fr"><button class="p" data-a="cartes" data-p="${esc(p.id)}">${n ? '20 cartes de plus' : 'Commencer'}</button></div>` : ''}</div></section>`)(objet(aDemander(p)[0] || 'champignon'))}
  <h2>Ce qui compte pour ${esc(p.n)}</h2><input id="cherche" type="search" aria-label="Chercher un aliment ou un plat" placeholder="Chercher un aliment ou un plat" value="${esc(filtre)}" autocomplete="off"><div id="lg" style="margin-top:10px">${listeGouts()}</div>
  ${simple() ? '' : `<h2>Les plats de la famille</h2><ul class="${I.length+M.length ? 'grp' : ''}">${I.map(k => `<li><div><b>${esc(lire(k).n)}</b><br><span class="g pt">Demandé par ${esc(lire(k).q)}, il manque les ingrédients</span></div><button data-a="maison" data-i="${esc(k)}">Compléter</button></li>`).join('')}${M.map(k => `<li>${vignette(plat(k))}<div><b class="se">${esc(lire(k).n)}</b></div><button class="l" data-a="maison" data-k="${esc(k)}">Modifier</button></li>`).join('')}</ul><button class="plein" data-a="maison">Ajouter un plat maison</button>`}`;
}

function vFamille() {
  return `<ul class="grp" style="margin-top:0">${gens().map(p => { const n = cles('g:'+p.id+':').length, inf = [...(p.al||[]).map(a => 'Allergie : ' + ALLERG[a].toLowerCase()), ...(p.re||[]).map(r => REGIMES[r])].join(', '); return `<li>${tete(p)}<div><b>${esc(p.n)}</b><br><span class="g pt">${esc(inf ? inf + '. ' : '')}${n ? n + (n > 1 ? ' goûts notés' : ' goût noté') : 'Goûts à remplir'}</span></div><button class="l" data-a="personne" data-p="${esc(p.id)}">Modifier</button></li>`; }).join('')}</ul>
  <button class="p plein" data-a="personne">Ajouter quelqu’un</button>
  <h2>Relier les téléphones</h2>${lien ? `<p class="g">${esc(etat || 'Relié')}. Chacun ouvre son lien, l’app est déjà à son nom.</p><ul class="grp">${gens().map(p => `<li><div><b>${esc(p.n)}</b></div><button class="l" data-a="inviter" data-p="${esc(p.id)}">Copier son lien</button></li>`).join('')}</ul><p class="g pt">Qui a le lien voit et modifie les repas et les allergies. À garder en famille.</p><button class="l" data-a="delier">Détacher ce téléphone</button>`
  : `<p class="g">Pour l’instant, tout reste sur cet appareil.</p><button data-a="relier">Relier</button>`}
  <h2>Réglages</h2><div class="grp"><label class="c"><span>Prévoir aussi tous les jours<br><span class="g pt">En plus des repas de famille</span></span><input type="checkbox" data-a="quotidien" ${quotidien() ? 'checked' : ''}></label></div>
  <h2>Sauvegarde</h2><p class="g">Une copie de tout, à coller dans tes notes ou sur un autre appareil.</p><div class="deux2"><button data-a="sauvegarde">Copier</button><button data-a="recuperer">Récupérer</button></div>
  <h2>Allergies</h2><p class="g">Un plat qui contient un allergène signalé n’est jamais proposé. Mais l’app ne connaît ni les traces ni la composition des produits du commerce : lis toujours les étiquettes.</p>`;
}

/* Fenêtres */
const ouvrir = (titre, corps) => { const haut = $('#dlg').open ? $('#dlg').scrollTop : 0; $('#dlg').innerHTML = `<div class="hd"><h2 style="margin:0">${esc(titre)}</h2><button data-a="fermer">Fermer</button></div>${corps}`; if (!$('#dlg').open) $('#dlg').showModal(); return haut; };
const fermer = () => $('#dlg').open && $('#dlg').close();
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) fermer(); });

function dFiche(c, id) {
  const d = plat(id), m = lire('m:'+c) || {}, src = m.d === id && m.r ? m.r : c, suite = m.d === id && suiteDe(src), q = quantites(d, src), n = nbT(src);
  if (suite) { const q2 = quantites(d, suite); for (const i in q2) q[i] = (q[i]||0) + q2[i]; }
  const j = juger(d, presents(c));
  ouvrir(d.n, `<div class="tete" style="background:${fondDe(d)}">${image(d)}</div><p class="g">${titreC(src)}, ${n} personne${n > 1 ? 's' : ''}, ${duree(d.min)}</p>
  ${suite ? `<div class="bl"><b>À cuisiner pour deux repas.</b> Les restes servent ${titreC(suite).replace(/^\S/, x => x.toLowerCase())}, pour ${nbT(suite)}. Au frais dès que c’est tiède.</div>` : VEILLE.has(d.id) ? '<div class="bl">Peut se préparer la veille.</div>' : ''}
  ${j.adapte.length ? `<ul class="grp">${j.adapte.map(x => `<li><div><b>${esc(x.p.n)}</b> : <span class="g">${esc(x.txt)}</span></div></li>`).join('')}</ul>` : ''}
  <h2 style="margin-top:26px">Il faut</h2><div class="grp">${Object.keys(q).map(i => `<div><div>${esc(ING[i].n)}</div><b>${fmtQte(i, q[i])}</b></div>`).join('')}</div>
  ${d.rec.length ? `<h2 style="margin-top:26px">La recette</h2><ol>${d.rec.map(r => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}
  <h2 style="margin-top:26px">Votre photo</h2><p class="g pt">Elle remplace le dessin partout. De dessus, à la lumière du jour, c’est le plus beau.</p><input type="file" id="ph" accept="image/*" data-id="${esc(id)}" data-c="${c}" hidden><button class="plein" data-a="photo">${photo(id) ? 'Changer la photo' : 'Ajouter une photo'}</button>${photo(id) ? `<button class="l" style="width:100%" data-a="otephoto" data-id="${esc(id)}" data-c="${c}">Revenir au dessin</button>` : ''}`); $('#dlg').scrollTop = 0;
}
function dRegler(c) {
  const k = contexte(c), h = ouvrir(titreC(c), `<ul class="grp">${gens().map(p => `<li>${tete(p)}<div><label class="c" style="min-height:34px"><span>${esc(p.n)}</span><input type="checkbox" data-a="la" data-c="${c}" data-p="${esc(p.id)}" ${estLa(p,c) ? 'checked' : ''}></label></div></li>`).join('')}
  <li><div>Invités en plus<br><span class="g pt">Demande-leur leurs allergies</span></div><span class="li fx" style="align-items:center"><button data-a="inv" data-c="${c}" data-v="-1" aria-label="Un invité de moins">−</button><b>${k.g}</b><button data-a="inv" data-c="${c}" data-v="1" aria-label="Un invité de plus">+</button></span></li></ul>
  <h3 style="margin:26px 0 12px">Ce repas, c’est plutôt</h3><div class="li">${Object.entries(CTX).map(([v,t]) => `<button data-a="ctx" data-c="${c}" data-v="${v}" aria-pressed="${!k.off && k.ctx === v}">${t}</button>`).join('')}<button data-a="off" data-c="${c}" aria-pressed="${k.off}">On ne mange pas ici</button></div>
  ${actif(c) ? `<button class="plein" data-a="choisir" data-c="${c}" style="margin-top:24px">Choisir le plat moi-même</button>` : ''}`); $('#dlg').scrollTop = h;
}
function dChoisir(c, cat = 'plat') {
  const L = classer(c, cat), actuel = (lire('m:'+c)||{})[{plat:'d',ent:'e',des:'s'}[cat]];
  const li = x => { const bad = x.j.ko[0], y = x.j.refus[0] || x.j.contre[0]; return `<li>${vignette(x.d)}<div><b class="se">${esc(x.d.n)}</b><br><span class="g pt">${bad ? 'Interdit pour ' + esc(bad.p.n + ' : ' + bad.quoi[0]) : y ? 'Bof pour ' + esc(noms([...x.j.refus, ...x.j.contre].map(z => z.p))) : x.j.fans.length ? 'Adoré par ' + esc(noms(x.j.fans)) : 'Va à tout le monde'}</span></div>${bad ? '' : `<button data-a="prendre" data-c="${c}" data-cat="${cat}" data-id="${esc(x.d.id)}" ${x.d.id === actuel ? 'disabled' : ''}>${x.d.id === actuel ? 'Prévu' : 'Prendre'}</button>`}</li>`; };
  const res = () => { const f = norm($('#qp').value); $('#rp').innerHTML = (f ? L.filter(x => norm(x.d.n).includes(f)) : L.filter(x => !x.j.ko.length).slice(0,8)).map(li).join('') || '<li>Aucun plat à ce nom.</li>'; };
  ouvrir('Choisir', `${besoin(c,'des') ? `<div class="li" style="margin-bottom:12px">${[['ent','Entrée'],['plat','Plat'],['des','Dessert']].filter(x => besoin(c,x[0])).map(([v,t]) => `<button data-a="cat" data-c="${c}" data-v="${v}" aria-pressed="${cat === v}">${t}</button>`).join('')}</div>` : ''}
  <input id="qp" type="search" aria-label="Chercher un plat" placeholder="Chercher un plat" autocomplete="off"><ul class="grp" id="rp" style="margin-top:12px"></ul>`);
  $('#qp').oninput = res; res(); $('#dlg').scrollTop = 0;
}

/* Rendez-vous : un repas, ou un séjour de plusieurs jours */
const optZ = z => `<option value="m" ${z === 'm' ? 'selected' : ''}>Midi</option><option value="s" ${z === 's' ? 'selected' : ''}>Soir</option>`;
function dRdv(id) {
  const e = id ? lire('e:'+id) : null, dim = decale(auj(), (6 - jourSem(auj())) || 7), de = e ? e.de : dim+'m', a = e ? e.a : decale(dim,2)+'m';
  brouillon = {id: id || idAlea(), sej: e ? e.de !== e.a : false, inv: e ? [...e.inv] : gens().map(p => p.id)};
  ouvrir(e ? nomRdv(e) : 'Prévoir', `<form data-f="rdv"><div class="seg">${[['0','Un repas'],['1','Un séjour']].map(([v,t]) => `<button type="button" data-a="sej" data-v="${v}">${t}</button>`).join('')}</div>
  <label class="b" for="en">Nom <span class="g" style="font-weight:400">(facultatif)</span></label><input id="en" maxlength="40" placeholder="Dimanche chez Mamie" autocomplete="off" value="${esc(e ? e.n : '')}">
  <label class="b" for="ed" id="ld">Quand ?</label><div class="ligne2"><input type="date" id="ed" required value="${de.slice(0,10)}"><select id="ez" aria-label="Midi ou soir">${optZ(de[10])}</select></div>
  <div id="fin"><label class="b" for="fd">Dernier repas</label><div class="ligne2"><input type="date" id="fd" value="${a.slice(0,10)}"><select id="fz" aria-label="Midi ou soir, dernier repas">${optZ(a[10])}</select></div></div>
  <span class="b">Qui est invité ?</span><div class="li">${gens().map(p => `<button type="button" data-a="puce" data-l="inv" data-v="${esc(p.id)}" aria-pressed="${brouillon.inv.includes(p.id)}">${esc(p.n)}</button>`).join('')}</div>
  <div class="grp" id="lf" style="margin-top:20px"><label class="c"><span>C’est une fête</span><input type="checkbox" id="ef" ${e && e.fete ? 'checked' : ''}></label></div><p id="er" class="g"></p>
  <button class="p plein">${e ? 'Enregistrer' : 'Faire le menu'}</button>${e ? '<button type="button" class="l" data-a="supprrdv" style="width:100%">Annuler ce rendez-vous</button>' : ''}</form>`); modeSej(); $('#dlg').scrollTop = 0;
}
const modeSej = () => { const s = brouillon.sej; document.querySelectorAll('[data-a=sej]').forEach(b => { const on = (b.dataset.v === '1') === s; b.setAttribute('aria-pressed', on); }); $('#fin').hidden = !s; $('#lf').hidden = s; $('#ld').textContent = s ? 'Premier repas' : 'Quand ?'; };
function dVenue(id) {
  const e = rdvs().find(x => x.id === id); if (!e) return fermer();
  const h = ouvrir('Qui vient ?', `<p class="g">${esc(nomRdv(e))}. ${quand(e)}. Sans réponse, on compte la personne présente.</p>${gens().filter(p => e.inv.includes(p.id)).map(p => { const q = reponse(e,p); return `<div class="bl"><div class="li e"><span class="li" style="align-items:center">${tete(p)}<b>${esc(p.n)}</b></span><span class="g pt">${p.ici ? 'Habite là' : q ? (q.v === 'partie' ? court(q.de) + ' au ' + court(q.a) : '') : 'Pas encore répondu'}</span></div>${repBtn(e,p)}</div>`; }).join('')}<button class="plein" data-a="rdv" data-e="${esc(id)}">Modifier les dates ou les invités</button>`); $('#dlg').scrollTop = h;
}
function dPartie(e, p) {
  const S1 = creneauxRdv(e), q = reponse(e,p), opt = v => S1.map(c => `<option value="${c}" ${c === v ? 'selected' : ''}>${titreC(c)}</option>`).join('');
  brouillon = {e:e.id, p:p.id};
  ouvrir(p.n, `<form data-f="partie"><label class="b" for="pd">Premier repas avec nous</label><select id="pd">${opt(q?.de || S1[0])}</select><label class="b" for="pf">Dernier repas</label><select id="pf">${opt(q?.a || S1.at(-1))}</select><button class="p plein" style="margin-top:24px">C’est noté</button></form>`);
}

let brouillon = null;
function dPersonne(id) {
  const seul = !gens().length;
  brouillon = id ? structuredClone(lire('p:'+id)) : {id:idAlea(), n:'', age:'adulte', re:[], al:[], sem:[...RYTHMES.jamais[1]], col:Math.max(-1, ...gens().map(p => p.col||0))+1, o:Date.now()};
  const p = brouillon, puce = (l, o) => Object.entries(o).map(([k,t]) => `<button type="button" data-a="puce" data-l="${l}" data-v="${k}" aria-pressed="${p[l].includes(k)}">${t}</button>`).join('');
  ouvrir(id ? p.n : seul ? 'Toi d’abord' : 'Qui d’autre ?', `<form data-f="personne"><label class="b" for="pn" style="margin-top:6px">Prénom</label><input id="pn" required maxlength="24" autocomplete="off" value="${esc(p.n)}">
  <div class="seg">${[['adulte','Adulte'],['enfant','Enfant'],['senior','Grand-parent']].map(([v,t]) => `<button type="button" data-a="age" data-v="${v}" aria-pressed="${p.age === v}">${t}</button>`).join('')}</div>
  <div class="grp" style="margin-top:18px"><details ${p.al.length || p.re.length ? 'open' : ''}><summary>Allergie ou régime</summary><div class="li">${puce('al', ALLERG)}</div><span class="b">Régime</span><div class="li">${puce('re', REGIMES)}</div></details>
  <details><summary>Autres réglages</summary><label class="c"><span>Habite là où on mange<br><span class="g pt">Pas besoin de dire si on vient</span></span><input type="checkbox" id="pi" ${p.ici ? 'checked' : ''}></label><label class="c"><span>Affichage simple<br><span class="g pt">Texte plus grand, moins de boutons</span></span><input type="checkbox" id="ps" ${p.simple ? 'checked' : ''}></label>
  ${quotidien() ? `<span class="b">Mange ici au quotidien</span><div class="li">${Object.entries(RYTHMES).map(([k,[t]]) => `<button type="button" data-a="rythme" data-v="${k}">${t}</button>`).join('')}</div><div class="sg" id="sg"></div>` : ''}</details></div>
  <button class="p plein">Enregistrer</button>${id ? '<button type="button" class="l" data-a="suppr" style="width:100%">Retirer de la famille</button>' : ''}</form>`);
  if (quotidien()) grille(); $('#dlg').scrollTop = 0; if (!id) $('#pn').focus();
}
function dSuite(p) { ouvrir(p.n + ' est à table', `<button class="p plein" data-a="cartes" data-p="${esc(p.id)}">Répondre à ses 20 cartes de goûts</button><button class="plein" data-a="personne">Ajouter quelqu’un d’autre</button>${rdvs().length ? '' : '<button class="plein" data-a="rdv">Prévoir un repas</button>'}`); }
const grille = () => $('#sg').innerHTML = '<span></span>' + JOURS.map(j => `<b>${j.slice(0,2)}</b>`).join('') + ['Midi','Soir'].map((t,s) => `<span>${t}</span>` + JOURS.map((j,i) => { const on = !!(brouillon.sem||[])[i*2+s]; return `<button type="button" data-a="case" data-v="${i*2+s}" aria-pressed="${on}" aria-label="${j} ${t.toLowerCase()}">${on ? 'oui' : ''}</button>`; }).join('')).join('');

function dMaison(k, envie) {
  brouillon = k ? structuredClone(lire(k)) : {n: envie ? lire(envie).n : '', min:40, ing:[], x:[], m:false, f:false, rec:''}; brouillon.k = k || 'x:' + idAlea(); brouillon.envie = envie;
  const p = brouillon;
  ouvrir(k ? p.n : 'Plat maison', `<form data-f="maison"><label class="b" for="mn">Nom du plat</label><input id="mn" required maxlength="60" autocomplete="off" value="${esc(p.n)}">
  <label class="b" for="mi">Ingrédients</label><select id="mi"><option value="">Ajouter…</option>${Object.values(ING).sort((a,b) => a.n.localeCompare(b.n,'fr')).map(i => `<option value="${i.id}">${esc(i.n)}</option>`).join('')}</select><div id="ml"></div>
  <label class="b" for="mt">Temps total</label><select id="mt">${[15,25,40,60,90,150].map(m => `<option value="${m}">${duree(m)}</option>`).join('')}</select>
  <span class="b">Contient aussi ces allergènes</span><div class="li">${Object.entries(ALLERG).map(([a,t]) => `<button type="button" data-a="puce" data-l="x" data-v="${a}" aria-pressed="${p.x.includes(a)}">${t}</button>`).join('')}</div>
  <label class="c" style="margin-top:14px"><span>Facile à mâcher</span><input type="checkbox" id="mm" ${p.m ? 'checked' : ''}></label><label class="c"><span>Plat de fête</span><input type="checkbox" id="mf" ${p.f ? 'checked' : ''}></label>
  <label class="b" for="mr">Recette ou astuce</label><textarea id="mr" rows="4" maxlength="1500">${esc(p.rec)}</textarea>
  <button class="p plein">Enregistrer</button>${k ? '<button type="button" class="l" data-a="supprmaison" style="width:100%">Supprimer</button>' : ''}</form>`);
  $('#mt').value = p.min; $('#mi').onchange = e => { const i = e.target.value; if (i && !p.ing.some(x => x.id === i)) p.ing.push({id:i, q:ING[i].u === 'pc' ? 1 : 100}); e.target.value = ''; ingr(); }; ingr(); $('#dlg').scrollTop = 0;
}
const ingr = () => { $('#ml').innerHTML = brouillon.ing.length ? '<p class="g pt" style="margin-top:10px">Quantité pour un adulte</p>' + brouillon.ing.map((i,n) => `<div style="display:grid;gap:8px;margin-top:8px;grid-template-columns:1fr 92px 24px auto;align-items:center"><span>${esc(ING[i.id].n)}</span><input type="number" id="q${n}" data-n="${n}" min="0.05" step="any" value="${+i.q}" aria-label="Quantité de ${esc(ING[i.id].n)}"><span>${ING[i.id].u === 'pc' ? '' : ING[i.id].u}</span><button type="button" class="l" data-a="oteing" data-v="${n}">Ôter</button></div>`).join('') : ''; };
document.addEventListener('input', e => {
  if (e.target.id === 'cherche') { filtre = e.target.value; $('#lg').innerHTML = listeGouts(); }
  if (e.target.dataset.n !== undefined && brouillon?.ing) brouillon.ing[e.target.dataset.n].q = Math.max(+e.target.value || 0, .05);
});

function dRelier() {
  if (/claude/.test(location.hostname)) return ouvrir('Relier les téléphones', '<p>Cette page est un aperçu. Le partage fonctionnera depuis la version installée sur ton site.</p>');
  if (lire('s:'+EX)) return ouvrir('Relier les téléphones', '<p>Tu utilises la famille d’exemple. Crée d’abord la tienne, depuis Repas.</p>');
  ouvrir('Relier les téléphones', `<p>À faire une seule fois, par une seule personne. Le script à installer s’appelle serveur.gs.</p><form data-f="relier"><label class="b" for="ra">Adresse de l’application Web</label><input id="ra" required placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"><label class="b" for="rc">Code famille</label><input id="rc" required autocomplete="off"><p id="re" class="g" style="margin-top:10px"></p><button class="p plein">Relier</button></form>`);
}
function copier(t, ok) {
  const repli = () => ouvrir('À copier', `<textarea id="cp" rows="9" readonly>${esc(t)}</textarea>`);
  try { navigator.clipboard.writeText(t).then(() => toast(ok), repli); } catch { repli(); }
}
function exemple() {
  const P = (id,n,age,o,x) => ['p:'+id, {id, n, age, sem:Array(14).fill(0), al:[], re:[], col:o, o, ...x}], sam = decale(auj(), (5 - jourSem(auj()) + 7) % 7 || 7), tous = ['ex1','ex2','ex3','ex4','ex5','ex6'];
  moi = 'ex1'; S = {}; attente = {}; sel = null;
  changer([['s:'+EX, 1], P('ex1','Claire','adulte',0), P('ex2','Marc','adulte',1), P('ex3','Zoé','enfant',2,{re:['vege']}), P('ex4','Tom','enfant',3), P('ex5','Mamie Jo','senior',4,{re:['mache'],simple:true,ici:true}), P('ex6','Papi René','senior',5,{re:['mache'],simple:true,ici:true}),
    ['e:exw', {n:'Week-end chez Mamie', de:sam+'m', a:decale(sam,2)+'m', inv:tous}], ['q:exw:ex1', {v:'oui'}], ['q:exw:ex2', {v:'partie', de:sam+'s', a:decale(sam,1)+'m'}], ['e:exd', {n:'Anniversaire de Papi', de:decale(sam,8)+'m', a:decale(sam,8)+'m', inv:tous, fete:true}],
    ['g:ex4:champignon',-2],['g:ex4:epinard',-1],['g:ex4:bolo',1],['g:ex2:endive',-1],['g:ex5:blanquette',1],['g:ex6:curry',-1],['g:ex6:hachis',1],['g:ex1:saumon',1],['g:ex3:lasagnev',1]], '', true);
}

/* Actions */
const fk = (c, x) => ['k:'+c, {...(lire('k:'+c)||{}), ...x}];
const A = {
  vue: b => { vue = b.v; serie = null; filtre = ''; $('#toast').hidden = true; rendre(); scrollTo(0,0); },
  aller: b => { sel = b.v; rendre(); scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); },
  carte: b => dCarte(b.e), copcarte: b => { const e = rdvs().find(x => x.id === b.e); copier([nomRdv(e), quand(e), '', ...creneauxRdv(e).filter(actif).map(c => { const m = lire('m:'+c)||{}; return titreC(c) + ' : ' + (m.r ? menuTxt(c) : [m.e,m.d,m.s].map(plat).filter(Boolean).map(d => d.n).join(', ')); })].join('\n'), 'Carte copiée'); },
  retour: () => { vue = 'repas'; serie = null; sel = null; filtre = ''; fermer(); rendre(); },
  sauvegarde: () => copier(JSON.stringify({aTable:1, moi, S}), 'Sauvegarde copiée, colle-la en lieu sûr'),
  recuperer: () => { ouvrir('Récupérer', `<form data-f="recup"><p class="g">Colle ici la sauvegarde copiée depuis Famille.${gens().length && !lien ? ' Elle remplace ce qui est sur cet appareil.' : ''}</p><textarea id="rs" rows="6" required aria-label="Sauvegarde" autocomplete="off"></textarea><p id="rr" class="g" role="status" style="margin-top:10px"></p><button class="p plein">Récupérer</button></form>`); },
  photo: () => $('#ph').click(), otephoto: b => { changer([['f:'+b.id, null]], 'Dessin remis'); dFiche(b.c, b.id); },
  rdv: b => dRdv(b.e), venue: b => dVenue(b.e), regler: b => dRegler(b.c),
  sej: b => { brouillon.sej = b.v === '1'; if (brouillon.sej && $('#fd').value <= $('#ed').value && $('#ed').value) $('#fd').value = decale($('#ed').value, 2); modeSej(); },
  supprrdv: () => { fermer(); changer([['e:'+brouillon.id, null]], 'Rendez-vous annulé'); },
  repond: b => { const e = rdvs().find(x => x.id === b.e), p = lire('p:'+b.p); if (!e) return; if (b.v === 'partie') return dPartie(e, p);
    changer([['q:'+e.id+':'+p.id, {v:b.v}], ...creneauxRdv(e).filter(c => lire('r:'+c+':'+p.id) !== null).map(c => ['r:'+c+':'+p.id, null])], b.v === 'oui' ? p.n + ' vient' : p.n + ' ne vient pas'); if ($('#dlg').open) dVenue(e.id); },
  la: b => { const p = lire('p:'+b.p), v = !estLa(p, b.c); changer([['r:'+b.c+':'+p.id, v]], p.n + (v ? ' est là' : ' n’est pas là')); dRegler(b.c); },
  ctx: b => { const m = lire('m:'+b.c) || {}; changer([fk(b.c, {ctx:b.v, off:false}), ...(m.d ? [['m:'+b.c, {...m, man:'', why:undefined}]] : [])], CTX[b.v]); dRegler(b.c); },
  off: b => { const off = !contexte(b.c).off; changer([fk(b.c, {off})], off ? 'Pas de repas ici' : 'Repas à la maison'); dRegler(b.c); },
  inv: b => { const g = Math.min(30, Math.max(0, contexte(b.c).g + +b.v)); changer([fk(b.c, {g})], g + (g > 1 ? ' invités' : ' invité')); dRegler(b.c); },
  autre: b => { const m = {...(lire('m:'+b.c)||{})}; let no = [...(m.no||[]), m.d], L = possibles(b.c).filter(x => !x.j.refus.length && !no.includes(x.d.id)); if (!L.length) { no = [m.d]; L = possibles(b.c).filter(x => x.d.id !== m.d); } if (!L.length) return toast('Aucun autre plat ne va à tout le monde'); m.d = L[0].d.id; m.no = no.slice(-25); delete m.r; delete m.why; m.man = (m.man||'').replace('d',''); changer([['m:'+b.c, m]], L[0].d.n); },
  refaire: () => changer([['s:graine', idAlea()], ...prevus().filter(c => lire('m:'+c) && !lire('m:'+c).man).map(c => ['m:'+c, null])], 'Nouveaux menus, tes choix sont gardés'),
  choisir: b => dChoisir(b.c), cat: b => dChoisir(b.c, b.v), fiche: b => dFiche(b.c, b.id),
  prendre: b => { const m = {...(lire('m:'+b.c)||{})}, ch = {plat:'d',ent:'e',des:'s'}[b.cat]; m[ch] = b.id; m.man = [...new Set((m.man||'') + ch)].join(''); if (ch === 'd') { delete m.why; delete m.r; } fermer(); changer([['m:'+b.c, m]], plat(b.id).n); },
  gout: b => { const v = +b.v; changer([['g:'+b.p+':'+b.id, v]], lire('p:'+b.p).n + ' : ' + GOUTS.find(x => x[0] === v)[1].toLowerCase()); },
  goutde: b => { goutDe = b.v; filtre = ''; rendre(); },
  cartes: b => { const p = lire('p:'+b.p); goutDe = p.id; serie = {p:p.id, i:0, l:aDemander(p).slice(0,20)}; vue = 'gouts'; $('#toast').hidden = true; fermer(); rendre(); scrollTo(0,0); },
  repcarte: b => { serie.i++; changer([['g:'+b.p+':'+b.id, +b.v]], '', true); }, recule: () => { serie.i--; rendre(); }, fincartes: () => { serie = null; rendre(); scrollTo(0,0); },
  maison: b => dMaison(b.k, b.i), personne: b => dPersonne(b.p), quotidien: () => { const on = !quotidien(); changer([['s:quotidien', on ? 1 : null], ...(on ? gens().filter(p => p.ici && !(p.sem||[]).some(Boolean)).map(p => ['p:'+p.id, {...p, sem:Array(14).fill(1)}]) : [])], on ? 'Repas de tous les jours prévus' : 'Seulement les repas de famille'); },
  rdvc: b => { rdvCourses = b.v; rendre(); }, lot: b => { lot3 = b.v === '1'; rendre(); },
  coche: b => { const l = courses(slotsCourses()).find(x => x.id === b.id), deja = (lire('c:'+b.id)||[]).filter(x => x.slice(0,10) >= auj()), ok = l.reste >= .001; changer([['c:'+b.id, ok ? [...new Set([...deja, ...l.cles])] : deja.filter(x => !l.cles.includes(x))]], '', true); },
  cocheaj: b => { const a = lire(b.k); changer([[b.k, {...a, ok:!a.ok}]], '', true); }, suppraj: b => changer([[b.k, null]], 'Retiré'),
  copier: () => { const L = courses(slotsCourses()).filter(l => l.reste >= .001); copier([...cles('a:').map(lire).filter(a => !a.ok).map(a => '- ' + a.n), ...Object.entries(RAYONS).flatMap(([r,t]) => { const x = L.filter(l => ING[l.id].r === r); return x.length ? ['', t, ...x.map(l => '- ' + ING[l.id].n + ' : ' + fmtQte(l.id, l.reste))] : []; })].join('\n').trim(), 'Liste copiée'); },
  annuler: () => { if (!annule) return; Object.entries(annule).forEach(([k,v]) => poser(k, v)); annule = null; sauver(); rendre(); envoyer(); toast('Annulé'); },
  fermer, exemple, relier: dRelier, resync: synchro,
  vider: () => { S = {}; attente = {}; rev = 0; moi = null; goutDe = null; sel = null; sauver(); rendre(); dPersonne(); },
  qui: () => ouvrir('Qui es-tu ?', gens().map(p => `<button class="plein li" style="align-items:center" data-a="jesuis" data-v="${esc(p.id)}" aria-pressed="${p.id === moi}">${tete(p)}${esc(p.n)}</button>`).join('')),
  jesuis: b => { moi = b.v; goutDe = b.v; vue = 'repas'; serie = null; sauver(); fermer(); rendre(); scrollTo(0,0); },
  age: b => { brouillon.age = b.v; document.querySelectorAll('[data-a=age]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === b.v)); if (!lire('p:'+brouillon.id)) $('#ps').checked = $('#pi').checked = b.v === 'senior'; },
  puce: (b, el) => { const l = brouillon[b.l], i = l.indexOf(b.v); i < 0 ? l.push(b.v) : l.splice(i,1); el.setAttribute('aria-pressed', i < 0); },
  rythme: b => { brouillon.sem = [...RYTHMES[b.v][1]]; grille(); }, case: b => { brouillon.sem = brouillon.sem || Array(14).fill(0); brouillon.sem[b.v] = brouillon.sem[b.v] ? 0 : 1; grille(); $(`#sg [data-v="${b.v}"]`).focus(); },
  suppr: () => { fermer(); changer([['p:'+brouillon.id, null]], brouillon.n + ' est retiré'); },
  supprmaison: () => { fermer(); changer([[brouillon.k, null]], 'Plat supprimé'); }, oteing: b => { brouillon.ing.splice(b.v,1); ingr(); },
  inviter: b => copier(location.origin + location.pathname + '#f=' + lien.id + '.' + lien.code + '&moi=' + encodeURIComponent(b.p), 'Lien copié, à envoyer à ' + lire('p:'+b.p).n),
  delier: () => { lien = null; rev = 0; etat = ''; loc.set('lien', null); try { history.replaceState(null, '', location.pathname); } catch {} rendre(); toast('Ce téléphone est détaché. Les repas restent dessus.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) try { A[b.dataset.a](b.dataset, b); } catch (x) { console.error(x); lot = null; sauver(); fermer(); rendre(); toast('Petit souci, réessaie'); } });
/* Photo d'un plat : réduite à 640 px et à moins de 45 000 caractères, pour voyager avec le reste. */
document.addEventListener('change', async e => {
  if (e.target.id !== 'ph' || !e.target.files[0]) return;
  const {id, c} = e.target.dataset, u = URL.createObjectURL(e.target.files[0]);
  try {
    if (!photo(id) && cles('f:').length >= 40) throw 'Quarante photos maximum';
    const im = new Image(); im.src = u; await im.decode().catch(() => { throw 'Ce format de photo ne passe pas'; });
    let d = ''; for (const [t,q] of [[640,.72],[640,.58],[560,.5],[480,.45],[400,.4]]) { const k = Math.min(1, t/Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth*k); cv.height = Math.round(im.naturalHeight*k); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,cv.width,cv.height); x.drawImage(im,0,0,cv.width,cv.height); d = cv.toDataURL('image/jpeg', q); if (d.length < 45000) break; }
    if (d.length >= 45000) throw 'Cette photo est trop lourde';
    changer([['f:'+id, d]], 'Belle photo'); if (loc.plein) { A.annuler(); throw 'La mémoire du téléphone est pleine'; } dFiche(c, id);
  } catch (x) { fermer(); toast(typeof x === 'string' ? x : 'La photo n’a pas pu être ajoutée'); }
  URL.revokeObjectURL(u);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'recup') { let d = null; try { d = JSON.parse($('#rs').value.trim()); } catch {} const N = d && d.aTable === 1 ? trier(d.S) : {};
    if (!Object.keys(N).some(k => k[0] === 'p' && N[k].v)) { $('#rr').textContent = 'Cette sauvegarde n’est pas complète. Recopie-la en entier.'; return; }
    loc.set('avant', S); if (!lien) S = {}; for (const k in N) if (!S[k] || N[k].t > S[k].t) { S[k] = N[k]; attente[k] = 1; }
    if (typeof d.moi === 'string' && lire('p:'+d.moi)) moi = d.moi; sel = null; vue = 'repas'; annule = null; fermer(); changer([], '', true); toast(gens().length + ' personnes retrouvées'); }
  if (f === 'achat') { const n = $('#achat').value.trim(); if (n) { changer([['a:'+idAlea(), {n}]], '', true); $('#achat').focus(); } }
  if (f === 'envie') { const n = $('#envie').value.trim(); if (n) changer([['i:'+idAlea(), {n, q:lire('p:'+serie.p).n}]], n + ' est noté'); }
  if (f === 'rdv') { const b = brouillon, de = $('#ed').value + $('#ez').value, a = b.sej ? $('#fd').value + $('#fz').value : de, er = t => $('#er').textContent = t;
    if (de.length !== 11 || a.length !== 11) return er('Il manque une date.'); if (a < de) return er('Le dernier repas est avant le premier.'); if (a < auj()) return er('Cette date est passée.'); if (a > decale(de, 31)) return er('Un mois maximum par séjour.'); if (!b.inv.length) return er('Invite au moins une personne.');
    const neuf = !lire('e:'+b.id); fermer(); vue = 'repas'; sel = de >= auj() ? de : null; changer([['e:'+b.id, {n:$('#en').value.trim(), de, a, inv:b.inv, fete:!b.sej && $('#ef').checked}]], neuf ? 'Le menu est prêt' : 'C’est modifié'); scrollTo(0,0); }
  if (f === 'partie') { const {e:id, p} = brouillon, x = $('#pd').value, y = $('#pf').value, S1 = creneauxRdv(rdvs().find(r => r.id === id)); changer([['q:'+id+':'+p, {v:'partie', de:x < y ? x : y, a:x < y ? y : x}], ...S1.filter(c => lire('r:'+c+':'+p) !== null).map(c => ['r:'+c+':'+p, null])], 'C’est noté pour ' + lire('p:'+p).n); dVenue(id); }
  if (f === 'personne') { const p = brouillon; p.n = $('#pn').value.trim(); if (!p.n) return; p.simple = $('#ps').checked; p.ici = $('#pi').checked; const neuf = !lire('p:'+p.id); if (!gens().length) moi = p.id; changer([['p:'+p.id, p]], p.n + ' est à jour', neuf); neuf ? dSuite(p) : fermer(); }
  if (f === 'maison') { const {k, envie, ...x} = brouillon; x.n = $('#mn').value.trim(); if (!x.n) return; if (!x.ing.length) { $('#ml').innerHTML = '<p class="bl al">Ajoute au moins un ingrédient, pour les courses et les allergies.</p>'; $('#mi').focus(); return; } x.min = +$('#mt').value; x.m = $('#mm').checked; x.f = $('#mf').checked; x.rec = $('#mr').value.trim(); fermer(); changer([[k, x], ...(envie ? [[envie, null]] : [])], x.n + ' est enregistré'); }
  if (f === 'relier') {
    const a = /^https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec$/.exec($('#ra').value.trim()), c = $('#rc').value.trim();
    if (!a || !/^[0-9a-f]{32}$/.test(c)) { $('#re').textContent = 'L’adresse doit finir par /exec et le code fait 32 caractères.'; return; }
    $('#re').textContent = 'Connexion…'; lien = {id:a[1], code:c}; rev = 0; Object.keys(S).forEach(k => attente[k] = 1); await synchro();
    if (etat === 'À jour') { loc.set('lien', lien); fermer(); rendre(); toast('Relié. Envoie les liens à la famille.'); } else { lien = null; $('#re').textContent = 'Échec : ' + etat + '.'; etat = ''; entete(); }
  }
});

/* Démarrage : menus passés oubliés après 60 jours */
{ const lim = decale(auj(), -60); for (const k in S) { const d = /^[mkr]:(\d{4}-\d\d-\d\d)/.exec(k); if (d && d[1] < lim) { delete S[k]; delete attente[k]; } } }
try { if (gens().length && !lien) ajuster(poser); } catch (e) { console.error(e); }
sauver(); rendre(); synchro();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist && gens().length) navigator.storage.persist().catch(() => {});
}
