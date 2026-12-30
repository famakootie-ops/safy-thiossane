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
