// Appli « Code » d'Adrien, v2 (15/12/2026) : jeux + examen blanc, plan express, démarches, conduite, Jour J, duo avec Pauline, garage, boss du dimanche.
// Tout reste dans le téléphone (localStorage) ; seuls les scores et statuts du duo partent dans la petite base Apps Script (code-route/duo).
(function(){
const D=window.CODE_DATA,COURS=window.COURS,APP=window.APPRENDRE,PPLUS=window.PANNEAUX_PLUS,P=window.PERMIS,JJ=window.JOURJ,$=s=>document.querySelector(s),app=$("#app");
D.quiz=D.quiz.concat(window.PLUS);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const hasard=a=>a[Math.random()*a.length|0];
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const auj=()=>iso(new Date());
const jourN=s=>Math.floor(new Date(s+"T12:00:00").getTime()/864e5);
const lundi=(s)=>{const d=s?new Date(s+"T12:00:00"):new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const dateFr=(s,long)=>new Date(s+"T12:00:00").toLocaleDateString("fr-FR",long?{weekday:"long",day:"numeric",month:"long"}:{day:"numeric",month:"short"});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// ---- profil : ?profil=pauline est mémorisé au premier lancement (et l'icône d'accueil garde le bon lien)
const qs=new URLSearchParams(location.search);
try{const p=qs.get("profil");if(p==="pauline"||p==="adrien")localStorage.setItem("code-profil",p)}catch(e){}
const QUI=(()=>{try{return localStorage.getItem("code-profil")}catch(e){return null}})()==="pauline"?"pauline":"adrien";
const COACH=QUI==="pauline",CLE=COACH?"code-pauline-v1":"code-adrien-v1",MOI=COACH?"Pauline":"Adrien",LUI=COACH?"Adrien":"Pauline",AUTRE=COACH?"adrien":"pauline";
if(COACH){const m=$('link[rel="manifest"]');if(m)m.href="manifest-pauline.webmanifest"}

// ---- état local
let S;
function charger(){let s={};try{s=JSON.parse(localStorage.getItem(CLE))||{}}catch(e){}
 S=Object.assign({boites:{},xp:0,serie:{cur:0,best:0,last:null},jour:{date:null,n:0,bonus:false},records:{chrono:0},examens:[],dateExam:"2027-02-26",parties:0,erreursTh:{},
  demarches:{},heures:0,comp:{},man:{},garage:{c:"#E5432B",acc:[]},boss:{},histo:{},bw:{s:null,n:0},jj:{},ouvert:null},s);
 ["boites","serie","jour","records","erreursTh","demarches","comp","man","garage","boss","histo","bw","jj"].forEach(k=>{if(typeof S[k]!=="object"||!S[k]||Array.isArray(S[k]))S[k]={}});
 if(!Array.isArray(S.examens))S.examens=[];if(!Array.isArray(S.garage.acc))S.garage.acc=[];if(!S.garage.c)S.garage.c="#E5432B";
 if(S.serie.last&&jourN(auj())-jourN(S.serie.last)>1)S.serie.cur=0;
 if(S.jour.date!==auj())S.jour={date:auj(),n:0,bonus:false};
 if(S.bw.s!==lundi())S.bw={s:lundi(),n:0};
 window.GARAGE=S.garage}
const sauver=()=>{try{localStorage.setItem(CLE,JSON.stringify(S))}catch(e){}};
charger();

// ---- niveaux, préparation
function niveau(){let i=0;D.niveaux.forEach((n,k)=>{if(S.xp>=n[0])i=k});const cur=D.niveaux[i],nxt=D.niveaux[i+1];
 return {i,nom:cur[1],min:cur[0],max:nxt?nxt[0]:cur[0],suivant:nxt?nxt[1]:null}}
// « Prêt pour l'examen » : part des questions maîtrisées (boîte ≥ 3) ; avec des examens blancs : 60 % maîtrise + 40 % moyenne des 3 derniers.
function pret(){const ids=D.quiz.map(q=>q.id).concat(D.situations.map(q=>q.id));
 const m=ids.filter(id=>(S.boites[id]||{}).b>=3).length/ids.length;
 const ex=S.examens.slice(-3);if(!ex.length)return Math.round(m*100);
 const moy=ex.reduce((a,e)=>a+e,0)/ex.length/40;return Math.round((m*.6+moy*.4)*100)}
// le grand chiffre dessiné comme une route ; fond : rouge, bleu ou papier
const FONDS={rouge:{encre:"#1B1714",ombre:"#1B42A8",garage:{c:"#F1EBE1"}},bleu:{encre:"#F1EBE1",ombre:"#E5432B",ligne:"#1B42A8"},papier:{}};
const heros=(fond,v,p,o)=>{o=o||{};return `<div class="heros f-${fond} d${String(v).length} ${o.cls||""}${o.rate?" rate":""}">${o.avant?`<span class="hx">${o.avant}</span>`:""}${routeSVG(v,Object.assign({p:Math.max(0,Math.min(1,p||0)),rate:o.rate,min:o.rate?230:0},FONDS[fond]))}${o.suite?`<span class="hx${o.suite.length>3?" long":""}">${esc(o.suite)}</span>`:""}</div>`};
const tuile=(go,nom,etat,v,sur,fond)=>`<button class="tuile f-${fond}" data-go="${go}"><span><b>${nom}</b><i>${esc(etat)}</i></span><span class="frac">${routeSVG(v,Object.assign({p:.5},FONDS[fond]))}<em>/${sur}</em></span></button>`;
const titre=(h,l)=>`<div class="titre"><h1>${h}</h1><p>${l}</p></div>`;
const joursExam=()=>Math.ceil((new Date(S.dateExam+"T09:00:00")-new Date())/864e5);

// ---- répétition espacée (boîtes de Leitner 1 à 5)
const INTER=[0,0,1,3,7,16];
function noter(id,ok,th){const b=S.boites[id]||{b:0,due:0};const today=jourN(auj());
 if(ok){b.b=Math.min(5,(b.b||0)+(b.b?1:2))}else{b.b=1;if(th)S.erreursTh[th]=(S.erreursTh[th]||0)+1}
 b.due=today+INTER[b.b];b.vu=today;S.boites[id]=b}
function choisir(liste,n){const today=jourN(auj());const rate=[],neuf=[],dues=[],autres=[];
 melange(liste).forEach(q=>{const b=S.boites[q.id];if(!b)neuf.push(q);else if(b.b<=2&&b.due<=today)rate.push(q);else if(b.due<=today)dues.push(q);else autres.push(q)});
 // questions jamais vues : une plus dure, une plus simple, en alternance
 const dur=neuf.filter(q=>q.n===2),simple=neuf.filter(q=>q.n!==2);neuf.length=0;while(dur.length||simple.length){if(dur.length)neuf.push(dur.shift());if(simple.length)neuf.push(simple.shift())}
 const nRate=Math.min(rate.length,Math.ceil(n*.4));
 return rate.slice(0,nRate).concat(neuf,dues,rate.slice(nRate),autres).slice(0,n)}
const parId=id=>{const q=D.quiz.find(x=>x.id===id);if(q)return {type:"q",q};const s=D.situations.find(x=>x.id===id);return s?{type:"s",q:Object.assign({th:"situation"},s)}:null};

// ---- duo : file d'envoi hors ligne + état partagé en cache
const DUO="https://script.google.com/macros/s/AKfycbxNXw61aRUsQmVKyKRGhuf9j2U1PUdNw7XcWHabJS38BMHwe3U5MBpaiwPdOUf0GdC0/exec",DUOCLE="vXP7ZrKvJ2xm";
let E=null,FILE=[],enCours=false,vue="accueil",enJeu=false;
try{E=JSON.parse(localStorage.getItem("code-duo"))}catch(e){}
try{FILE=JSON.parse(localStorage.getItem("code-duo-file-"+QUI))||[]}catch(e){}
const sauverFile=()=>{try{localStorage.setItem("code-duo-file-"+QUI,JSON.stringify(FILE))}catch(e){}};
function duo(op,data){if(op==="sync")FILE=FILE.filter(o=>o.op!=="sync");FILE.push(Object.assign({op,qui:QUI,cle:DUOCLE},data||{}));sauverFile();vider()}
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname); // essais sur le Mac : on n'écrit jamais dans la vraie base
async function vider(){if(LOCAL||enCours||navigator.onLine===false)return;enCours=true;
 try{while(FILE.length){const r=await fetch(DUO,{method:"POST",body:JSON.stringify(FILE[0])}).then(x=>x.json());if(r&&r.etat)majE(r.etat);FILE.shift();sauverFile()}}catch(e){}
 enCours=false}
function majE(e){const avant=JSON.stringify(E);E=e;try{localStorage.setItem("code-duo",JSON.stringify(e))}catch(x){}
 if(avant!==JSON.stringify(e)&&!enJeu&&(vue==="accueil"||vue==="duo")){const y=scrollY;aller(vue,true);scrollTo(0,y)}}
async function chargerDuo(){try{const r=await fetch(DUO+"?a=etat").then(x=>x.json());if(r&&r.etat)majE(r.etat)}catch(e){}}
function sync(){duo("sync",{semaine:lundi(),bonnes:S.bw.n,stats:{serie:S.serie.cur,xp:S.xp,niveau:niveau().nom,pret:pret(),jour:S.jour.n,jourN:S.jour.date,heures:S.heures,
 dernierExamen:S.examens.length?S.examens[S.examens.length-1]:null,demarches:Object.keys(S.demarches),garage:S.garage,boss:Object.keys(S.boss).filter(k=>S.boss[k]>=8).length}})}
addEventListener("online",vider);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){vider();chargerDuo()}});
const pts=j=>E?(E.bonnes[j]||0)+(E.bonus[j]||0):0;

