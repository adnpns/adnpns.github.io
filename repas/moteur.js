/* Le moteur : qui est là, ce qui convient, quel plat proposer. Aucune interface ici. */
const JOURS = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const ALLERG = {gl:'Gluten', lait:'Lait', oeuf:'Œufs', poi:'Poisson', cru:'Crustacés et coquillages', noix:'Fruits à coque', ara:'Arachide', soja:'Soja', mou:'Moutarde', cel:'Céleri', ses:'Sésame'};
const REGIMES = {vege:'Végétarien', porc:'Sans porc', alc:'Sans alcool', mache:'Facile à mâcher'};
const RYTHMES = {
  toujours: ['Toujours là', Array(14).fill(1)],
  soirs: ['Les soirs et le week-end', [0,1,0,1,0,1,0,1,0,1,1,1,1,1]],
  weekend: ['Le week-end', [0,0,0,0,0,0,0,0,0,0,1,1,1,1]],
  dimanche: ['Le dimanche midi', [0,0,0,0,0,0,0,0,0,0,0,0,1,0]],
  jamais: ['Seulement sur invitation', Array(14).fill(0)]
};
const CTX = {presse:'Pressé', normal:'Normal', temps:'On a le temps', fete:'Repas de fête'};
const PART = {adulte:1, enfant:.6, senior:.8};

/* État : une seule table clé -> {v, t}. t = date de modification, la plus récente gagne.
   p:id personne · g:id:aliment goût · r:créneau:id présence · m:créneau menu
   e:id rendez-vous (repas ou séjour) · q:rendez-vous:personne réponse · i:id plat souhaité
   k:créneau contexte · c:aliment coché · a:id achat ajouté · x:id plat maison */
let S = {};
const lire = k => S[k] ? S[k].v : null;
const cles = pre => Object.keys(S).filter(k => k.startsWith(pre) && S[k].v !== null);

const isoJour = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const dateDe = c => { const [a,m,j] = c.slice(0,10).split('-').map(Number); return new Date(a, m-1, j, 12); };
const decale = (c, n) => { const d = dateDe(c); d.setDate(d.getDate()+n); return isoJour(d); };
/* Se prépare la veille / se cuisine à la minute, donc mal adapté à une grande tablée / cher */
const VEILLE = new Set('hachis blanquette bourgui potaufeu boulettes bolo chili curry basquaise couscous petitsale rotiporc endives farcies quiche tartiflette parmpoisson soupepot soupelegumes soupecar ratatouille dahl lasagnev lasagneb gratinpates moussaka tajine pouleriz taboule croquelegume minestrone saladelentille currylegumes brandade gratincourg gratinchou mousse compote charlotte crumble tartepomme veloute'.split(' '));
const MINUTE = new Set('steakhv burger croque galette omelette escalope stjacques risotto wok pizza rizcant gnocchis carbo patesaumon moules saumonriz cabilla'.split(' '));
const CHER = new Set('stjacques gigot rotiboeuf encroute canardsar dindemarron paella'.split(' '));
const LOURD = new Set(['boeuf','porc','agneau','veau','fromage']);
const GOUTS = [[1,'J’adore'],[0,'Ça va'],[-1,'Bof'],[-2,'Jamais']];
/* Les 20 premières cartes : ce qui divise le plus. */
const CARTES = 'champignon blanquette saumon epinard curry aubergine raclette crevette choufleur hachis chevre endive couscous courgette betterave quiche lentille poivron burger dahl'.split(' ');
const jourSem = c => (dateDe(c).getDay()+6) % 7;
const estSoir = c => c[10] === 's';
const creneaux = (n, debut = isoJour(new Date())) => Array.from({length:n}, (_,i) => decale(debut,i)).flatMap(j => [j+'m', j+'s']);

