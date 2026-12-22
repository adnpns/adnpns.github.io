// Le chiffre est la route : chaque chiffre est un tracé (axe de la chaussée), la voiture du garage roule dessus.
(function(){
const D={0:[100,"M50 0A50 50 0 0 1 100 50V150A50 50 0 0 1 0 150V50A50 50 0 0 1 50 0Z"],1:[54,"M0 48L54 0V200"],
2:[104,"M0 50A50 50 0 0 1 100 50C100 112 0 128 0 200H104"],3:[100,"M2 0H98L46 78A54 61 0 0 1 46 200A50 50 0 0 1 0 164"],
4:[118,"M86 200V0L0 146H118"],5:[100,"M98 0H12V84H46A54 58 0 0 1 46 200A50 50 0 0 1 0 166"],
6:[104,"M88 0C30 30 0 90 0 146A52 54 0 1 0 104 146A52 54 0 0 0 0 146"],7:[100,"M0 0H100L34 200"],
8:[104,"M52 92A44 46 0 1 1 52.1 92A52 54 0 1 1 52 92"],9:[104,"M16 200C74 170 104 110 104 54A52 54 0 1 0 0 54A52 54 0 0 0 104 54"]};
const L=48,ESP=62,trait=(d,x,y,c,w,plus)=>`<path d="${d}" transform="translate(${x},${y})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${plus||""}/>`;
// o : {p:0..1 position de la voiture, encre, ombre, ligne, dec: décalage des encres, rate: voiture dans le décor, garage}
window.nombreRoute=function(v,o){o=Object.assign({p:0,encre:"#1B42A8",ombre:"#E5432B",ligne:"#F1EBE1",dec:7},o||{});
 let x=L/2+2,a="",b="",c="";const y0=L/2+2;
 for(const ch of String(v)){const g=D[ch];if(!g)continue;
  a+=trait(g[1],x+o.dec,y0+o.dec*.7,o.ombre,L);b+=trait(g[1],x,y0,o.encre,L);
  c+=trait(g[1],x,y0,o.ligne,2.6,'stroke-dasharray="12 10" class="axe" data-x="'+x+'"');x+=g[0]+ESP}
 const w=x-ESP+L/2+12,h=200+L+14;
 return {w,h,g:`<g class="nb" data-p="${o.p}" data-y="${y0}"${o.rate?' data-rate="1"':""}>${o.ombre?a:""}<g ${o.encre==="#F1EBE1"?"":'style="mix-blend-mode:multiply"'}>${b}</g>${c}<g class="car">${window.voitureMoi(o.garage)}</g></g>`}};
window.routeSVG=function(v,o){const n=window.nombreRoute(v,o),W=Math.max(n.w,o&&o.min||0);
 return `<svg class="nroute" viewBox="0 0 ${W.toFixed(0)} ${n.h}" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${n.g}</svg>`};
// place (et fait rouler une fois) les voitures
let vus="";
window.poserVoitures=function(racine,cle){const calme=matchMedia("(prefers-reduced-motion:reduce)").matches||cle===vus;vus=cle;
 racine.querySelectorAll(".nb").forEach(nb=>{const ax=[...nb.querySelectorAll(".axe")],car=nb.querySelector(".car");if(!ax.length)return;
  const lg=ax.map(a=>a.getTotalLength()),tot=lg.reduce((a,b)=>a+b,0),y0=+nb.dataset.y,but=Math.max(.035,Math.min(.985,+nb.dataset.p))*tot;
  const pose=s=>{let i=0;while(i<ax.length-1&&s>lg[i]){s-=lg[i];i++}
   s=Math.max(14,Math.min(lg[i]-14,s));const q=ax[i].getPointAtLength(s-2),r=ax[i].getPointAtLength(s+2),m=ax[i].getPointAtLength(s),t=Math.atan2(r.y-q.y,r.x-q.x),x=+ax[i].dataset.x;
   car.setAttribute("transform",`translate(${(x+m.x-Math.sin(t)*11.5).toFixed(1)},${(y0+m.y+Math.cos(t)*11.5).toFixed(1)}) rotate(${(t*180/Math.PI+90).toFixed(1)}) scale(.84)`)};
  if(nb.dataset.rate){const x=+ax[ax.length-1].dataset.x+172;car.setAttribute("transform",`translate(${x},${y0+34}) rotate(128) scale(1.05)`);
   car.insertAdjacentHTML("beforebegin",`<g fill="none" stroke="#1B1714" stroke-width="4.5"><path d="M${x-62} ${y0+128}C${x-20} ${y0+122} ${x+16} ${y0+96} ${x+2} ${y0+52}"/><path d="M${x-62} ${y0+112}C${x-30} ${y0+108} ${x-6} ${y0+88} ${x-16} ${y0+48}"/></g>`);return}
  if(calme||document.hidden||nb.closest(".tuile")){pose(but);return}
  const t0=performance.now(),dur=1100;pose(0);const f=t=>{const k=Math.min(1,(t-t0)/dur);pose(but*(1-Math.pow(1-k,3)));if(k<1&&car.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f);
  setTimeout(()=>{if(car.isConnected)pose(but)},dur+150)})};
})();