// ---- plan express jour par jour jusqu'à l'examen du code
const DEBUT="2026-12-15",THS=Object.keys(D.themes);
function planDu(s){const n=jourN(s)-jourN(DEBUT),fin=jourN(S.dateExam)-jourN(s),dow=new Date(s+"T12:00:00").getDay();
 const theme=THS[((n%THS.length)+THS.length)%THS.length];
 const phase=fin<0?"Après le code":fin===0?"Jour J du code":fin<=10?"Sprint final":n<14?"Les bases et les démarches":n<42?"Tous les thèmes":"Examens blancs";
 const examen=fin>0&&(fin<=10||(n>=14&&(dow===3||dow===6))||(n>=42&&dow!==0));
 return {theme,phase,examen,boss:dow===0&&fin>0,fin,code:fin===0}}
// route de l'accueil : ta voiture avance du 15/12 au jour de l'examen ; un repère par démarche faite
const prochaineEtape=()=>P.etapes.find(e=>!S.demarches[e.id]);
const bossFait=()=>S.boss[lundi()]!=null;

// ---- outils d'écran
function ecran(html,cls){app.className=cls||"";
 // typographie française : jamais de « ? », « : » ou guillemet seul à la ligne
 app.innerHTML=html.replace(/ ([?!:;»])/g,"\u00a0$1").replace(/(\d) (h|min|m|km|XP|%|sur)\b/g,"$1\u00a0$2").replace(/« /g,"«\u00a0");window.scrollTo(0,0);poserVoitures(app,(app.querySelector("h1")||{}).textContent+[...app.querySelectorAll(".nb")].map(n=>n.dataset.p).join());
 const af=app.querySelector(".affiche");if(af)(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{af.classList.add("anim");setTimeout(()=>af.classList.remove("anim"),1000)})}
function toast(t){const e=document.createElement("div");e.className="toast";e.setAttribute("role","status");e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}
const haut=(d,h)=>`${h?`<h1 class="cache">${h}</h1>`:""}<div class="haut"><button class="retour" data-go="accueil">← Accueil</button><span>${d||""}</span></div>`;
app.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b){aller(b.dataset.go);return}
 const a=e.target.closest("[data-act]");if(a)agir(a.dataset.act,a)});
async function copier(t){try{await navigator.clipboard.writeText(t);toast("Copié")}catch(e){prompt("Copie ce texte :",t)}}

// ---- bandeaux du duo (accueil)
function bandeaux(){if(!E)return"";let h="";
 (E.defis||[]).filter(d=>d.pour===QUI&&!d.fait).slice(0,2).forEach(d=>{h+=`<div class="defi"><b class="m petit">Défi du jour de ${esc(d.par==="pauline"?"Pauline":"Adrien")}</b><br>${d.cible}/${d.total} à battre${d.mot?" · « "+esc(d.mot)+" »":""}. Réussi = +30 points.<br><button data-act="defi:${esc(d.id)}">Relever le défi</button></div>`});
 (E.duels||[]).filter(d=>d.par!==QUI&&d.scores[QUI]==null).slice(0,2).forEach(d=>{h+=`<div class="defi bleu"><b class="m petit">Duel</b><br>${LUI} a fait ${d.scores[AUTRE]}/${d.total}. Mêmes questions pour toi. Gagné = +20 points.<br><button data-act="duel:${esc(d.id)}">Jouer le duel</button></div>`});
 if(E.dette&&!E.dette.vu&&E.dette.perdant===QUI)h+=`<div class="defi"><b class="m petit">Semaine perdue</b><br>Ton gage : ${esc(E.dette.gage)}.<br><button data-act="gagevu">C'est noté</button></div>`;
 return h}

// ---- session du jour (../session.html) : temps réel passé ici, compté seulement écran visible et touché depuis moins de 45 s
const lireLS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const tempsJour=()=>{const t=lireLS("session-temps");return t&&t.jour===auj()?t.s||0:0};
const sessionJour=()=>{const s=COACH?null:lireLS("session-v1");return s&&s.jour===auj()?s:null};
const resteSession=s=>S.jour.date===auj()&&S.jour.n>=(s.seances||3)?0:Math.max(0,(s.min||15)*60-tempsJour());
let touche=Date.now();["pointerdown","keydown","scroll"].forEach(e=>addEventListener(e,()=>{touche=Date.now()},{passive:true}));
function lienSession(){const s=sessionJour();if(!s)return"";const r=resteSession(s);
 return `<a class="btn lien" id="lien-session" href="../session.html">${r?"Session : encore "+Math.ceil(r/60)+" min":"Session finie : débloquer"}</a>`}
// session finie → déblocage tout seul, une fois par jour, jamais au milieu d'une série. Au toucher si possible : Safari ouvre plus volontiers une autre app après un geste.
function debloquerSeul(){const s=sessionJour();if(!s||s.lance||enJeu||resteSession(s))return;
 s.lance=true;try{localStorage.setItem("session-v1",JSON.stringify(s))}catch(e){return}
 toast("Session finie : ton iPhone se débloque");
 location.href="shortcuts://run-shortcut?name="+encodeURIComponent("Fin de session")+"&input=text&text=fini-"+auj()}
if(!COACH)document.addEventListener("click",()=>debloquerSeul());
if(!COACH)setInterval(()=>{if(!document.hidden)debloquerSeul();if(document.hidden||Date.now()-touche>45e3)return;
 const s=sessionJour(),avant=s?resteSession(s):0;
 try{localStorage.setItem("session-temps",JSON.stringify({jour:auj(),s:tempsJour()+1}))}catch(e){}
 if(!s)return;const r=resteSession(s),l=document.getElementById("lien-session");if(l)l.outerHTML=lienSession();
 if(avant&&!r&&enJeu)toast("Temps fini : termine ta série et ça se débloque")},1000);

// ---- accueil
const PHRASES0=["Zéro jour. Tout le monde commence piéton.","Le code ne va pas s'apprendre tout seul pendant que tu scrolles."];
const PHRASES=["{n} jours d'affilée. La route n'a qu'à bien se tenir.","{n} jours. Même le contrôle technique est moins régulier que toi.","{n} jours. Ton moniteur imaginaire est fier.","Série de {n}. Ne la laisse pas caler.","{n} jours sans lâcher. C'est plus que la plupart des clignotants."];
function carteJour(){const p=planDu(auj()),et=prochaineEtape(),n=S.jour.n;
 const l=[];
 if(p.code)l.push(["code","Examen du code aujourd'hui. Respire, lis chaque question jusqu'au bout.",false]);
 l.push(["theme",`Séance 1 · thème du jour : ${D.themes[p.theme]}`,n>=1]);
 l.push([n%2?"situations":"panneaux",`Séance 2 · ${n%2?"tu fais quoi ?":"panneaux"}`,n>=2]);
 l.push(["flash","Séance 3 · série flash",n>=3]);
 if(p.examen)l.push(["examen","Examen blanc du jour · 40 questions",S.histo[auj()]&&S.histo[auj()].ex]);
 if(p.boss)l.push(["boss","Boss du dimanche · 10 pièges",bossFait()]);
 if(et&&!COACH){const tard=jourN(et.quand)<jourN(auj());l[tard?"unshift":"push"](["etape:"+et.id,et.titre+(tard?"":" · avant le "+dateFr(et.quand)),false,tard])}
 return `<section class="carte-jour" aria-label="Aujourd'hui"><div class="cj-haut"><b class="m">Aujourd'hui</b><span class="petit">${esc(p.phase)}</span></div>
  ${l.map(x=>`<button class="cj ${x[2]?"fait":""}" data-go="${esc(x[0])}"><i aria-hidden="true"></i><span>${esc(x[1])}</span>${x[3]?'<em class="tard">En retard</em>':""}<span class="cache">${x[2]?"(fait)":""}</span></button>`).join("")}
  <button class="cj-plan" data-go="plan">Tout le plan jusqu'au ${dateFr(S.dateExam)} →</button></section>`}
