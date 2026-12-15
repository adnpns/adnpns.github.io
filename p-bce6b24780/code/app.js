// Appli « Code » d'Adrien : 4 jeux + examen blanc, série de jours, niveaux, répétition espacée. Tout reste dans le téléphone (localStorage).
(function(){
const D=window.CODE_DATA,$=s=>document.querySelector(s),app=$("#app"),CLE="code-adrien-v1";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const hasard=a=>a[Math.random()*a.length|0];
const auj=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const jourN=s=>Math.floor(new Date(s+"T12:00:00").getTime()/864e5);

// ---- état
let S;
function charger(){let s={};try{s=JSON.parse(localStorage.getItem(CLE))||{}}catch(e){}
 S=Object.assign({boites:{},xp:0,serie:{cur:0,best:0,last:null},jour:{date:null,n:0,bonus:false},records:{chrono:0},examens:[],dateExam:"2027-02-26",parties:0,erreursTh:{}},s);
 ["boites","serie","jour","records","erreursTh"].forEach(k=>{if(typeof S[k]!=="object"||!S[k])S[k]={}});
 if(!Array.isArray(S.examens))S.examens=[];
 // série cassée si un jour a été raté
 if(S.serie.last&&jourN(auj())-jourN(S.serie.last)>1)S.serie.cur=0;
 if(S.jour.date!==auj())S.jour={date:auj(),n:0,bonus:false}}
const sauver=()=>{try{localStorage.setItem(CLE,JSON.stringify(S))}catch(e){}};
charger();

// ---- niveaux, préparation
function niveau(){let i=0;D.niveaux.forEach((n,k)=>{if(S.xp>=n[0])i=k});const cur=D.niveaux[i],nxt=D.niveaux[i+1];
 return {i,nom:cur[1],min:cur[0],max:nxt?nxt[0]:cur[0],suivant:nxt?nxt[1]:null}}
// « Prêt pour l'examen » : part des questions (quiz + situations) maîtrisées (boîte ≥ 3).
// S'il y a des examens blancs : 60 % maîtrise + 40 % moyenne des 3 derniers (sur 40).
function pret(){const ids=D.quiz.map(q=>q.id).concat(D.situations.map(q=>q.id));
 const m=ids.filter(id=>(S.boites[id]||{}).b>=3).length/ids.length;
 const ex=S.examens.slice(-3);if(!ex.length)return Math.round(m*100);
 const moy=ex.reduce((a,e)=>a+e,0)/ex.length/40;return Math.round((m*.6+moy*.4)*100)}
// taille des chiffres géants selon leur longueur (police à chasse fixe, ~0,95 em par signe)
const taille=(t,max)=>Math.min(max,Math.floor(320/(String(t).length*1.25+.2)));
const affiche=(a,b,l1,l2)=>`<div class="affiche"><span class="g g1" style="font-size:${taille(a,190)}px">${a}</span><span class="g g2" style="font-size:${taille(b,150)}px">${b}</span><span class="l1">${l1}</span><span class="l2">${l2}</span></div>`;
const joursExam=()=>Math.ceil((new Date(S.dateExam+"T09:00:00")-new Date())/864e5);

// ---- répétition espacée (boîtes de Leitner 1 à 5 ; intervalle en jours)
const INTER=[0,0,1,3,7,16];
function noter(id,ok,th){const b=S.boites[id]||{b:0,due:0};const today=jourN(auj());
 if(ok){b.b=Math.min(5,(b.b||0)+(b.b?1:2))}else{b.b=1;if(th)S.erreursTh[th]=(S.erreursTh[th]||0)+1}
 b.due=today+INTER[b.b];b.vu=today;S.boites[id]=b}
function choisir(liste,n){const today=jourN(auj());
 const rate=[],neuf=[],dues=[],autres=[];
 melange(liste).forEach(q=>{const b=S.boites[q.id];if(!b)neuf.push(q);else if(b.b<=2&&b.due<=today)rate.push(q);else if(b.due<=today)dues.push(q);else autres.push(q)});
 const nRate=Math.min(rate.length,Math.ceil(n*.4));
 return rate.slice(0,nRate).concat(neuf,dues,rate.slice(nRate),autres).slice(0,n)}

// ---- outils d'écran
function ecran(html,cls){app.className=cls||"";app.innerHTML=html;window.scrollTo(0,0);
 // l'animation des chiffres attend la police (sinon le rendu se fige avec la police de secours), puis s'efface
 const af=app.querySelector(".affiche");if(af)(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{af.classList.add("anim");setTimeout(()=>af.classList.remove("anim"),1000)})}
function toast(t){const e=document.createElement("div");e.className="toast";e.setAttribute("role","status");e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2200)}
const haut=(g,d)=>`<div class="haut"><button class="retour" data-go="accueil">← Accueil</button><span>${d||""}</span></div>`;
app.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)aller(b.dataset.go)});

