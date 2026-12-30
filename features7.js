// ---------- Date de prise des mesures ----------
function mesDate(cl){if(!cl)return '';const has=Object.values(cl.mesures||{}).some(v=>v);return has?(cl.mesDate||cl.maj||''):''}
function mesAgeInfo(cl,court){const d=mesDate(cl);if(!d)return '';const j=Math.max(0,Math.round((new Date(today())-new Date(d))/864e5));
  const mois=Math.floor(j/30.44),a=Math.floor(mois/12),r=mois%12;
  const age=j<31?(j?j+' jour'+(j>1?'s':''):"aujourd'hui"):a?a+' an'+(a>1?'s':'')+(r?' et '+r+' mois':''):mois+' mois';
  const niv=mois>=24?'warn':mois>=12?'gold':'ok';const conseil=mois>=24?'Plus de 2 ans : reprendre les mesures':mois>=12?"Plus d'un an : vérifier les mesures":'Mesures récentes';
  if(court)return `mesures du ${dfr(d)} (${j<31&&!j?age:'il y a '+age})`;
  return `<div class="hint mesage ${niv}"><b>Mesures prises le ${dfr(d)}</b>${j?' · il y a '+age:" · aujourd'hui"}${cl.mesDate?'':' (date approximative)'}<br>${conseil}</div>`}
const _mesGrid=mesGrid;
mesGrid=function(cl){const h=_mesGrid(cl);return (cl?mesAgeInfo(cl):'')+h};
clInfo=function(){const cl=D.clientId&&S.clients.find(x=>x.id===D.clientId);if(!cl)return D.client?'Nouveau client : sa fiche sera créée':'';
  const n=Object.values(cl.mesures||{}).filter(v=>v).length;return `Client connu · ${n?n+' '+mesAgeInfo(cl,true):'pas encore de mesures'}`};
// ---------- Message de recouvrement (court, cordial et ferme) ----------
function addDays(d,n){const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)}
releveText=function(cid){const cl=S.clients.find(x=>x.id===cid);const fs=releveFacts(cid,false);const du=fs.reduce((s,f)=>s+fReste(f),0);const n=fs.length;
  const lim=addDays(today(),+S.set.delaiRelance||7);
  return `Bonjour ${cl.nom},\n\nSauf erreur de notre part, ${n} facture${n>1?'s restent impayées':' reste impayée'} chez ${S.set.nom}, pour un total de *${fmt(du)}* (relevé ci-joint).\n\nMerci de régulariser au plus tard le *${dfr(lim)}*, en espèces, par Wave ou Orange Money${S.set.tel?' au '+S.set.tel:''}.\n\nSi le paiement a déjà été effectué, merci de nous le notifier. Nous nous excusons du désagrément.\n\nCordialement,\n${S.set.nom}`};
const _vReglRel=V.reglages;
V.reglages=()=>_vReglRel()+`<div class="card"><h3>Recouvrement</h3><label>Délai de paiement indiqué dans les relances (jours)</label><input type="number" inputmode="numeric" value="${+S.set.delaiRelance||7}" oninput="S.set.delaiRelance=+this.value||7;save()"></div>`;