function accueil(){charger();if(COACH)return coachAccueil();
 const n=niveau(),p=pret(),j=joursExam(),serie=S.serie.cur;
 const defi=qs.get("defi");let defiH="";
 if(defi){const [a,b,mode]=defi.split("-");const nomJeu={flash:"série flash",panneaux:"panneaux",chrono:"chrono",situations:"tu fais quoi",examen:"examen blanc"}[mode];
  if(nomJeu)defiH=`<div class="defi">On t'a lancé un défi : ${esc(a)}${b&&b!=="0"?"/"+esc(b):" points"} en ${nomJeu}. Bats ce score.<br><button data-go="${esc(mode)}">Relever le défi</button></div>`}
 const phrase=(serie>1?hasard(PHRASES):serie===1?"Jour 1. T'as démarré sans caler. Respect.":hasard(PHRASES0)).replace("{n}",serie);
 const lock=n.i<2;
 const nd=P.etapes.filter(e=>S.demarches[e.id]).length;
 ecran(`<div class="haut"><span>Code de la route</span><span>${j>0?"J-"+j:"Jour J"}</span></div>
 ${heros("rouge",p,p/100,{suite:"%"})}
 ${titre(p>=100?"prêt. Vas-y.":"prêt pour le code",phrase)}
 <button class="gros" data-go="${S.jour.n===0?"theme":S.jour.n===1?"situations":"flash"}">${S.jour.n>=3?"Encore une":"Séance "+(S.jour.n+1)} · 5 min</button>
 ${lienSession()}${defiH}${bandeaux()}
 ${carteJour()}
 <h2>S'entraîner</h2>
 <div class="menu">${ligneMenu("lecons","Les leçons","10 thèmes")}${ligneMenu("flash","Série flash","5 questions")}${ligneMenu("panneaux","Panneaux","10 à glisser")}${ligneMenu("chrono","Chrono",S.records.chrono?"record "+S.records.chrono:"60 secondes")}${ligneMenu("situations","Tu fais quoi ?","5 situations")}${ligneMenu(lock?"verrou":"examen","Examen blanc",lock?"encore "+(D.niveaux[2][0]-S.xp)+" XP":"40 questions")}${ligneMenu("boss","Boss du dimanche",new Date().getDay()===0?(bossFait()?"déjà affronté":"aujourd'hui"):(x=>x===1?"demain":"dans "+x+" jours")(7-new Date().getDay()))}</div>
 <h2>Le permis</h2>
 <div class="tuiles">${tuile("permis","Démarches","étapes faites",nd,P.etapes.length,"bleu")}${tuile("conduite","Conduite","heures de leçon",S.heures,P.heuresEVS,"papier")}${tuile("jourj","Jour J","cartes sues",Object.values(S.jj).filter(x=>x).length,100,"rouge")}</div>
 <h2>Le reste</h2>
 <div class="menu">${ligneMenu("duo","Duo avec Pauline",E?pts("adrien")+" – "+pts("pauline"):"")}${ligneMenu("garage","Mon garage",n.nom)}${ligneMenu("revisions","Mes erreurs","")}${ligneMenu("reglages","Réglages","")}</div>`)}
const ligneMenu=(go,nom,etat)=>`<button data-go="${go}"><b>${nom}</b><span>${esc(etat)}</span></button>`;