const gens = () => cles('p:').map(k => lire(k)).sort((a,b) => (a.o||0)-(b.o||0) || (a.id < b.id ? -1 : 1));
const rdvs = () => cles('e:').map(k => ({...lire(k), id:k.slice(2)})).filter(e => e.a >= isoJour(new Date())).sort((a,b) => a.de < b.de ? -1 : 1);
const rdvDe = c => rdvs().find(e => e.de <= c && c <= e.a);
const quotidien = () => !!lire('s:quotidien');
const reponse = (e, p) => lire('q:'+e.id+':'+p.id);
const creneauxRdv = e => { const L = []; for (let j = e.de.slice(0,10); j <= e.a.slice(0,10) && L.length < 64; j = decale(j,1)) for (const z of 'ms') if (j+z >= e.de && j+z <= e.a) L.push(j+z); return L.filter(c => c >= isoJour(new Date())); };
/* Tous les repas à prévoir : les rendez-vous, plus les deux semaines à venir si on planifie tous les jours. */
const prevus = () => [...new Set([...rdvs().flatMap(creneauxRdv), ...(quotidien() ? creneaux(14) : [])])].sort();
function estLa(p, c) {
  const r = lire('r:'+c+':'+p.id); if (r !== null) return r;
  if (rdvs().some(e => { if (c < e.de || c > e.a || !(e.inv||[]).includes(p.id)) return false; const q = reponse(e, p); return !q || q.v === 'oui' || q.v === 'partie' && q.de <= c && c <= q.a; })) return true;
  return quotidien() && !!(p.sem||[])[jourSem(c)*2 + (estSoir(c)?1:0)];
}
const presents = c => gens().filter(p => estLa(p, c));
function contexte(c) {
  const k = lire('k:'+c) || {}, md = c.slice(5);
  const e = rdvDe(c), auto = e && e.fete ? 'fete' : ['12-24s','12-25m','12-31s','01-01m'].includes(md) ? 'fete' : jourSem(c) === 6 && !estSoir(c) ? 'temps' : jourSem(c) === 5 && estSoir(c) ? 'temps' : 'normal';
  return {ctx: k.ctx || auto, g: k.g || 0, off: !!k.off};
}
const actif = c => { const k = contexte(c); return !k.off && (presents(c).length > 0 || k.g > 0); };
const gout = (pid, id) => lire('g:'+pid+':'+id) || 0;
const tousPlats = () => ({...PLATS, ...Object.fromEntries(cles('x:').map(k => [k, platMaison(k)]))});
function platMaison(k) {
  const x = lire(k);
  return {id:k, n:x.n, min:x.min||40, fam:'maison', sai:'', rep:(x.m?'m':'')+(x.f?'f':'')+'l', ing:(x.ing||[]).filter(i => ING[i.id]), v:null, rec:x.rec ? [x.rec] : [], x:x.x||[], maison:true};
}
const plat = id => PLATS[id] || (id && id.startsWith('x:') && lire(id) ? platMaison(id) : null);

/* Contrôle de chaque donnée lue (téléphone, sauvegarde, autre membre). Rend undefined si elle est inutilisable. */
const CRENEAU = /^\d{4}-(0\d|1[0-2])-([0-2]\d|3[01])[ms]$/;
function propre(k, v) {
  if (typeof k !== 'string' || !/^[a-z]:[\w:-]{1,110}$/.test(k)) return undefined;
  if (v === null) return null;
  const o = typeof v === 'object' && !Array.isArray(v), t = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', L = x => Array.isArray(x) ? x : [], id = k.slice(2);
  switch (k[0]) {
    case 'p': return o && t(v.n,24) ? {...v, id, n:t(v.n,24), age:PART[v.age] ? v.age : 'adulte', al:L(v.al).filter(a => ALLERG[a]), re:L(v.re).filter(a => REGIMES[a]), sem:Array.from({length:14}, (_,i) => L(v.sem)[i] ? 1 : 0), col:Math.abs(Math.trunc(+v.col)) || 0, o:+v.o || 0} : undefined;
    case 'g': return [-2,-1,0,1].includes(v) ? v : undefined;
    case 'r': return CRENEAU.test(id.slice(0,11)) && typeof v === 'boolean' ? v : undefined;
    case 'm': if (!CRENEAU.test(id) || !o) return undefined; { const m = {}; for (const c of ['d','e','s']) if (t(v[c],80)) m[c] = t(v[c],80); if (CRENEAU.test(v.r)) m.r = v.r; if (v.why) m.why = t(v.why,200); if (v.man) m.man = t(v.man,3); if (v.no) m.no = L(v.no).filter(x => typeof x === 'string').slice(-25); return m; }
    case 'k': return CRENEAU.test(id) && o ? {...(CTX[v.ctx] ? {ctx:v.ctx} : {}), g:Math.min(30, Math.max(0, Math.trunc(+v.g) || 0)), off:!!v.off} : undefined;
    case 'e': return o && CRENEAU.test(v.de) && CRENEAU.test(v.a) && v.de <= v.a ? {n:t(v.n,40), de:v.de, a:v.a, inv:L(v.inv).filter(x => typeof x === 'string'), fete:!!v.fete} : undefined;
    case 'q': return !o || !['oui','non','partie'].includes(v.v) || v.v === 'partie' && !(CRENEAU.test(v.de) && CRENEAU.test(v.a)) ? undefined : v.v === 'partie' ? {v:v.v, de:v.de, a:v.a} : {v:v.v};
    case 'c': return ING[id] && Array.isArray(v) ? v.filter(x => typeof x === 'string') : undefined;
    case 'a': return o && t(v.n,80) ? {n:t(v.n,80), ok:!!v.ok} : undefined;
    case 'i': return o && t(v.n,60) ? {n:t(v.n,60), q:t(v.q,24)} : undefined;
    case 'x': { const ing = o ? L(v.ing).filter(i => i && ING[i.id]).map(i => ({id:i.id, q:Math.max(+i.q || 0, .05)})) : []; return ing.length && t(v.n,60) ? {n:t(v.n,60), min:+v.min || 40, ing, x:L(v.x).filter(a => ALLERG[a]), m:!!v.m, f:!!v.f, rec:t(v.rec,1500)} : undefined; }
    case 'f': return typeof v === 'string' && v.length < 48000 && v.startsWith('data:image/jpeg;base64,') ? v : undefined;
    case 's': return ['string','number','boolean'].includes(typeof v) ? v : undefined;
  }
}
const trier = E => { const R = {}; for (const [k,x] of Object.entries(E && typeof E === 'object' ? E : {})) { if (!x || !(x.t >= 0)) continue; const v = propre(k, x.v); if (v !== undefined) R[k] = {v, t:+x.t}; } return R; };

