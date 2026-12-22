// Dessins SVG : panneaux français (viewBox 100×100) et scènes « tu fais quoi ? » (viewBox 300×300, vue de dessus).
(function(){
const R="#D3172A",B="#1F4FA8",J="#F6C400",N="#1B1714",W="#fff";
const fontS='font-family="Helvetica Neue,Helvetica,sans-serif" font-weight="700" text-anchor="middle"';
const head=(x,y,ang,c)=>`<polygon points="0,-9 9,5 -9,5" fill="${c}" transform="translate(${x},${y}) rotate(${ang})"/>`;
// voiture vue de l'arrière (panneaux de dépassement)
function voiture(x,y,c){return `<g transform="translate(${x},${y})"><polygon points="-8,-12 8,-12 11,-3 -11,-3" fill="${c}"/><rect x="-13" y="-3" width="26" height="13" rx="2" fill="${c}"/><rect x="-12" y="10" width="5" height="5" fill="${N}"/><rect x="7" y="10" width="5" height="5" fill="${N}"/></g>`}
function picto(p,c){c=c||N;switch(p){
 case "croix-x":return `<g stroke="${c}" stroke-width="8" stroke-linecap="square"><line x1="37" y1="47" x2="63" y2="75"/><line x1="63" y1="47" x2="37" y2="75"/></g>`;
 case "croix-prio":return `<polygon points="50,32 56.5,43.5 56.5,73 50,70 43.5,73 43.5,43.5" fill="${c}"/><rect x="35" y="52" width="30" height="5" fill="${c}"/>`;
 case "exclam":return `<rect x="45.5" y="38" width="9" height="28" fill="${c}"/><circle cx="50" cy="75" r="5" fill="${c}"/>`;
 case "feux":return `<rect x="40" y="33" width="20" height="48" rx="3" fill="${N}"/><circle cx="50" cy="42" r="5.5" fill="${R}"/><circle cx="50" cy="57" r="5.5" fill="#F29B1D"/><circle cx="50" cy="72" r="5.5" fill="#2F8F4E"/>`;
 case "virage-g":return `<path d="M58 82 V60 Q58 47 44 47 H40" fill="none" stroke="${c}" stroke-width="8"/>${head(36,47,-90,c)}`;
 case "deux-voitures":return voiture(37,50,R).replace(/<g /,'<g ')+voiture(63,50,N);
 case "barre":return `<line x1="20" y1="20" x2="80" y2="80" stroke="${R}" stroke-width="10"/>`;
 case "croix":return `<g stroke="${R}" stroke-width="10"><line x1="20" y1="20" x2="80" y2="80"/><line x1="80" y1="20" x2="20" y2="80"/></g>`;
 case "fleche-droite":return `<path d="M42 80 V54 Q42 42 54 42 H62" fill="none" stroke="${c}" stroke-width="10"/>${head(70,42,90,c)}`;
 case "fleche-bas-droite":return `<line x1="30" y1="30" x2="62" y2="62" stroke="${c}" stroke-width="10"/>${head(67,67,135,c)}`;
 case "fleche-haut":return `<line x1="50" y1="84" x2="50" y2="34" stroke="${c}" stroke-width="12"/><polygon points="50,14 68,38 32,38" fill="${c}"/>`;
 }return ""}
function texte(t,c,size,y){return `<text x="50" y="${y||63}" ${fontS} font-size="${size||(t.length>2?30:38)}" fill="${c}">${t}</text>`}
function panneauG(p){ // contenu dans un repère 100×100
 const f=p.forme;let s="";
 if(f==="triangle")s=`<polygon points="50,7 94,86 6,86" fill="${W}" stroke="${R}" stroke-width="9" stroke-linejoin="round"/>`+picto(p.picto);
 else if(f==="triangle-inv")s=`<polygon points="6,14 94,14 50,92" fill="${W}" stroke="${R}" stroke-width="9" stroke-linejoin="round"/>`;
 else if(f==="octogone")s=`<polygon points="30,3 70,3 97,30 97,70 70,97 30,97 3,70 3,30" fill="${R}" stroke="${W}" stroke-width="3"/>`+`<text x="50" y="61" ${fontS} font-size="27" fill="${W}">STOP</text>`;
 else if(f==="losange"||f==="losange-fin")s=`<polygon points="50,3 97,50 50,97 3,50" fill="${W}" stroke="#bbb" stroke-width="1"/><polygon points="50,16 84,50 50,84 16,50" fill="${J}"/>`+(f==="losange-fin"?`<line x1="26" y1="74" x2="74" y2="26" stroke="${N}" stroke-width="7"/>`:"");
 else if(f==="rond-rouge")s=`<circle cx="50" cy="50" r="43" fill="${W}" stroke="${R}" stroke-width="10"/>`+(p.texte?texte(p.texte,N):picto(p.picto));
 else if(f==="rond-bleu")s=`<circle cx="50" cy="50" r="46" fill="${B}" stroke="${W}" stroke-width="2"/>`+(p.texte?texte(p.texte,W):picto(p.picto,W));
 else if(f==="rond-bleu-rouge")s=`<circle cx="50" cy="50" r="43" fill="${B}" stroke="${R}" stroke-width="10"/>`+picto(p.picto);
 else if(f==="sens-interdit")s=`<circle cx="50" cy="50" r="46" fill="${R}" stroke="${W}" stroke-width="2"/><rect x="17" y="41" width="66" height="18" fill="${W}"/>`;
 else if(f==="carre-bleu")s=`<rect x="5" y="5" width="90" height="90" rx="7" fill="${B}" stroke="${W}" stroke-width="3"/>`+(p.texte?texte(p.texte,W,58,70):picto(p.picto,W));
 else if(f==="rond-fin"){const id="c"+Math.random().toString(36).slice(2,7);
  let inner=p.texte?texte(p.texte,"#9a9a9a"):(p.picto?`<g opacity=".45">${picto(p.picto)}</g>`:"");
  let st="";for(let i=-3;i<=3;i++)st+=`<line x1="${20+i*9}" y1="${80+i*9}" x2="${80+i*9}" y2="${20+i*9}" stroke="${N}" stroke-width="${p.texte||p.picto?2.5:3.5}"/>`;
  s=`<clipPath id="${id}"><circle cx="50" cy="50" r="44"/></clipPath><circle cx="50" cy="50" r="46" fill="${W}" stroke="#333" stroke-width="2"/>${inner}<g clip-path="url(#${id})">${p.texte||p.picto?st.split("\n")[0]:st}</g>`;
  if(p.texte||p.picto){s=`<clipPath id="${id}"><circle cx="50" cy="50" r="44"/></clipPath><circle cx="50" cy="50" r="46" fill="${W}" stroke="#333" stroke-width="2"/>${inner}<g clip-path="url(#${id})">${[-2,0,2].map(i=>`<line x1="${12+i*6}" y1="${88+i*6}" x2="${88+i*6}" y2="${12+i*6}" stroke="${N}" stroke-width="2.5"/>`).join("")}</g>`}
 }
 return s}
const FORMES={triangle:"triangulaire à bord rouge","triangle-inv":"triangle pointe en bas",octogone:"octogonal rouge",losange:"losange jaune","losange-fin":"losange jaune barré","rond-rouge":"rond à bord rouge","rond-bleu":"rond bleu","rond-bleu-rouge":"rond bleu à bord rouge","rond-fin":"rond blanc barré","sens-interdit":"rond rouge à barre blanche","carre-bleu":"carré bleu"};
window.panneauSVG=p=>`<svg viewBox="0 0 100 100" role="img" aria-label="Panneau ${FORMES[p.forme]||""}${p.texte?" marqué "+p.texte:""}">${panneauG(p)}</svg>`;
const parId=id=>(window.CODE_DATA.panneaux.find(p=>p.id===id)||{forme:"rond-rouge"});

// ---- ma voiture (vue de dessus, avant vers le haut), selon « Mon garage » : window.GARAGE = {c:couleur, acc:[...]}
window.voitureMoi=function(G){G=G||window.GARAGE||{};const c=G.c||"#E5432B",a=G.acc||[],fonce=c==="#1B1714";
 let s=`<rect x="-11" y="-19" width="22" height="38" rx="4" fill="${c}" stroke="${fonce?"#F1EBE1":N}" stroke-width="2"/>`;
 if(a.includes("bandes"))s+=`<rect x="-4" y="-18" width="2.4" height="36" fill="#F1EBE1"/><rect x="1.6" y="-18" width="2.4" height="36" fill="#F1EBE1"/>`;
 s+=`<rect x="-8" y="-12" width="16" height="9" fill="#ffd9d2"/>`;
 if(a.includes("toit"))s+=`<rect x="-8" y="-2" width="16" height="11" fill="${fonce?"#F1EBE1":N}"/>`;
 if(a.includes("phares"))s+=`<rect x="-9" y="-19" width="5" height="3" fill="#F2C230"/><rect x="4" y="-19" width="5" height="3" fill="#F2C230"/>`;
 if(a.includes("aileron"))s+=`<rect x="-13" y="16" width="26" height="4" fill="${fonce?"#E5432B":N}"/>`;
 if(a.includes("plaque"))s+=`<rect x="-6" y="19" width="12" height="3.5" fill="#fff" stroke="${N}" stroke-width=".6"/>`;
 if(a.includes("a"))s+=`<circle cx="6" cy="12" r="3.4" fill="#fff"/><text x="6" y="14" font-size="5.4" text-anchor="middle" fill="#E5432B" font-family="Rubik Mono One,monospace">A</text>`;
 return s};
// ---- scènes
// même impression que les photos : bleu pour la route, points rouges pour les toits, écru pour le papier
const SOL="#F1EBE1",ROUTE="url(#tr)",TR="#F1EBE1";
const ENCRES=`<defs><pattern id="tr" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#1B42A8"/><circle cx="2.5" cy="2.5" r=".75" fill="#F1EBE1"/></pattern><pattern id="to" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2.5" cy="2.5" r="1.15" fill="#E5432B"/></pattern><pattern id="ph" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="2.1" fill="#F1EBE1"/></pattern><pattern id="tb" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="1.7" fill="#1B42A8"/></pattern></defs>`;
function veh(t,x,y,ang){
 const g=(inner)=>`<g transform="translate(${x},${y}) rotate(${ang||0}) scale(${t==="voiture"||t==="moi"?1.32:t==="pieton"||t==="velo"?1.25:1})">${inner}</g>`;
 switch(t){
 case "voiture":return g(`<rect x="-14" y="-22" width="22" height="38" rx="4" fill="#0D1326"/><rect x="-11" y="-19" width="22" height="38" rx="4" fill="#F1EBE1"/><rect x="-8" y="-12" width="16" height="9" fill="#1B42A8"/>`);
 case "moi":return g(`<rect x="-14" y="-22" width="22" height="38" rx="4" fill="#0D1326"/>`+window.voitureMoi());
 case "bus":return g(`<rect x="-13" y="-36" width="26" height="72" rx="3" fill="#2F8F4E"/><rect x="-10" y="-32" width="20" height="8" fill="#d8f0de"/>`);
 case "camion":return g(`<rect x="-14" y="-40" width="28" height="80" fill="#F1EBE1"/><rect x="-12" y="-40" width="24" height="16" fill="#0D1326"/>`);
 case "pompiers":return g(`<rect x="-13" y="-30" width="26" height="60" rx="3" fill="${R}"/><rect x="-10" y="-26" width="20" height="6" fill="#4d8cff" class="blink"/>`);
 case "velo":return g(`<line x1="0" y1="-20" x2="0" y2="20" stroke="${N}" stroke-width="5"/><line x1="-9" y1="-12" x2="9" y2="-12" stroke="${N}" stroke-width="3"/><circle cx="0" cy="0" r="8" fill="#F1EBE1"/>`);
 case "pieton":return g(`<ellipse cx="0" cy="0" rx="12" ry="7" fill="#1B42A8"/><circle cx="0" cy="0" r="5" fill="${N}"/>`);
 case "train":return g(`<rect x="-130" y="-13" width="120" height="26" fill="${N}"/><rect x="-10" y="-13" width="20" height="26" rx="6" fill="#E5432B"/>`);
 }return ""}
function feuG(f,x,y){const c={rouge:[R,0],orange:["#F29B1D",1],vert:["#2F8F4E",2],"orange-cli":["#F29B1D",1]}[f];if(!c)return"";
 const pts=[0,1,2].map(i=>`<circle cx="${x}" cy="${y-16+i*16}" r="6" fill="${i===c[1]?c[0]:"#3b3733"}" ${i===c[1]&&f==="orange-cli"?'class="blink"':""}/>`).join("");
 return `<rect x="${x-10}" y="${y-26}" width="20" height="52" fill="${N}"/>${pts}`}
window.sceneSVG=function(sc){
 const r=sc.route;let s=ENCRES+`<rect width="300" height="300" fill="${SOL}"/><rect width="300" height="300" fill="url(#to)"/>`;let me=[160,250];
 const pos={};
 if(r==="carrefour"){
  s+=`<rect x="110" y="0" width="80" height="300" fill="${ROUTE}"/><rect x="0" y="110" width="300" height="80" fill="${ROUTE}"/>`;
  s+=`<g stroke="${TR}" stroke-width="3" stroke-dasharray="14 10"><line x1="150" y1="0" x2="150" y2="104"/><line x1="150" y1="196" x2="150" y2="300"/><line x1="0" y1="150" x2="104" y2="150"/><line x1="196" y1="150" x2="300" y2="150"/></g>`;
  if(sc.panneau==="AB4")s+=`<rect x="150" y="194" width="40" height="5" fill="${TR}"/>`;
  else if(sc.panneau==="AB3a")s+=`<line x1="150" y1="196" x2="190" y2="196" stroke="${TR}" stroke-width="4" stroke-dasharray="6 5"/>`;
  me=[170,250];Object.assign(pos,{droite:[254,130,-90],gauche:[46,170,90],face:[130,48,180],devant:[170,150,0]});
 }else if(r==="rondpoint"){
  s+=`<rect x="110" y="150" width="80" height="150" fill="${ROUTE}"/><circle cx="150" cy="110" r="96" fill="${ROUTE}"/><circle cx="150" cy="110" r="52" fill="#F1EBE1"/><circle cx="150" cy="110" r="44" fill="url(#tb)"/>`;
  s+=`<line x1="150" y1="210" x2="190" y2="210" stroke="${TR}" stroke-width="4" stroke-dasharray="6 5"/>`;
  me=[170,255];Object.assign(pos,{anneau:[96,170,135],devant:[170,150,0]});
 }else if(r==="autoroute"){
  s+=`<rect x="40" y="0" width="230" height="300" fill="${ROUTE}"/>`;
  s+=`<g stroke="${TR}" stroke-width="3"><line x1="104" y1="0" x2="104" y2="300" stroke-dasharray="20 14"/><line x1="168" y1="0" x2="168" y2="300" stroke-dasharray="20 14"/><line x1="232" y1="0" x2="232" y2="300" stroke-width="5" stroke-dasharray="39 13"/><line x1="44" y1="0" x2="44" y2="300"/></g>`;
  me=[200,240];Object.assign(pos,{devant:[200,120,0],derriere:[200,292,0]});
 }else{ // droite, passage-pieton, passage-niveau
  s+=`<rect x="100" y="0" width="100" height="300" fill="${ROUTE}"/><line x1="150" y1="0" x2="150" y2="300" stroke="${TR}" stroke-width="3" stroke-dasharray="14 10"/>`;
  if(r==="passage-pieton")for(let i=0;i<6;i++)s+=`<rect x="${104+i*16}" y="110" width="10" height="44" fill="${TR}"/>`;
  if(r==="passage-niveau"){s+=`<rect x="0" y="96" width="300" height="34" fill="#F1EBE1"/>`;for(let i=0;i<20;i++)s+=`<rect x="${i*16}" y="96" width="6" height="34" fill="#0D1326"/>`;s+=`<line x1="0" y1="103" x2="300" y2="103" stroke="#0D1326" stroke-width="3"/><line x1="0" y1="123" x2="300" y2="123" stroke="#cfcfcf" stroke-width="3"/><rect x="150" y="150" width="50" height="5" fill="${TR}"/>`}
  me=[175,240];Object.assign(pos,{devant:[175,110,0],derriere:[175,292,0],face:[125,50,180],bord:[220,132,0],trottoir:[220,132,0]});
  if(r==="passage-niveau")pos.gauche=[150,113,90];
 }
 if(sc.nuit){s+=`<rect width="300" height="300" fill="#1B42A8" style="mix-blend-mode:multiply" opacity=".88"/><polygon points="${me[0]-8},${me[1]-20} ${me[0]-30},${me[1]-120} ${me[0]+30},${me[1]-120} ${me[0]+8},${me[1]-20}" fill="url(#ph)"/>`;s+=`<polygon points="117,72 109,132 141,132 133,72" fill="url(#ph)"/>`}
 if(sc.panneau){const p=parId(sc.panneau);s+=`<g transform="translate(${r==="rondpoint"?200:r==="carrefour"?196:206},${r==="rondpoint"?216:r==="carrefour"?198:180}) scale(${r==="rondpoint"?.58:.62})">${panneauG(p)}</g>`}
 if(sc.feu)s+=feuG(sc.feu,r==="carrefour"?212:222,r==="carrefour"?214:170);
 (sc.autres||[]).forEach(a=>{let p=pos[a.p]||pos.devant||[150,80,0];
  if(a.t==="bus"&&a.p==="bord")p=[220,150,0];
  if(a.t==="velo"&&a.p==="devant")p=[188,140,0];
  if(a.t==="pieton")p=pos.bord||[220,132,0];
  if(a.t==="train")p=[150,113,0];
  s+=veh(a.t,p[0],p[1],p[2])});
 s+=veh("moi",me[0],me[1],0);
 s+=`<g transform="translate(${me[0]-22},${me[1]+4})"><rect x="-32" y="-11" width="32" height="20" fill="#F1EBE1"/><text x="-16" y="4.5" text-anchor="middle" font-family="Source Serif 4,serif" font-weight="700" font-size="15" fill="#1B1714">toi</text></g>`;
 if(sc.pluie){let l="";for(let i=0;i<70;i++){const x=(i*53)%300,y=(i*97)%300;l+=`<line x1="${x}" y1="${y}" x2="${x-6}" y2="${y+14}"/>`}s+=`<g stroke="#a9c3ff" stroke-width="1.5" opacity=".7">${l}</g>`}
 return `<svg class="scene" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Situation vue de dessus">${s}</svg>`};
})();