// ---- accueil de Pauline (coach + adversaire)
function coachAccueil(){const a=(E&&E.joueurs&&E.joueurs.adrien)||{},serie=a.serie||0,dem=(a.demarches||[]).length;
 ecran(`<h1 class="cache">Code · coach</h1><div class="haut"><span>Coach · Pauline</span><span>Examen d'Adrien J-${Math.max(0,joursExam())}</span></div>
 ${heros("bleu",a.pret||0,(a.pret||0)/100,{suite:"%"})}
 ${titre("Adrien","Prêt à "+(a.pret||0)+" % pour le code. Série : "+serie+" jour"+(serie>1?"s":"")+".")}
 <p class="phrase">${a.jourN===auj()?`Aujourd'hui : ${Math.min(a.jour||0,3)}/3 séances.`:"Pas encore joué aujourd'hui. Un petit défi ?"}${a.dernierExamen!=null?` Dernier examen blanc : ${a.dernierExamen}/40.`:""}</p>
 ${bandeaux()}
 <div class="score-sem"><div><b>${pts("pauline")}</b><span>Toi</span></div><div><b>${pts("adrien")}</b><span>Adrien</span></div></div>
 <p class="aide petit-m">Classement de la semaine · le perdant doit le gage du gagnant dimanche soir.</p>
 <button class="gros" data-act="choix:defi">Lancer le défi du jour</button>
 <div class="actions"><button class="btn" data-act="choix:duel">Ouvrir un duel</button><button class="btn" data-go="duo">Paris, gages et fil</button></div>
 <h2>Ses démarches · ${dem}/${P.etapes.length}</h2>
 <div class="mini-etapes">${P.etapes.map(e=>`<div class="${(a.demarches||[]).includes(e.id)?"fait":""}"><i aria-hidden="true"></i>${esc(e.titre)}</div>`).join("")}</div>
 <p class="aide">Leçons de conduite : ${a.heures||0}/${P.heuresEVS} h${a.boss?` · boss battus : ${a.boss}`:""}.</p>
 <h2>Jouer aussi</h2>
 <div class="jeux"><button class="jeu" data-go="flash"><b>Série flash</b><span>5 questions</span></button><button class="jeu" data-go="panneaux"><b>Panneaux</b><span>10 panneaux</span></button>
  <button class="jeu" data-go="chrono"><b>Chrono 60 s</b><span>Record : ${S.records.chrono||0}</span></button><button class="jeu" data-go="jourj"><b>Jour J</b><span>Interroge-le en voiture</span></button></div>
 <p class="aide">Chaque bonne réponse compte aussi pour ton classement de la semaine.</p>`)}

// ---- moteur de questions (série flash, thème, situations, examen, boss, défi, duel)
// pourquoi + à retenir, sous chaque réponse
const apprendre=id=>{const a=APP[id];return a?`<p class="pk"><b>Pourquoi</b>${esc(a[0])}</p>${a[1]?`<p class="astuce"><b>À retenir</b>${esc(a[1])}</p>`:""}`:""};
// hors examen, défi et duel : une question ratée revient à la fin de la série (sans compter dans le score)
function partieQuestions(items,mode,ctx){items=items.slice();const N=items.length,rejoue=!ctx&&["flash","theme","situations"].includes(mode);let i=0,score=0,combo=0,xp=0;const erreurs=[],rep=[];const exam=mode==="examen";enJeu=true;vue="jeu";
 function montre(){const it=items[i],q=it.q,bis=i>=N,multi=q.ok.length>1;let choix=new Set();
  const prog=N<=10?`<div class="prog">${items.slice(0,N).map((_,k)=>`<i class="${k<i?(rep[k]?"ok":"ko"):k===i?"cur":""}"></i>`).join("")}</div>`:`<div class="barre" style="margin:10px 0 14px"><i style="width:${i/N*100}%;background:var(--bleu)"></i></div>`;
  ecran(`${haut((ctx?({defi:"Défi · ",duel:"Duel · ",boss:"Boss · "}[ctx.type]||""):"")+(bis?"On la refait · "+(i-N+1)+"/"+(items.length-N):(i+1)+"/"+N))}${prog}
   <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="m petit gris">${esc(D.themes[q.th]||"Situation")}</span>${exam?"":`<span class="combo" id="combo">${combo>1?"×"+combo:""}</span>`}</div>
   ${it.type==="s"?window.sceneSVG(q.scene):""}
   <div class="q" role="heading" aria-level="1">${esc(q.q)}</div>${multi?'<div class="multi">Plusieurs réponses possibles</div>':""}
   <div class="opts">${melange(q.a.map((a,k)=>[a,k])).map(([a,k],n)=>`<button class="opt" data-k="${k}" aria-pressed="false"><span class="k">${"ABCD"[n]}</span><span>${esc(a)}</span></button>`).join("")}</div>
   <div id="retour"></div><div class="bas"><button class="valider" id="valider" ${multi||exam?"":"hidden"} disabled>Valider</button></div>`);
  const opts=[...app.querySelectorAll(".opt")],val=$("#valider");let fini=false;
  opts.forEach(o=>o.onclick=()=>{if(fini)return;const k=+o.dataset.k;
   if(multi){choix.has(k)?choix.delete(k):choix.add(k)}else{choix=new Set([k])}
   opts.forEach(x=>{const on=choix.has(+x.dataset.k);x.classList.toggle("sel",on);x.setAttribute("aria-pressed",on)});val.disabled=!choix.size;
   if(!multi&&!exam)corriger()});
  val.onclick=()=>{if(!fini&&choix.size)corriger()};
  function corriger(){fini=true;const ok=q.ok.length===choix.size&&q.ok.every(k=>choix.has(k));rep[i]=ok;
   if(!bis)noter(q.id,ok,q.th);
   if(bis){if(!ok)combo=0}else if(ok){score++;combo++;xp+=10+(combo>=3?5:0)}else{combo=0;erreurs.push({q,choix:[...choix]});if(rejoue)items.push(it)}
   if(exam){i++;i<items.length?montre():fin();return}
   opts.forEach(x=>{const k=+x.dataset.k;x.classList.remove("sel");if(q.ok.includes(k))x.classList.add(choix.has(k)?"bon":"manque");else if(choix.has(k))x.classList.add("faux")});
   const c=$("#combo");if(c){c.textContent=combo>1?"×"+combo:"";if(ok&&combo>1){c.classList.remove("saute");void c.offsetWidth;c.classList.add("saute")}}
   if(!ok)$(".opts").classList.add("tremble");
   $("#retour").innerHTML=`<div class="retour-q"><div class="verdict ${ok?"ok":""}">${ok?hasard(["Bien vu.","Exact.","Propre.","Validé."]):"Raté."}</div>${ok?"":`<div class="vanne">« ${esc(q.v)} »</div>`}<div class="expl">${esc(q.x)}</div>${apprendre(q.id)}${!ok&&rejoue&&!bis?'<p class="aide">Elle revient à la fin de la série.</p>':""}</div>`;
   val.hidden=false;val.disabled=false;val.textContent=i+1<items.length?"Suivant":"Voir mon score";
   val.onclick=()=>{i++;i<items.length?montre():fin()};
   $("#retour").scrollIntoView({behavior:"smooth",block:"nearest"})}
 }
 function fin(){if(exam){S.examens.push(score);S.examens=S.examens.slice(-20)}
  terminer({mode,score,total:N,xp,ctx,ids:items.slice(0,N).map(x=>x.q.id),erreurs:erreurs.map(e=>({q:e.q.q,r:e.q.ok.map(k=>e.q.a[k]).join(" + "),x:e.q.x,id:e.q.id}))})}
 montre()}

// ---- panneaux en swipe
function partiePanneaux(){const liste=choisir(D.panneaux,10).map(p=>({p,vraiGauche:Math.random()<.5}));let i=0,score=0,combo=0,xp=0;const erreurs=[];enJeu=true;vue="jeu";
 function montre(){const it=liste[i],p=it.p,g=it.vraiGauche?p.nom:p.piege,d=it.vraiGauche?p.piege:p.nom;
  ecran(`${haut((i+1)+"/10","Panneau "+(i+1))}<div class="prog">${liste.map((_,k)=>`<i class="${k<i?(liste[k].ok?"ok":"ko"):k===i?"cur":""}"></i>`).join("")}</div>
   <div style="display:flex;justify-content:space-between"><span class="m petit gris">Ce panneau veut dire…</span><span class="combo" id="combo">${combo>1?"×"+combo:""}</span></div>
   <div class="swipe-zone"><div class="carte" id="carte">${window.panneauSVG(p)}</div>
   <div class="cotes"><button class="cote g" data-c="g"><span class="m">← Glisse ici</span>${esc(g)}</button><button class="cote d" data-c="d"><span class="m">Glisse ici →</span>${esc(d)}</button></div></div>
   <div id="retour"></div><div class="bas"><button class="valider" id="suiv" hidden>Suivant</button></div>`);
  const carte=$("#carte");let x0=null,dx=0,fini=false;
  const rep=c=>{if(fini)return;fini=true;const ok=(c==="g")===it.vraiGauche;it.ok=ok;noter(p.id,ok,"panneau");
   carte.style.transform=`translateX(${c==="g"?-60:60}px) rotate(${c==="g"?-8:8}deg)`;
   app.querySelector(`.cote.${c}`).classList.add("vu");
   if(ok){score++;combo++;xp+=10+(combo>=3?5:0)}else{combo=0;carte.classList.add("tremble");erreurs.push({q:"Panneau",r:p.nom,x:(PPLUS[p.id]||"")+" Le piège était : « "+p.piege+" »."})}
   const cb=$("#combo");cb.textContent=combo>1?"×"+combo:"";if(ok&&combo>1)cb.classList.add("saute");
   $("#retour").innerHTML=`<div class="retour-q"><div class="verdict ${ok?"ok":""}">${ok?"Exact.":"Raté."}</div><div class="expl">${esc(p.nom)}.</div>${PPLUS[p.id]?`<p class="astuce"><b>Comment le lire</b>${esc(PPLUS[p.id])}</p>`:""}</div>`;
   const s=$("#suiv");s.hidden=false;s.textContent=i<9?"Suivant":"Voir mon score";s.onclick=()=>{i++;i<10?montre():terminer({mode:"panneaux",score,total:10,xp,erreurs})};$("#retour").scrollIntoView({behavior:"smooth",block:"nearest"})};
  app.querySelectorAll(".cote").forEach(b=>b.onclick=()=>rep(b.dataset.c));
  carte.addEventListener("pointerdown",e=>{if(fini)return;x0=e.clientX;carte.setPointerCapture(e.pointerId);carte.style.transition="none"});
  carte.addEventListener("pointermove",e=>{if(x0===null)return;dx=e.clientX-x0;carte.style.transform=`translateX(${dx}px) rotate(${dx/14}deg)`});
  const lacher=()=>{if(x0===null)return;carte.style.transition="";x0=null;if(Math.abs(dx)>70)rep(dx<0?"g":"d");else carte.style.transform="";dx=0};
  carte.addEventListener("pointerup",lacher);carte.addEventListener("pointercancel",lacher)}
 montre()}

// ---- chrono 60 s, vrai ou faux
function partieChrono(){let pile=melange(D.vf),k=0,score=0,combo=0,xp=0,fin=Date.now()+60000,fini=false;const erreurs=[];enJeu=true;vue="jeu";
 ecran(`${haut("Record "+(S.records.chrono||0),"Chrono")}<div style="display:flex;justify-content:space-between;align-items:end;margin-top:8px"><span class="temps" id="t">60</span><span class="combo" id="combo"></span></div>
  <div class="m petit gris" id="sc">0 point</div><div class="affirm" id="af" aria-live="polite"></div>
  <p class="aide">Une erreur = 2 secondes en moins.</p>
  <div class="vf bas"><button class="v" data-r="1">Vrai</button><button class="f" data-r="0">Faux</button></div>`);
 const af=$("#af"),t=$("#t");
 const suiv=()=>{if(k>=pile.length){pile=melange(D.vf);k=0}af.textContent=pile[k][0]};
 suiv();
 const tic=setInterval(()=>{const r=Math.max(0,Math.ceil((fin-Date.now())/1000));t.textContent=r;t.classList.toggle("court",r<=10);if(r<=0)stop()},200);
 app.querySelectorAll(".vf button").forEach(b=>b.onclick=()=>{if(fini)return;const it=pile[k],ok=(b.dataset.r==="1")===it[1];
  if(ok){score++;combo++;xp+=5+(combo>=5?2:0);af.classList.remove("flash-ok");void af.offsetWidth;af.classList.add("flash-ok")}
  else{combo=0;fin-=2000;erreurs.push({q:it[0],r:it[1]?"Vrai":"Faux",x:it[2]});af.classList.remove("flash-ko");void af.offsetWidth;af.classList.add("flash-ko")}
  $("#sc").textContent=score+(score>1?" points":" point");const c=$("#combo");c.textContent=combo>2?"×"+combo:"";
  k++;suiv()});
 function stop(){if(fini)return;fini=true;clearInterval(tic);const record=score>(S.records.chrono||0);if(record)S.records.chrono=score;
  terminer({mode:"chrono",score,total:0,xp,erreurs,record})}
 app.querySelector(".retour").addEventListener("click",()=>{fini=true;clearInterval(tic);enJeu=false},{capture:true})}

// ---- fin de partie
const FINS=[[0,["Bon. On va dire que c'était un échauffement.","La route t'a mis une claque. Revanche dans 5 minutes ?","Même le GPS aurait recalculé. Recommence."]],
 [.5,["Moitié-moitié. Comme un créneau en trois coups.","Pas mal. Pas encore le permis, mais pas mal.","Tu tiens la route. À peu près."]],
 [.8,["Propre. Le moniteur range son frein.","Joli. Tu commences à sentir la route.","Presque parfait. Presque."]],
 [1,["Sans faute. Tu peux klaxonner (en cas de danger seulement).","Parfait. L'examinateur s'ennuie déjà.","Carton plein. Ta série te remercie."]]];
const NOMS={flash:"série flash",theme:"thème du jour",panneaux:"panneaux",chrono:"chrono 60 s",situations:"tu fais quoi",examen:"examen blanc",boss:"boss du dimanche",mix:"mix 10 questions"};
function terminer(r){enJeu=false;vue="fin";const avant=niveau().i,a=auj();
 if(S.serie.last!==a){S.serie.cur=(S.serie.last&&jourN(a)-jourN(S.serie.last)===1)?S.serie.cur+1:1;S.serie.last=a}
 S.serie.best=Math.max(S.serie.best||0,S.serie.cur);
 if(S.jour.date!==a)S.jour={date:a,n:0,bonus:false};S.jour.n++;
 let gain=r.xp+20;if(S.jour.n>=3&&!S.jour.bonus){S.jour.bonus=true;gain+=50}
 const h=S.histo[a]||{n:0};h.n=S.jour.n;if(r.mode==="examen")h.ex=r.score;S.histo[a]=h;
 if(S.bw.s!==lundi())S.bw={s:lundi(),n:0};S.bw.n+=r.score;
 const ctx=r.ctx||{};let msgCtx="";
 if(ctx.type==="boss"){const ok=r.score>=8;S.boss[lundi()]=r.score;if(ok){gain+=100;msgCtx="Boss battu. Badge du dimanche gagné, +100 XP."}else msgCtx="Le boss t'a eu. Il en faut 8. Revanche dimanche prochain (ou relis tes erreurs ci-dessous)."}
 if(ctx.type==="defi"&&ctx.id){duo("defi_resultat",{id:ctx.id,score:r.score});msgCtx=r.score>=ctx.cible?`Défi relevé : ${r.score}/${r.total} contre ${ctx.cible}. +30 points au classement.`:`Défi raté : il fallait ${ctx.cible}.`}
 if(ctx.type==="duel"&&ctx.id){duo("duel_score",{id:ctx.id,score:r.score});msgCtx=`Duel joué : ${r.score}/${r.total}. ${LUI} avait fait ${ctx.autre}.`}
 if(ctx.type==="nouveau-defi"){const id=uid();duo("defi_creer",{id,mode:r.mode,ids:r.ids,cible:Math.max(1,r.score),total:r.total,mot:ctx.mot||""});msgCtx=`Défi envoyé à ${LUI} : ${Math.max(1,r.score)}/${r.total} à battre.`}
 if(ctx.type==="nouveau-duel"){const id=uid();duo("duel_creer",{id,mode:r.mode,ids:r.ids,total:r.total});duo("duel_score",{id,score:r.score});msgCtx=`Duel ouvert. ${LUI} doit faire mieux que ${r.score}/${r.total}.`}
 S.xp+=gain;S.parties=(S.parties||0)+1;sauver();sync();
 const n=niveau(),monte=n.i>avant;
 const ratio=r.total?r.score/r.total:Math.min(1,r.score/20);let msg="";FINS.forEach(f=>{if(ratio>=f[0])msg=hasard(f[1])});
 if(r.mode==="examen")msg=r.score>=35?"35 ou plus : examen réussi. Pour de vrai, ça se passe pareil.":"Il en faut 35. Regarde tes erreurs juste en dessous, c'est là que ça se joue.";
 if(r.record)msg="Nouveau record. "+msg;
 const nomJeu=NOMS[r.mode]||r.mode,g1=r.score,g2=r.total||S.records.chrono||r.score;
 const peutDefier=r.ids&&!ctx.type&&r.total;
 ecran(`<div class="haut"><span>${esc(nomJeu)}</span><span>Jour ${S.serie.cur}</span></div>
  <div class="score-h">${heros(ratio>=.6?"bleu":"papier",g1,g2?g1/g2:0,{suite:r.total?"/"+r.total:"",rate:ratio<.6})}</div><p class="cache">${g1} ${r.total?"bonnes réponses sur "+r.total:"points, record "+g2}</p>
  ${msgCtx?`<p class="fin-txt fort">${esc(msgCtx)}</p>`:""}<p class="fin-txt">${esc(msg)}</p>
  ${monte?`<p class="fin-txt niv">Nouveau niveau : ${esc(n.nom)}.${P.couleurs.some(c=>c[0]===n.i)||P.accessoires.some(x=>x[1]===n.i)?" Nouveauté dans ton garage.":""}</p>`:""}
  <div class="stats"><div><b>+${gain}</b><span>XP</span></div><div><b>${S.serie.cur}</b><span>jours d'affilée</span></div><div><b>${COACH?pts("pauline"):pret()+"%"}</b><span>${COACH?"points semaine":"prêt"}</span></div></div>
  <div class="actions"><button class="gros" id="rejouer">Rejouer</button>${peutDefier?`<button class="btn" id="defiduo">Défier ${LUI}</button>`:""}</div><div class="liens-fin"><button id="partage">Envoyer mon score</button><button data-go="accueil">Accueil</button></div>${lienSession()}
  ${r.erreurs.length?`<div class="erreurs"><h2>Retiens ça</h2>${r.erreurs.map(e=>`<div class="err"><div class="qq">${esc(e.q)}</div><div class="rr">${esc(e.r)}</div><div class="expl">${esc(e.x)}</div>${e.id?apprendre(e.id):""}</div>`).join("")}</div>`:""}`);
 $("#rejouer").onclick=()=>r.mode==="theme"&&THEME?quizTheme(THEME):aller(["boss"].includes(r.mode)?"accueil":r.mode);
 if(peutDefier)$("#defiduo").onclick=e=>{duo("defi_creer",{id:uid(),mode:r.mode,ids:r.ids,cible:Math.max(1,r.score),total:r.total,mot:""});e.target.disabled=true;e.target.textContent="Défi envoyé à "+LUI};
 $("#partage").onclick=async()=>{const url=location.origin+location.pathname+"?defi="+r.score+"-"+(r.total||0)+"-"+(["flash","panneaux","chrono","situations","examen"].includes(r.mode)?r.mode:"flash");
  const txt=`Code de la route : ${r.score}${r.total?"/"+r.total:" points"} en ${nomJeu}, ${S.serie.cur} jour${S.serie.cur>1?"s":""} d'affilée. À toi de battre ça :`;
  try{if(navigator.share){await navigator.share({text:txt,url});return}}catch(e){if(e&&e.name==="AbortError")return}
  copier(txt+" "+url)}}