/* Comment une personne mange ce plat : interdit, version adaptée, morceaux mis de côté, avis. */
function assiette(d, p) {
  const a = {ko:[], sans:[], variante:false, contre:[], refus:[], aime:0};
  const tout = [...d.ing, ...(d.v ? d.v.ing : [])];
  for (const t of p.al || []) {
    const i = tout.find(i => ING[i.id].t.includes(t));
    if (i || d.x.includes(t)) a.ko.push(ALLERG[t] + (i ? ' (' + ING[i.id].n.toLowerCase() + ')' : ''));
  }
  const re = p.re || [];
  if (re.includes('mache') && !d.rep.includes('m')) a.ko.push('pas facile à mâcher');
  const interdit = i => { const t = ING[i.id].t;
    return re.includes('vege') && (t.includes('via') || t.includes('poi') || t.includes('cru')) || re.includes('porc') && t.includes('porc') || re.includes('alc') && t.includes('alc'); };
  const pb = d.ing.filter(interdit);
  const dur = pb.filter(i => !i.opt);
  if (dur.length) {
    if (d.v && !dur.some(i => ING[i.id].t.includes('alc')) && !d.v.ing.some(interdit)) a.variante = true;
    else a.ko.push(ING[dur[0].id].n.toLowerCase());
  }
  pb.forEach(i => { if (i.opt || a.variante) a.sans.push(i.id); });
  for (const i of [...d.ing, ...(a.variante ? d.v.ing : [])]) {
    if (a.sans.includes(i.id)) continue;
    const g = gout(p.id, i.id);
    if (g > 0) a.aime += 1.5;
    if (g < 0) i.opt ? a.sans.push(i.id) : (g < -1 ? a.refus : a.contre).push(ING[i.id].n.toLowerCase());
  }
  const g = gout(p.id, d.id);
  if (g > 0) a.aime += 5;
  if (g < 0) (g < -1 ? a.refus : a.contre).push('ce plat');
  a.note = Math.min(a.aime, 7) - Math.min(a.contre.length, 3)*2.5 - a.refus.length*16 - a.sans.length*.5;
  return a;
}
function juger(d, qui) {
  const r = {ko:[], refus:[], contre:[], adapte:[], fans:[], note:0};
  if (!qui.length) return r;
  const ns = qui.map(p => { const a = assiette(d, p);
    if (a.ko.length) r.ko.push({p, quoi:a.ko}); else if (a.refus.length) r.refus.push({p, quoi:a.refus}); else if (a.contre.length) r.contre.push({p, quoi:a.contre});
    if (a.variante) r.adapte.push({p, txt:d.v.n.toLowerCase()});
    const s = a.sans.filter(i => !(a.variante && ING[i].t.some(t => ['via','poi','cru'].includes(t))));
    if (s.length) r.adapte.push({p, txt:'sans ' + s.map(i => ING[i].n.toLowerCase()).join(', sans ')});
    if (gout(p.id, d.id) > 0) r.fans.push(p);
    return a.note; });
  r.note = ns.reduce((x,y) => x+y, 0)/ns.length + .5*Math.min(...ns);
  return r;
}
const hasard = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const ecart = (a, b) => Math.round((dateDe(a)-dateDe(b))/864e5)*2 + (estSoir(a)?1:0) - (estSoir(b)?1:0);
const estCours = d => d.fam === 'ent' || d.fam === 'des';