// ---- accueil
const PHRASES0=["Zéro jour. Tout le monde commence piéton.","Le code ne va pas s'apprendre tout seul pendant que tu scrolles."];
const PHRASES=["{n} jours d'affilée. La route n'a qu'à bien se tenir.","{n} jours. Même le contrôle technique est moins régulier que toi.","{n} jours. Ton moniteur imaginaire est fier.","Série de {n}. Ne la laisse pas caler.","{n} jours sans lâcher. C'est plus que la plupart des clignotants."];
function accueil(){charger();const n=niveau(),p=pret(),j=joursExam(),serie=S.serie.cur;
 const defi=new URLSearchParams(location.search).get("defi");let defiH="";
 if(defi){const [a,b,mode]=defi.split("-");const nomJeu={flash:"série flash",panneaux:"panneaux",chrono:"chrono",situations:"tu fais quoi",examen:"examen blanc"}[mode];
  if(nomJeu)defiH=`<div class="defi">On t'a lancé un défi : ${esc(a)}${b&&b!=="0"?"/"+esc(b):" points"} en ${nomJeu}. Bats ce score.<br><button data-go="${esc(mode)}">Relever le défi</button></div>`}
 const phrase=(serie>1?hasard(PHRASES):serie===1?"Jour 1. T'as démarré sans caler. Respect.":hasard(PHRASES0)).replace("{n}",serie);
 const pct=n.max>n.min?Math.min(100,(S.xp-n.min)/(n.max-n.min)*100):100;
 const lock=n.i<2;
 ecran(`<h1 class="cache">Code de la route</h1><div class="haut"><span>Jour ${serie}</span><span>${j>0?"Examen J-"+j:"Jour J"}</span></div>
 ${affiche(serie,p+"%","jours d'affilée","prêt pour l'examen")}
 <p class="phrase">${phrase}</p>${defiH}
 <div class="niveau"><span class="m petit">Aujourd'hui ${Math.min(S.jour.n,3)}/3 séances</span><span class="petit gris">${S.jour.n>=3?"objectif atteint":"5 min chacune"}</span></div>
 <div class="jour">${[0,1,2].map(i=>`<i class="${i<S.jour.n?"on":""}"></i>`).join("")}</div>
 <div class="niveau"><b>${esc(n.nom)}</b><span class="petit gris">${S.xp} XP${n.suivant?" · "+(n.max-S.xp)+" avant « "+esc(n.suivant)+" »":""}</span></div>
 <div class="barre"><i style="width:${pct}%"></i></div>
 <button class="gros" data-go="flash">${S.jour.n?"On remet ça · 5 min":"Démarre · 5 min"}</button>
 <div class="jeux">
  <button class="jeu" data-go="flash"><b>Série flash</b><span>5 questions, comme à l'examen</span></button>
  <button class="jeu" data-go="panneaux"><b>Panneaux</b><span>10 panneaux, tu swipes</span></button>
  <button class="jeu" data-go="chrono"><b>Chrono 60 s</b><span>Vrai ou faux. Record : ${S.records.chrono||0}</span></button>
  <button class="jeu" data-go="situations"><b>Tu fais quoi ?</b><span>5 situations de route</span></button>
  <button class="jeu large ${lock?"lock":""}" data-go="${lock?"verrou":"examen"}"><b>Examen blanc · 40 questions</b><span>${lock?"Débloqué au niveau « "+esc(D.niveaux[2][1])+" » ("+(D.niveaux[2][0]-S.xp)+" XP)":"35 bonnes réponses pour réussir"}${S.examens.length?" · dernier : "+S.examens[S.examens.length-1]+"/40":""}</span></button>
 </div>
 <div class="liens"><button data-go="revisions">Mes erreurs</button><button data-go="reglages">Réglages</button></div>`)}