// ---- actions (boutons data-act)
function agir(act,el){const [k,v]=act.split(":");
 if(k==="defi"){const d=E&&E.defis.find(x=>x.id===v);if(!d)return;const it=d.ids.map(parId).filter(Boolean);if(!it.length)return toast("Défi illisible");return partieQuestions(it,d.mode,{type:"defi",id:d.id,cible:d.cible})}
 if(k==="duel"){const d=E&&E.duels.find(x=>x.id===v);if(!d)return;const it=d.ids.map(parId).filter(Boolean);return partieQuestions(it,d.mode,{type:"duel",id:d.id,autre:d.scores[AUTRE]})}
 if(k==="gagevu"){duo("gage_vu");if(E&&E.dette)E.dette.vu=true;return aller(vue,true)}
 if(k==="choix")return choixMode(v);
 if(k==="jouer"){const [type,mode]=v.split("-");const mot=($("#mot")||{}).value||"";return partieQuestions(tirage(mode),mode,{type:type==="defi"?"nouveau-defi":"nouveau-duel",mot})}
 if(k==="etape"){S.ouvert=S.ouvert===v?null:v;sauver();const y=scrollY;permis();scrollTo(0,y);return}
 if(k==="coche"){const e=P.etapes.find(x=>x.id===v);if(S.demarches[v]){delete S.demarches[v];S.xp=Math.max(0,S.xp-e.xp)}else{S.demarches[v]=auj();S.xp+=e.xp;toast(`Badge « ${e.b} » · +${e.xp} XP`);if(v==="pratique"&&!S.garage.acc.includes("a"))S.garage.acc.push("a")}
  sauver();sync();const y=scrollY;permis();scrollTo(0,y);return}
 if(k==="copier"){const e=P.etapes.find(x=>x.id===v);return copier(e.texte)}
 if(k==="comp"||k==="man"){S[k][v]=!S[k][v];sauver();const y=scrollY;conduite();scrollTo(0,y);return}
 if(k==="h"){S.heures=Math.max(0,Math.min(40,S.heures+(+v)));sauver();sync();const y=scrollY;conduite();scrollTo(0,y);return}
 if(k==="couleur"){S.garage.c=v;sauver();sync();return garage()}
 if(k==="acc"){const a=S.garage.acc;a.includes(v)?a.splice(a.indexOf(v),1):a.push(v);sauver();sync();return garage()}
 if(k==="pari"){const t=$("#pt").value.trim(),en=$("#pe").value.trim();if(!t)return toast("Écris le pari");duo("pari_creer",{id:uid(),texte:t,enjeu:en||"un café"});toast("Pari envoyé");return}
 if(k==="regle"){const [id,tenu]=v.split(",");duo("pari_regler",{id,tenu:tenu==="1"});return toast("Pari réglé")}
 if(k==="gage"){const t=$("#gg").value.trim();duo("gage",{texte:t});return toast("Gage enregistré")}
 if(k==="jj")return jourJ(v)}
function tirage(mode){if(mode==="situations")return choisir(D.situations,5).map(q=>({type:"s",q:Object.assign({th:"situation"},q)}));
 if(mode==="mix")return melange(choisir(D.quiz,7).map(q=>({type:"q",q})).concat(choisir(D.situations,3).map(q=>({type:"s",q:Object.assign({th:"situation"},q)}))));
 return choisir(D.quiz,5).map(q=>({type:"q",q}))}