/* Classement des plats possibles pour un créneau. cat : 'plat', 'ent' ou 'des'. */
function classer(c, cat = 'plat') {
  const qui = presents(c), {ctx} = contexte(c), mois = +c.slice(5,7), saison = mois >= 5 && mois <= 9 ? 'e' : 'h';
  const champ = {plat:'d', ent:'e', des:'s'}[cat];
  const autres = cles('m:').map(k => ({c:k.slice(2), d:lire(k)[champ]})).filter(o => o.d && o.c !== c && Math.abs(ecart(o.c, c)) <= 40 && (o.c < isoJour(new Date()) || actif(o.c)));
  // Équité : qui a déjà eu un « bof » dans les repas voisins passe en priorité.
  const lese = {}; if (cat === 'plat') for (const o of autres) if (Math.abs(ecart(o.c, c)) <= 4) { const f = plat(o.d); if (f) for (const p of qui) if (estLa(p, o.c) && assiette(f, p).contre.length) lese[p.id] = (lese[p.id]||0) + 1; }
  const nb = qui.length + contexte(c).g, avant = autres.find(o => ecart(c, o.c) === 1), fAvant = avant && plat(avant.d);
  const graine = lire('s:graine') || '';
  return Object.values(tousPlats()).filter(d => cat === 'plat' ? !estCours(d) : d.fam === cat).map(d => {
    const j = juger(d, qui); let n = j.note;
    if (d.sai && d.sai !== saison) n -= 9;
    for (const o of autres) {
      const e = Math.abs(ecart(o.c, c));
      if (o.d === d.id) n -= e <= 16 ? 14 : 5;
      else if (cat === 'plat' && e <= 3) { const f = plat(o.d); if (f && f.fam === d.fam) n -= 5 - e; }
    }
    n -= j.refus.length*14;
    for (const x of j.contre) n -= (lese[x.p.id]||0)*4;
    if (cat === 'plat') {
      if (nb >= 6) n += VEILLE.has(d.id) ? 2 : 0;
      if (nb >= 7 && MINUTE.has(d.id)) n -= 9;
      if (CHER.has(d.id)) n -= ctx === 'fete' ? -4 : ctx === 'temps' ? 3 : 10;
      if (d.id === 'raclette' && nb < 3) n -= 8;
      if (fAvant && LOURD.has(fAvant.fam)) n += LOURD.has(d.fam) ? -2 : ['legumes','poisson'].includes(d.fam) ? 2 : 0;
      if (ctx === 'presse') n -= Math.max(0, d.min-25)*.6;
      if (ctx === 'normal') n -= Math.max(0, d.min - (VEILLE.has(d.id) ? 60 : 42))*.3;
      if (ctx === 'temps') n += d.min > 45 ? 3 : 0;
      if (ctx === 'fete') n += d.rep.includes('f') ? 8 : -8;
      if (estSoir(c) && ctx !== 'fete') n += d.rep.includes('l') ? 2 : -1;
      if (d.maison) n += 1.5;
    } else if (ctx === 'fete') n += d.rep.includes('f') ? 4 : 0;
    return {d, j, n: n + hasard(graine + c + d.id)*3};
  }).sort((a,b) => b.n - a.n);
}
const possibles = (c, cat) => classer(c, cat).filter(x => !x.j.ko.length);
const besoin = (c, cat) => cat === 'plat' || ['fete', ...(cat === 'des' ? ['temps'] : [])].includes(contexte(c).ctx);