// ---- moteur de questions (série flash, situations, examen)
function partieQuestions(items,mode){let i=0,score=0,combo=0,xp=0;const erreurs=[],rep=[];const exam=mode==="examen";
 function montre(){const it=items[i],q=it.q,multi=q.ok.length>1;let choix=new Set();
  const prog=items.length<=10?`<div class="prog">${items.map((_,k)=>`<i class="${k<i?(rep[k]?"ok":"ko"):k===i?"cur":""}"></i>`).join("")}</div>`:`<div class="barre" style="margin:10px 0 14px"><i style="width:${i/items.length*100}%;background:var(--bleu)"></i></div>`;
  ecran(`${haut(0,(i+1)+"/"+items.length)}${prog}
   <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="m petit gris">${esc(D.themes[q.th]||"Situation")}</span>${exam?"":`<span class="combo" id="combo">${combo>1?"×"+combo:""}</span>`}</div>
   ${it.type==="s"?window.sceneSVG(q.scene):""}
   <div class="q" role="heading" aria-level="1">${esc(q.q)}</div>${multi?'<div class="multi">Plusieurs réponses possibles</div>':""}
   <div class="opts">${q.a.map((a,k)=>`<button class="opt" data-k="${k}"><span class="k">${"ABCD"[k]}</span><span>${esc(a)}</span></button>`).join("")}</div>
   <div class="numfond">${i+1}</div><div id="retour"></div><div class="bas"><button class="valider" id="valider" ${multi||exam?"":"hidden"} disabled>Valider</button></div>`);
  const opts=[...app.querySelectorAll(".opt")],val=$("#valider");let fini=false;
  opts.forEach(o=>o.onclick=()=>{if(fini)return;const k=+o.dataset.k;
   if(multi){choix.has(k)?choix.delete(k):choix.add(k)}else{choix=new Set([k])}
   opts.forEach(x=>{const on=choix.has(+x.dataset.k);x.classList.toggle("sel",on);x.setAttribute("aria-pressed",on)});val.disabled=!choix.size;
   if(!multi&&!exam)corriger()});
  val.onclick=()=>{if(!fini&&choix.size)corriger()};
  function corriger(){fini=true;const ok=q.ok.length===choix.size&&q.ok.every(k=>choix.has(k));rep[i]=ok;
   noter(q.id,ok,q.th);
   if(ok){score++;combo++;xp+=10+(combo>=3?5:0)}else{combo=0;erreurs.push({q,choix:[...choix]})}
   if(exam){i++;i<items.length?montre():fin();return}
   opts.forEach(x=>{const k=+x.dataset.k;x.classList.remove("sel");if(q.ok.includes(k))x.classList.add(choix.has(k)?"bon":"manque");else if(choix.has(k))x.classList.add("faux")});
   const c=$("#combo");if(c){c.textContent=combo>1?"×"+combo:"";if(ok&&combo>1){c.classList.remove("saute");void c.offsetWidth;c.classList.add("saute")}}
   if(!ok)$(".opts").classList.add("tremble");
   $("#retour").innerHTML=`<div class="retour-q"><div class="verdict ${ok?"ok":""}">${ok?hasard(["Bien vu.","Exact.","Propre.","Validé."]):"Raté."}</div>${ok?"":`<div class="vanne">« ${esc(q.v)} »</div>`}<div class="expl">${esc(q.x)}</div></div>`;
   val.hidden=false;val.disabled=false;val.textContent=i+1<items.length?"Suivant":"Voir mon score";
   val.onclick=()=>{i++;i<items.length?montre():fin()};
   $("#retour").scrollIntoView({behavior:"smooth",block:"nearest"})}
 }
 function fin(){if(exam){S.examens.push(score);S.examens=S.examens.slice(-20)}
  terminer({mode,score,total:items.length,xp,erreurs:erreurs.map(e=>({q:e.q.q,r:e.q.ok.map(k=>e.q.a[k]).join(" + "),x:e.q.x}))})}
 montre()}