function choixMode(type){vue="choix";
 ecran(`${haut()}<h1>${type==="defi"?"Défi du jour":"Duel"}</h1>
 <p class="aide">${type==="defi"?`Tu joues d'abord. Ton score devient la cible : ${LUI} doit faire au moins autant. Réussi, il prend 30 points.`:`Tu joues, puis ${LUI} joue exactement les mêmes questions. Le meilleur score prend 20 points.`}</p>
 ${type==="defi"?`<label class="champ"><span class="m petit">Un mot pour ${LUI} (facultatif)</span><input id="mot" maxlength="80" placeholder="Pas de pitié."></label>`:""}
 <div class="actions"><button class="btn plein" data-act="jouer:${type}-flash">Série flash · 5 questions</button><button class="btn" data-act="jouer:${type}-situations">Tu fais quoi ? · 5 situations</button><button class="btn" data-act="jouer:${type}-mix">Mix · 10 questions</button></div>`)}

// ---- démarches
function permis(){vue="permis";const faites=P.etapes.filter(e=>S.demarches[e.id]).length;
 const src=k=>`<a class="src" href="${P.SRC[k]}" target="_blank" rel="noopener">Source : ${P.SRC[k].includes("service-public")?"service-public.gouv.fr":P.SRC[k].includes("securite-routiere")?"securite-routiere.gouv.fr":"guide officiel DSCR"}</a>`;
 ecran(`${haut()}
 ${(x=>x?`<button class="suivante" data-act="etape:${x.id}"><span>${jourN(x.quand)<jourN(auj())?"En retard, à faire maintenant":"À faire avant le "+dateFr(x.quand)}</span><b>${esc(x.titre)}</b></button>`:"")(prochaineEtape())}
 ${heros("bleu",faites,faites/P.etapes.length,{suite:"/"+P.etapes.length,cls:"bas"})}<h1 class="cache">Démarches : ${faites} sur ${P.etapes.length}</h1>
 
 <ol class="etapes">${P.etapes.map((e,k)=>{const f=!!S.demarches[e.id],o=S.ouvert===e.id;return `<li class="etape ${f?"fait":jourN(e.quand)<jourN(auj())?"retard":""} ${o?"ouvert":""}" id="e-${e.id}">
  <div class="et-tete"><button class="coche" data-act="coche:${e.id}" aria-pressed="${f}" aria-label="${f?"Décocher":"Cocher"} : ${esc(e.titre)}"><i aria-hidden="true"></i></button>
  <button class="et-titre" data-act="etape:${e.id}" aria-expanded="${o}"><span class="m petit">${k+1} · ${f?"fait le "+dateFr(S.demarches[e.id]):(jourN(e.quand)<jourN(auj())?"en retard, prévu le ":"avant le ")+dateFr(e.quand)}</span><b>${esc(e.titre)}</b></button></div>
  ${o?`<div class="et-corps"><p>${esc(e.pourquoi)}</p><ul>${e.comment.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>
   ${e.docs?`<p class="m petit">Prépare</p><ul>${e.docs.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>`:""}
   ${e.texte?`<p class="m petit">Message prêt</p><pre class="texte">${esc(e.texte)}</pre><button class="btn plein" data-act="copier:${e.id}">Copier le message</button>`:""}
   ${e.lien?`<a class="btn lien" href="${esc(e.lien[1])}" target="_blank" rel="noopener">${esc(e.lien[0])} →</a>`:""}
   <p class="badge-l">Badge « ${esc(e.b)} » · +${e.xp} XP</p>${src(e.src)}</div>`:""}</li>`}).join("")}</ol>
 <p class="aide">${esc(P.aideFT)}</p>
 <h2>Badges</h2><div class="badges">${badges().map(b=>`<div class="bdg ${b[1]?"on":""}"><b>${esc(b[0])}</b><span>${esc(b[2])}</span></div>`).join("")}</div>`);
 if(S.ouvert){const el=$("#e-"+S.ouvert);if(el&&scrollY===0)el.scrollIntoView({block:"start"})}}
function badges(){const l=P.etapes.map(e=>[e.b,!!S.demarches[e.id],e.titre]);
 const nb=Object.values(S.boss).filter(x=>x>=8).length;
 l.push(["Tueur de boss",nb>0,nb?nb+" boss battu"+(nb>1?"s":""):"8/10 au boss du dimanche"]);
 l.push(["Une semaine pile",(S.serie.best||0)>=7,"7 jours d'affilée"]);l.push(["Le mois sans lâcher",(S.serie.best||0)>=30,"30 jours d'affilée"]);
 l.push(["Prêt pour le vrai",S.examens.some(x=>x>=35),"35/40 à un examen blanc"]);return l}

// ---- plan express
function plan(){vue="plan";const debut=jourN(DEBUT),finN=jourN(S.dateExam),today=jourN(auj());let h="",sem="";
 for(let n=Math.max(debut,today-7);n<=finN;n++){const s=iso(new Date(n*864e5+43200000)),p=planDu(s),lu=lundi(s);
  if(lu!==sem){sem=lu;h+=`<h2>Semaine du ${dateFr(lu)} · ${esc(p.phase)}</h2>`}
  const hi=S.histo[s]||{},passe=n<today,ok=(hi.n||0)>=3;
  h+=`<div class="pj ${n===today?"auj":""} ${passe?(ok?"ok":"rate"):""}"><span class="m petit">${dateFr(s)}</span><span>${p.code?"<b>Examen du code</b>":esc(D.themes[p.theme])+(p.examen?" · examen blanc":"")+(p.boss?" · boss":"")}</span><span class="m petit">${passe||n===today?(hi.n||0)+"/3":""}</span></div>`}
 ecran(`${haut("J-"+Math.max(0,joursExam()))}<h1>Le plan</h1><p class="aide">Chaque jour : 3 séances de 5 minutes, dont une sur le thème du jour. Examens blancs le mercredi et le samedi, puis presque tous les jours à la fin. Le boss le dimanche. Tout se coche tout seul quand tu joues.</p>
 <p class="aide">Démarches : ${P.etapes.slice(0,6).map(e=>esc(e.titre)+" avant le "+dateFr(e.quand)).join(" · ")}.</p>${h}`)}

// ---- conduite
function conduite(){vue="conduite";const tot=P.comp.reduce((a,b)=>a+b.l.reduce((x,c)=>x+(S.comp[c[0]]?c[2]:0),0),0);
 const reste=[];P.comp.forEach(b=>b.l.forEach(c=>{if(!S.comp[c[0]]&&c[0][0]!=="b")reste.push(c[1])}));
 const carte=JJ[Math.floor(Math.random()*JJ.length)],th=Object.entries(S.erreursTh).filter(e=>D.themes[e[0]]).sort((a,b)=>b[1]-a[1])[0];
 ecran(`${haut()}
 ${heros("papier",S.heures,S.heures/P.heuresEVS,{suite:"/"+P.heuresEVS})}${titre("Conduite",S.heures+" h de leçon sur "+P.heuresEVS)}
 <div class="compteur"><button class="btn" data-act="h:-1" aria-label="Enlever une heure">−1 h</button><button class="btn plein" data-act="h:1" aria-label="Ajouter une heure de leçon">+1 h de leçon</button></div>
 <details class="regle"><summary>Mon forfait et la loi</summary><p class="aide">Ton forfait En Voiture Simone compte 18 h, valables jusqu'au 07/07/2027. La loi demande 20 h minimum avant l'examen : vois avec eux pour les 2 h qui manquent.</p></details>
 <h2>Avant ta leçon</h2><ol class="avant">
  <li>${reste.length?"Travaille : <b>"+esc(reste[0])+"</b>.":"Tout est coché : demande un parcours d'examen."}</li>
  <li>${reste[1]?"Puis : <b>"+esc(reste[1])+"</b>.":"Fais une marche arrière et un freinage précis."}</li>
  <li>Carte Jour J n° ${JJ.indexOf(carte)+1} : « ${esc(carte[1])} » Sache la faire sans hésiter.</li></ol>${th?`<p class="aide">Au code, ton thème le plus fragile : ${esc(D.themes[th[0]])}.</p>`:""}
 <h2>Ce que l'inspecteur note</h2>
 <p class="aide">Coche ce que tu maîtrises en leçon. Le total montre ta note si l'examen était aujourd'hui : il faut 20 points sur 31 et aucune erreur éliminatoire.</p>
 ${P.comp.map(b=>`<h3>${esc(b.t)}</h3>${b.l.map(c=>`<button class="ligne ${S.comp[c[0]]?"fait":""}" data-act="comp:${c[0]}" aria-pressed="${!!S.comp[c[0]]}"><i aria-hidden="true"></i><span>${esc(c[1])}</span><span class="m petit">${c[0][0]==="b"?"+1":"0 à "+c[2]}</span></button>`).join("")}`).join("")}
 <h3>Les 2 manœuvres</h3>${P.manoeuvres.map((m,k)=>`<button class="ligne ${S.man[k]?"fait":""}" data-act="man:${k}" aria-pressed="${!!S.man[k]}"><i aria-hidden="true"></i><span>${esc(m)}</span></button>`).join("")}
 <div class="total ${tot>=20?"ok":""}"><b>${tot}</b> / 31 · ${tot>=20?"ça passerait":"il en faut 20"}</div>
 <p class="aide">L'épreuve dure 32 minutes, dont au moins 25 de conduite : installation et réglages, 2 manœuvres, une vérification intérieure ou extérieure, une question de sécurité routière, une question de premiers secours. Erreurs éliminatoires, par exemple : franchir une ligne continue, circuler à gauche, ne pas respecter un STOP ou un feu rouge.</p>
 <a class="src" href="${P.SRC.GUIDE}" target="_blank" rel="noopener">Source : guide d'évaluation officiel (DSCR)</a> · <a class="src" href="${P.SRC.F2828}" target="_blank" rel="noopener">service-public.gouv.fr</a>`)}

// ---- Jour J : les 100 cartes officielles (numéro tiré comme l'inspecteur : 2 derniers chiffres du compteur)
const fmtR=t=>esc(t).replace(/^[-–] /,"– ").replace(/ [-–] /g,"<br>– ");
function jourJ(num){vue="jourj";let n=num?+num:null;
 if(!n){const pas=JJ.map((_,k)=>k+1).filter(k=>!S.jj[k]);n=pas.length?hasard(pas):1+Math.floor(Math.random()*100)}
 const c=JJ[n-1],su=Object.values(S.jj).filter(x=>x).length;let etape=0;
 ecran(`${haut("Examen pratique")}
 ${heros("rouge",su,su/100,{suite:"/100",cls:"bas"})}${titre("Jour J",su+(su>1?" cartes sues":" carte sue")+" sur 100. Voici la n° "+n+".")}<div class="jj"><span class="m petit">${c[0]==="int"?"Vérification intérieure":"Vérification extérieure"}</span>
 <div class="jj-q">${esc(c[1])}</div><div class="jj-r" id="r1" hidden>${fmtR(c[2]||"Montre-le ou fais-le sans hésiter.")}</div>
 <div id="q2" hidden><span class="m petit">Sécurité routière</span><div class="jj-q">${esc(c[3])}</div><div class="jj-r" id="r2" hidden>${fmtR(c[4])}</div></div>
 <div id="q3" hidden><span class="m petit">Premiers secours</span><div class="jj-q">${esc(c[5])}</div><div class="jj-r" id="r3" hidden>${fmtR(c[6])}</div></div></div>
 <div class="bas"><button class="valider" id="jjb">Voir la réponse</button><div class="vf" id="jjf" hidden><button class="f" data-v="0">Revoir</button><button class="v" data-v="1">Je savais</button></div>
 <div class="liens"><button data-act="jj">Autre carte</button><a class="src" href="https://conduite-routiere.enseigne.ac-lyon.fr/spip/IMG/pdf/permis-b-b1_banque_ve_rifications_01_01_18_dsr-brpce.pdf" target="_blank" rel="noopener">Banque officielle DSR</a></div><p class="aide">À l'examen, l'inspecteur tire le numéro avec les 2 derniers chiffres du compteur kilométrique. Une vérification, puis une question de sécurité routière, puis une question de premiers secours : 1 point chacune.</p></div>`);
 const ord=[["r1"],["q2"],["r2"],["q3"],["r3"]],b=$("#jjb");
 b.onclick=()=>{$("#"+ord[etape][0]).hidden=false;etape++;b.textContent=["","Question suivante","Voir la réponse","Question suivante","Voir la réponse"][etape]||"";
  if(etape>=ord.length){b.hidden=true;$("#jjf").hidden=false}};
 app.querySelectorAll("#jjf button").forEach(x=>x.onclick=()=>{S.jj[n]=x.dataset.v==="1"?1:0;if(x.dataset.v==="1")S.xp+=5;sauver();jourJ()})}

// score du duo : l'écart de points ; plus c'est serré, plus les encres se rejoignent
function duoSVG(m,l){const t=m+l||1,A=nombreRoute(m,{encre:"#E5432B",ombre:"",p:m/t,garage:{c:"#1B1714"}}),B=nombreRoute(l,{encre:"#1B42A8",ombre:"",p:l/t,garage:{c:"#F1EBE1"}});
 const seul=String(m).length+String(l).length===2,x=seul?A.w*.62:Math.max(0,A.w-B.w)+40,y=seul?46:150,W=Math.max(A.w,x+B.w),H=y+B.h;
 return `<svg class="nroute" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" aria-hidden="true">${A.g}<g transform="translate(${x.toFixed(0)},${y})">${B.g}</g></svg>`}
function afficheDuo(){const m=pts(QUI),l=pts(AUTRE);
 return `<div class="face" aria-hidden="true">${duoSVG(m,l)}</div><div class="face-l"><span>Toi <em>${m}</em></span><span>${esc(LUI)} <em>${l}</em></span></div><div class="titre"><h1>Duo</h1><p>${m===l?(m?"Égalité cette semaine.":"Rien de joué cette semaine. Prends de l'avance."):m>l?"Tu mènes cette semaine.":esc(LUI)+" mène cette semaine."}</p></div>`}
// ---- duo : classement, gages, paris, fil
function duoEcran(){vue="duo";chargerDuo();const e=E||{fil:[],paris:[],historique:[],gages:{}};
 ecran(`${haut("Semaine du "+dateFr(lundi()))}
 ${afficheDuo()}
 
 ${bandeaux()}
 <div class="actions"><button class="btn plein" data-act="choix:defi">Défier ${LUI}</button><button class="btn" data-act="choix:duel">Ouvrir un duel</button></div>
 <details class="regle"><summary>La règle</summary><p class="aide">Points = bonnes réponses de la semaine + 30 par défi réussi + 20 par duel gagné. Dimanche soir, le perdant doit le gage choisi par le gagnant.</p></details>
 <section class="duo-bloc"><h2>Ton gage si tu gagnes</h2><div class="ligne-champ"><label class="champ"><span class="cache">Gage</span><input id="gg" maxlength="100" value="${esc((e.gages||{})[QUI]||"")}" placeholder="Petit-déj au lit…"></label><button class="btn" data-act="gage">OK</button></div></section>
 <section class="duo-bloc"><h2>Paris</h2>
 ${(e.paris||[]).slice(0,8).map(p=>`<div class="pari ${p.statut}"><div>${esc(p.texte)}</div><div class="petit gris">${p.par==="pauline"?"Pauline":"Adrien"} · enjeu : ${esc(p.enjeu)} · ${p.statut==="ouvert"?"en cours":p.statut}</div>
  ${p.statut==="ouvert"?`<div class="pari-b"><button data-act="regle:${esc(p.id)},1">Tenu</button><button data-act="regle:${esc(p.id)},0">Perdu</button></div>`:""}</div>`).join("")||'<p class="aide">Aucun pari pour l\'instant.</p>'}
 <details class="pari-new"><summary>Nouveau pari</summary>
 <label class="champ"><span class="m petit">Le pari</span><input id="pt" maxlength="110" placeholder="${COACH?"Il fait 35 à l'examen blanc samedi":"Je garde ma série jusqu'à dimanche"}"></label>
 <label class="champ"><span class="m petit">Enjeu</span><input id="pe" maxlength="80" placeholder="Un resto"></label><button class="btn" data-act="pari" style="width:100%">Parier</button></details></section>
 ${(e.historique||[]).length?`<section class="duo-bloc"><h2>Semaines passées</h2>${e.historique.slice(0,6).map(h=>`<div class="faible"><span>${dateFr(h.semaine)} · ${h.gagnant?(h.gagnant==="pauline"?"Pauline":"Adrien")+" gagne":"égalité"}</span><span class="m petit">${h.adrien} – ${h.pauline}</span></div>`).join("")}</section>`:""}
 <section class="duo-bloc"><h2>Fil</h2>${(e.fil||[]).slice(0,30).map(f=>`<div class="fil"><span class="petit gris">${new Date(f.t).toLocaleDateString("fr-FR",{day:"numeric",month:"short"})}</span> ${esc(f.txt)}</div>`).join("")||'<p class="aide">Rien encore. Lance le premier défi.</p>'}</section>
 ${!E?'<p class="aide">Hors ligne : tout part dès que le réseau revient.</p>':""}`)}

// ---- garage
function garage(){vue="garage";const N=niveau(),n=N.i,G=S.garage;
 ecran(`${haut()}<h1>Mon garage</h1>
 <div class="garage"><svg viewBox="-40 -34 80 68" role="img" aria-label="Ta voiture vue de dessus"><g transform="rotate(90) scale(1.45)">${window.voitureMoi(G)}</g></svg>
 ${G.acc.includes("plaque")?`<div class="plaque m">${COACH?"PAULINE":"ADRIEN"}</div>`:""}</div>
 <div class="niveau"><b>${esc(N.nom)}</b><span class="petit gris">${S.xp} XP</span></div><p class="aide">${N.suivant?`Encore ${N.max-S.xp} XP avant « ${esc(N.suivant)} ». `:""}Chaque niveau débloque une couleur ou un accessoire. C'est ta voiture dans les situations et sur la route de l'accueil.</p>
 <h2>Couleur</h2><div class="nuancier">${P.couleurs.map(c=>{const ok=n>=c[0];return `<button class="nuance ${G.c===c[2]?"sel":""}" ${ok?`data-act="couleur:${c[2]}"`:"disabled"} aria-pressed="${G.c===c[2]}"><i style="background:${c[2]}"></i><span>${esc(c[1])}</span><span class="petit gris">${ok?"":"niveau "+(c[0]+1)}</span></button>`}).join("")}</div>
 <h2>Accessoires</h2>${P.accessoires.map(a=>{const ok=a[1]===null?!!S.demarches.pratique:n>=a[1],on=G.acc.includes(a[0]);return `<button class="ligne ${on?"fait":""}" ${ok?`data-act="acc:${a[0]}"`:"disabled"} aria-pressed="${on}"><i aria-hidden="true"></i><span>${esc(a[2])}</span><span class="m petit">${ok?"":a[1]===null?"permis obtenu":"niveau "+(a[1]+1)}</span></button>`}).join("")}`)}

// ---- boss du dimanche : 10 questions sur les points faibles
function boss(){const dim=new Date().getDay()===0;
 if((!dim||bossFait())&&!qs.has("boss"))vue="accueil";
 if(!dim&&!qs.has("boss"))return toast("Le boss sort le dimanche. Garde des forces.");
 if(bossFait()&&!qs.has("boss"))return toast("Boss déjà affronté cette semaine : "+S.boss[lundi()]+"/10");
 const faibles=Object.entries(S.erreursTh).sort((a,b)=>b[1]-a[1]).map(e=>e[0]).filter(t=>D.themes[t]).slice(0,3);
 const rates=D.quiz.filter(q=>{const b=S.boites[q.id];return b&&b.b<=2});
 let l=melange(rates).concat(melange(D.quiz.filter(q=>faibles.includes(q.th)&&!rates.includes(q))));
 if(l.length<10)l=l.concat(melange(D.quiz.filter(q=>!l.includes(q))));
 ecran(`${haut()}<h1>Boss du dimanche</h1><p class="phrase">${esc(hasard(P.boss))}</p><p class="aide">Pris dans tes erreurs${faibles.length?" et tes thèmes faibles : "+faibles.map(t=>esc(D.themes[t])).join(", "):""}. Une seule tentative par semaine.</p><button class="gros" id="go">Affronter le boss</button>`);
 $("#go").onclick=()=>partieQuestions(l.slice(0,10).map(q=>({type:"q",q})),"boss",{type:"boss"})}

// ---- révisions
function revisions(){vue="revisions";const tous=D.quiz.concat(D.situations);const rates=tous.filter(q=>{const b=S.boites[q.id];return b&&b.b<=2});
 const th=Object.entries(S.erreursTh).filter(e=>D.themes[e[0]]).sort((a,b)=>b[1]-a[1]).slice(0,4);
 ecran(`${haut()}<h1>Mes erreurs</h1>
  ${th.length?`<h2>Points faibles</h2>${th.map(t=>`<div class="faible"><span>${esc(D.themes[t[0]])}</span><span class="m petit">${t[1]} erreur${t[1]>1?"s":""}</span></div>`).join("")}`:""}
  <h2>À revoir (${rates.length})</h2>
  ${rates.length?rates.map(q=>`<div class="err"><div class="qq">${esc(q.q)}</div><div class="rr">${esc(q.ok.map(k=>q.a[k]).join(" + "))}</div><div class="expl">${esc(q.x)}</div>${apprendre(q.id)}</div>`).join(""):'<p class="aide">Rien pour l\'instant. Joue une série et tes erreurs viendront ici, avec leur explication.</p>'}
  ${rates.length?'<button class="gros" data-go="flash">Les retravailler</button>':""}`)}

// ---- leçons : lire d'abord, répondre ensuite
let THEME=null;
const quizTheme=th=>{THEME=th;const l=D.quiz.filter(q=>q.th===th);return partieQuestions(choisir(l,5).map(q=>({type:"q",q})),"theme")};
function lecon(th){vue="lecon";THEME=th;const c=COURS[th];
 ecran(`${haut(esc(D.themes[th]))}<h1>${esc(c[0])}</h1><p class="aide">Lis ces ${c[1].length} points, puis réponds à 5 questions dessus.</p>
 <ol class="lecon">${c[1].map(l=>`<li><b>${esc(l[0])}</b><span>${esc(l[1])}</span></li>`).join("")}</ol>
 <button class="gros" id="go">J'ai lu, 5 questions</button><div class="liens-fin"><button data-go="lecons">Toutes les leçons</button></div>`);
 $("#go").onclick=()=>quizTheme(th)}
function lecons(){vue="lecons";
 ecran(`${haut()}<h1>Les leçons</h1><p class="aide">Une minute de lecture, puis 5 questions sur le même thème.</p><div class="menu">${THS.map(t=>{const l=D.quiz.filter(q=>q.th===t);return ligneMenu("lecon:"+t,D.themes[t],l.filter(q=>(S.boites[q.id]||{}).b>=3).length+"/"+l.length+" sues")}).join("")}</div>`)}

// ---- réglages
function reglages(){vue="reglages";ecran(`${haut()}<h1>Réglages</h1>
 <p class="aide">Profil : <b>${MOI}</b>${COACH?" (coach)":""}.</p>
 <label class="champ"><span class="m petit">Date de l'examen du code</span><input type="date" id="dx" value="${esc(S.dateExam)}"></label>
 <h2>Mettre l'appli sur ton iPhone</h2><p class="aide">Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'appli marche ensuite sans réseau.</p>
 ${COACH?"":`<h2>Le lien de Pauline</h2><p class="aide">Elle l'ouvre une fois dans Safari, puis l'ajoute à son écran d'accueil : son profil coach est déjà réglé.</p><button class="btn" id="lp" style="width:100%">Copier son lien</button>`}
 ${COACH?"":`<h2>Changer de navigateur</h2><p class="aide">L'icône d'accueil et Safari ont chacun leur mémoire. Copie ta progression d'un côté, colle-la de l'autre.</p><button class="btn" id="exp" style="width:100%">Copier ma progression</button><button class="btn" id="imp" style="width:100%;margin-top:10px">Coller ma progression</button>`}
 <h2>Repartir de zéro</h2><p class="aide">Efface ta série, ton XP et tes réponses (pas le duo).</p>
 <button class="btn" id="raz" style="width:100%;margin-top:10px">Tout effacer</button>`);
 $("#dx").onchange=e=>{if(e.target.value){S.dateExam=e.target.value;sauver();toast("Date enregistrée")}};
 if($("#lp"))$("#lp").onclick=()=>copier(location.origin+location.pathname+"?profil=pauline");
 if($("#exp"))$("#exp").onclick=()=>copier(JSON.stringify(S));
 if($("#imp"))$("#imp").onclick=()=>{const t=prompt("Colle ta progression ici :");if(!t)return;let v=null;try{v=JSON.parse(t)}catch(e){}
  if(!v||typeof v.boites!=="object"||!v.boites||typeof v.xp!=="number")return toast("Ce texte n'est pas une progression");
  if(!confirm("Remplacer la progression d'ici ("+S.xp+" XP) par celle-là ("+v.xp+" XP) ?"))return;
  S=v;sauver();charger();sync();aller("accueil");toast("Progression reprise")};
 $("#raz").onclick=()=>{if(confirm("Tout effacer ? Ta série et ton XP repartent à zéro.")){localStorage.removeItem(CLE);charger();sauver();aller("accueil")}}}

// ---- navigation
function aller(m,garder){enJeu=false;if(!garder||m!==vue)vue=m;
 if(m==="flash")return partieQuestions(tirage("flash"),"flash");
 if(m==="theme")return lecon(planDu(auj()).theme);
 if(m==="lecons")return lecons();
 if(m.startsWith("lecon:")&&COURS[m.slice(6)])return lecon(m.slice(6));
 if(m==="situations")return partieQuestions(tirage("situations"),"situations");
 if(m==="examen"){const qs2=melange(D.quiz).slice(0,30).map(q=>({type:"q",q})).concat(melange(D.situations).slice(0,10).map(q=>({type:"s",q:Object.assign({th:"situation"},q)})));return partieQuestions(melange(qs2),"examen")}
 if(m==="panneaux")return partiePanneaux();
 if(m==="chrono")return partieChrono();
 if(m==="revisions")return revisions();
 if(m==="reglages")return reglages();
 if(m==="permis")return permis();
 if(m.startsWith("etape:")){S.ouvert=m.slice(6);sauver();return permis()}
 if(m==="plan")return plan();
 if(m==="conduite")return conduite();
 if(m==="jourj")return jourJ();
 if(m==="duo")return duoEcran();
 if(m==="garage")return garage();
 if(m==="boss")return boss();
 if(m==="code")return permis();
 if(m==="verrou"){toast("Encore "+(D.niveaux[2][0]-S.xp)+" XP pour débloquer");return}
 vue="accueil";accueil()}
const mode=qs.get("mode");
aller(["flash","panneaux","chrono","situations","duo","jourj","permis","conduite","boss"].includes(mode)?mode:"accueil");
vider();chargerDuo();sync();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