/* Complète les repas vides et remplace ceux qui ne vont plus. Rend les changements [clé, valeur]. */
function ajuster(poser, raison) {
  const change = [];
  for (const c of prevus()) {
    if (!actif(c)) continue;
    const qui = presents(c), avant = lire('m:'+c), m = {...(avant || {})};
    let touche = false;
    for (const [cat, ch] of [['plat','d'],['ent','e'],['des','s']]) {
      if (!besoin(c, cat)) { if (m[ch] && !(m.man||'').includes(ch)) { delete m[ch]; touche = true; } continue; }
      if (cat === 'plat' && m.r) { const s = lire('m:'+m.r); if (!s || s.d !== m.d || !actif(m.r)) { delete m.r; delete m.d; touche = true; } }
      const d = plat(m[ch]);
      if (d && (m.man||'').includes(ch)) continue;
      if (d) {
        const j = juger(d, qui), {ctx} = contexte(c);
        const lent = cat === 'plat' && (ctx === 'presse' && d.min > 30 || ctx === 'normal' && d.min > (VEILLE.has(d.id) ? 125 : 75));
        const feteKo = cat === 'plat' && ctx === 'fete' && !d.rep.includes('f');
        const tropBof = j.contre.length > qui.length/2;
        if (!j.ko.length && !j.refus.length && !tropBof && !(lent && !m.r) && !feteKo) continue;
        const b = possibles(c, cat)[0];
        if (!j.ko.length && (!b || b.d.id === d.id || b.j.refus.length*20 + b.j.contre.length >= j.refus.length*20 + j.contre.length && !lent && !feteKo)) continue;
        const pb = j.ko[0] || j.refus[0] || j.contre[0]; if (cat === 'plat') delete m.r;
        if (cat === 'plat') m.why = d.n + (pb ? ' ne convenait pas à ' + pb.p.n + ' : ' + pb.quoi[0] : lent ? ' était trop long à préparer' : ' était trop simple pour une fête');
        if (b) m[ch] = b.d.id; else delete m[ch];
        touche = true; continue;
      }
      if (cat === 'plat') { const r = restes(c, qui); if (r) { m.d = r.d; m.r = r.c; delete m.why; touche = true; continue; } }
      const b = possibles(c, cat)[0];
      if (b) { m[ch] = b.d.id; if (cat === 'plat') delete m.why; touche = true; }
      else if (m[ch]) { delete m[ch]; touche = true; }
    }
    if (touche) { poser('m:'+c, m, !avant && !raison); change.push(c); }
  }
  return change;
}

/* Un midi ordinaire peut finir le plat de la veille au soir : on cuisine alors pour deux repas. */
function restes(c, qui) {
  const s = decale(c, -1) + 's', o = lire('m:'+s);
  if (estSoir(c) || contexte(c).ctx !== 'normal' || !o || o.r || s < isoJour(new Date()) || !actif(s) || !VEILLE.has(o.d) || hasard('restes' + c) > .55) return null;
  const j = juger(plat(o.d), qui); return j.ko.length || j.refus.length || j.contre.length > qui.length/3 ? null : {c:s, d:o.d};
}
const suiteDe = c => prevus().find(x => (lire('m:'+x)||{}).r === c && actif(x));

/* Quantités d'un plat pour un créneau : chacun selon son âge et ce qu'il mange vraiment. */
function quantites(d, c) {
  const q = {}, plus = (i, x) => q[i] = (q[i]||0) + x;
  for (const p of presents(c)) { const a = assiette(d, p), f = PART[p.age] || 1;
    d.ing.forEach(i => { if (!a.sans.includes(i.id)) plus(i.id, i.q*f); });
    if (a.variante) d.v.ing.forEach(i => plus(i.id, i.q*f)); }
  const g = contexte(c).g; if (g) d.ing.forEach(i => plus(i.id, i.q*g));
  return q;
}
function fmtQte(id, q) {
  const u = ING[id].u;
  if (u === 'pc') return String(Math.max(1, Math.ceil(q - .15)));
  const r = q < 100 ? Math.ceil(q/10)*10 : Math.ceil(q/50)*50, gd = u === 'ml' ? 'L' : 'kg';
  return r >= 1000 ? String(Math.round(r/100)/10).replace('.', ',') + ' ' + gd : r + ' ' + u;
}
function courses(liste) {
  const L = {};
  for (const c of liste) { if (!actif(c)) continue;
    const m = lire('m:'+c) || {};
    for (const id of [m.e, m.d, m.s]) { const d = plat(id); if (!d) continue;
      const cle = c + '|' + id, q = quantites(d, c);
      for (const i in q) { const l = L[i] = L[i] || {id:i, q:0, reste:0, cles:[], pour:[]};
        const pris = (lire('c:'+i) || []).includes(cle);
        l.q += q[i]; if (!pris) l.reste += q[i]; l.cles.push(cle); if (!l.pour.includes(d.n)) l.pour.push(d.n); } } }
  return Object.values(L);
}