// ---- panneaux en swipe
function partiePanneaux(){const liste=choisir(D.panneaux,10).map(p=>({p,vraiGauche:Math.random()<.5}));let i=0,score=0,combo=0,xp=0;const erreurs=[];
 function montre(){const it=liste[i],p=it.p,g=it.vraiGauche?p.nom:p.piege,d=it.vraiGauche?p.piege:p.nom;
  ecran(`${haut(0,(i+1)+"/10")}<div class="prog">${liste.map((_,k)=>`<i class="${k<i?(liste[k].ok?"ok":"ko"):k===i?"cur":""}"></i>`).join("")}</div>
   <div style="display:flex;justify-content:space-between"><span class="m petit gris">Ce panneau veut dire…</span><span class="combo" id="combo">${combo>1?"×"+combo:""}</span></div>
   <div class="swipe-zone"><div class="carte" id="carte">${window.panneauSVG(p)}</div>
   <div class="cotes"><button class="cote g" data-c="g"><span class="m">← Glisse ici</span>${esc(g)}</button><button class="cote d" data-c="d"><span class="m">Glisse ici →</span>${esc(d)}</button></div></div>
   <div class="numfond r">${i+1}</div><div id="retour"></div><div class="bas"><button class="valider" id="suiv" hidden>Suivant</button></div>`);
  const carte=$("#carte");let x0=null,dx=0,fini=false;
  const rep=c=>{if(fini)return;fini=true;const ok=(c==="g")===it.vraiGauche;it.ok=ok;noter(p.id,ok,"panneau");
   carte.style.transform=`translateX(${c==="g"?-60:60}px) rotate(${c==="g"?-8:8}deg)`;
   app.querySelector(`.cote.${c}`).classList.add("vu");
   if(ok){score++;combo++;xp+=10+(combo>=3?5:0)}else{combo=0;carte.classList.add("tremble");erreurs.push({q:"Panneau",r:p.nom,x:"Le piège était : « "+p.piege+" »."})}
   const cb=$("#combo");cb.textContent=combo>1?"×"+combo:"";if(ok&&combo>1)cb.classList.add("saute");
   $("#retour").innerHTML=`<div class="retour-q"><div class="verdict ${ok?"ok":""}">${ok?"Exact.":"Raté."}</div><div class="expl">${esc(p.nom)}.</div></div>`;
   const s=$("#suiv");s.hidden=false;s.textContent=i<9?"Suivant":"Voir mon score";s.onclick=()=>{i++;i<10?montre():terminer({mode:"panneaux",score,total:10,xp,erreurs})};
   if(ok)setTimeout(()=>{if(app.contains(s)&&i<10)s.click()},900)};
  app.querySelectorAll(".cote").forEach(b=>b.onclick=()=>rep(b.dataset.c));
  carte.addEventListener("pointerdown",e=>{if(fini)return;x0=e.clientX;carte.setPointerCapture(e.pointerId);carte.style.transition="none"});
  carte.addEventListener("pointermove",e=>{if(x0===null)return;dx=e.clientX-x0;carte.style.transform=`translateX(${dx}px) rotate(${dx/14}deg)`});
  const lacher=()=>{if(x0===null)return;carte.style.transition="";x0=null;if(Math.abs(dx)>70)rep(dx<0?"g":"d");else carte.style.transform="";dx=0};
  carte.addEventListener("pointerup",lacher);carte.addEventListener("pointercancel",lacher)}
 montre()}

// ---- chrono 60 s, vrai ou faux
function partieChrono(){let pile=melange(D.vf),k=0,score=0,combo=0,xp=0,fin=Date.now()+60000,fini=false;const erreurs=[];
 ecran(`${haut(0,"Record "+(S.records.chrono||0))}<div style="display:flex;justify-content:space-between;align-items:end;margin-top:8px"><span class="temps" id="t">60</span><span class="combo" id="combo"></span></div>
  <div class="m petit gris" id="sc">0 point</div><div class="affirm" id="af"></div>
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
 app.querySelector(".retour").addEventListener("click",()=>{fini=true;clearInterval(tic)},{capture:true})}

// ---- fin de partie
const FINS=[[0,["Bon. On va dire que c'était un échauffement.","La route t'a mis une claque. Revanche dans 5 minutes ?","Même le GPS aurait recalculé. Recommence."]],
 [.5,["Moitié-moitié. Comme un créneau en trois coups.","Pas mal. Pas encore le permis, mais pas mal.","Tu tiens la route. À peu près."]],
 [.8,["Propre. Le moniteur range son frein.","Joli. Tu commences à sentir la route.","Presque parfait. Presque."]],
 [1,["Sans faute. Tu peux klaxonner (en cas de danger seulement).","Parfait. L'examinateur s'ennuie déjà.","Carton plein. Ta série te remercie."]]];
function terminer(r){const avant=niveau().i;
 // série et objectif du jour
 const a=auj();if(S.serie.last!==a){S.serie.cur=(S.serie.last&&jourN(a)-jourN(S.serie.last)===1)?S.serie.cur+1:1;S.serie.last=a}
 S.serie.best=Math.max(S.serie.best||0,S.serie.cur);
 if(S.jour.date!==a)S.jour={date:a,n:0,bonus:false};S.jour.n++;
 let gain=r.xp+20;if(S.jour.n>=3&&!S.jour.bonus){S.jour.bonus=true;gain+=50}
 S.xp+=gain;S.parties=(S.parties||0)+1;sauver();
 const n=niveau(),monte=n.i>avant;
 const ratio=r.total?r.score/r.total:Math.min(1,r.score/20);let msg="";FINS.forEach(f=>{if(ratio>=f[0])msg=hasard(f[1])});
 if(r.mode==="examen")msg=r.score>=35?"35 ou plus : examen réussi. Pour de vrai, ça se passe pareil.":"Il en faut 35. Regarde tes erreurs juste en dessous, c'est là que ça se joue.";
 if(r.record)msg="Nouveau record. "+msg;
 const nomJeu={flash:"série flash",panneaux:"panneaux",chrono:"chrono 60 s",situations:"tu fais quoi",examen:"examen blanc"}[r.mode];
 const g1=r.score,g2=r.total||S.records.chrono||r.score;
 ecran(`<div class="haut"><span>${esc(nomJeu)}</span><span>Jour ${S.serie.cur}</span></div>
  ${affiche(g1,g2,r.total?"bonnes réponses":(r.record?"nouveau record":"points"),r.total?"sur "+r.total:"ton record")}
  <p class="fin-txt">${esc(msg)}</p>
  ${monte?`<p class="fin-txt" style="color:var(--rouge)">Nouveau niveau : ${esc(n.nom)}.</p>`:""}
  <div class="stats"><div><b>+${gain}</b><span>XP</span></div><div><b>${S.serie.cur}</b><span>jours d'affilée</span></div><div><b>${pret()}%</b><span>prêt</span></div></div>
  <div class="actions"><button class="btn plein" id="rejouer">Rejouer</button><button class="btn rouge" id="defi">Défier Pauline</button><button class="btn" data-go="accueil">Accueil</button></div>
  ${r.erreurs.length?`<div class="erreurs"><h2>À retenir</h2>${r.erreurs.map(e=>`<div class="err"><div class="qq">${esc(e.q)}</div><div class="rr">${esc(e.r)}</div><div class="expl">${esc(e.x)}</div></div>`).join("")}</div>`:""}`);
 $("#rejouer").onclick=()=>aller(r.mode);
 $("#defi").onclick=async()=>{const url=location.origin+location.pathname+"?defi="+r.score+"-"+(r.total||0)+"-"+r.mode;
  const txt=`Code de la route : ${r.score}${r.total?"/"+r.total:" points"} en ${nomJeu}, ${S.serie.cur} jour${S.serie.cur>1?"s":""} d'affilée. À toi de battre ça :`;
  try{if(navigator.share){await navigator.share({text:txt,url});return}}catch(e){if(e&&e.name==="AbortError")return}
  try{await navigator.clipboard.writeText(txt+" "+url);toast("Copié. Colle-le à Pauline.")}catch(e){prompt("Copie ce message :",txt+" "+url)}}}

// ---- révisions
function revisions(){const tous=D.quiz.concat(D.situations);const rates=tous.filter(q=>{const b=S.boites[q.id];return b&&b.b<=2});
 const th=Object.entries(S.erreursTh).filter(e=>D.themes[e[0]]).sort((a,b)=>b[1]-a[1]).slice(0,4);
 ecran(`${haut()}<h1>Mes erreurs</h1>
  ${th.length?`<h2>Points faibles</h2>${th.map(t=>`<div class="faible"><span>${esc(D.themes[t[0]])}</span><span class="m petit">${t[1]} erreur${t[1]>1?"s":""}</span></div>`).join("")}`:""}
  <h2>À revoir (${rates.length})</h2>
  ${rates.length?rates.map(q=>`<div class="err"><div class="qq">${esc(q.q)}</div><div class="rr">${esc(q.ok.map(k=>q.a[k]).join(" + "))}</div><div class="expl">${esc(q.x)}</div></div>`).join(""):'<p class="aide">Rien pour l\'instant. Joue une série et tes erreurs viendront ici, avec leur explication.</p>'}
  ${rates.length?'<button class="gros" data-go="flash">Les retravailler</button>':""}`)}

// ---- réglages
function reglages(){ecran(`${haut()}<h1>Réglages</h1>
 <label class="champ"><span class="m petit">Date de l'examen du code</span><input type="date" id="dx" value="${esc(S.dateExam)}"></label>
 <h2>Mettre l'appli sur ton iPhone</h2><p class="aide">Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'appli marche ensuite sans réseau.</p>
 <h2>Repartir de zéro</h2><p class="aide">Efface ta série, ton XP et tes réponses.</p>
 <button class="btn" id="raz" style="width:100%;margin-top:10px">Tout effacer</button>`);
 $("#dx").onchange=e=>{if(e.target.value){S.dateExam=e.target.value;sauver();toast("Date enregistrée")}};
 $("#raz").onclick=()=>{if(confirm("Tout effacer ? Ta série et ton XP repartent à zéro.")){localStorage.removeItem(CLE);charger();sauver();aller("accueil")}}}

// ---- navigation
function aller(m){
 if(m==="flash")return partieQuestions(choisir(D.quiz,5).map(q=>({type:"q",q})),"flash");
 if(m==="situations")return partieQuestions(choisir(D.situations,5).map(q=>({type:"s",q:Object.assign({th:"situation"},q)})),"situations");
 if(m==="examen"){const qs=melange(D.quiz).slice(0,30).map(q=>({type:"q",q})).concat(melange(D.situations).slice(0,10).map(q=>({type:"s",q:Object.assign({th:"situation"},q)})));return partieQuestions(melange(qs),"examen")}
 if(m==="panneaux")return partiePanneaux();
 if(m==="chrono")return partieChrono();
 if(m==="revisions")return revisions();
 if(m==="reglages")return reglages();
 if(m==="verrou"){toast("Encore "+(D.niveaux[2][0]-S.xp)+" XP pour débloquer");return}
 accueil()}
const mode=new URLSearchParams(location.search).get("mode");
aller(["flash","panneaux","chrono","situations"].includes(mode)?mode:"accueil");
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
