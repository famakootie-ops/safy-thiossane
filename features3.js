// ---------- Tableau de bord cliquable : détail des chiffres de l'accueil ----------
GROUP.kpi='accueil';
const KPI_T={ca:'Ventes facturées',enc:'Argent encaissé',ach:'Achats',reste:'Reste à encaisser'};
const KMOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const moisLib=m=>KMOIS[+m.slice(5,7)-1]+' '+m.slice(0,4);
function moisDec(m,d){let y=+m.slice(0,4),mo=+m.slice(5,7)+d;while(mo<1){mo+=12;y--}while(mo>12){mo-=12;y++}return y+'-'+String(mo).padStart(2,'0')}
function openKpi(k){go('kpi',k+'|'+today().slice(0,7))}
function kpiRow(t,s,v,click,cls){return `<div class="row kpirow"${click?` onclick="${click}"`:''}><div><div class="t">${t}</div><div class="s">${s}</div></div><b${cls?` class="${cls}"`:''}>${fmt(v)}</b></div>`}
function cmdLib(c){return (typeof bonNum==='function'?bonNum(c):c.num)+' · '+esc(c.modele||'')}
V.kpi=(p)=>{const [k,m0]=String(p||'enc|').split('|');const m=m0||today().slice(0,7);const nav=k!=='reste';
  let rows=[],tot=0,extra='';
  const tabs=`<div class="kpitabs">${['ca','enc','ach','reste'].map(x=>`<button class="${x===k?'on':''}" onclick="go('kpi','${x}|${m}')">${KPI_T[x]}</button>`).join('')}</div>`;
  if(k==='enc'){
    S.factures.forEach(f=>(f.paiements||[]).forEach(x=>{if(x.date.slice(0,7)===m&&x.mode!=='Avoir client')rows.push({d:x.date,t:esc(f.client||'Client'),s:`Facture ${f.num} · ${esc(x.mode||'')}`,v:+x.montant||0,c:`go('facture','${f.id}')`,mode:x.mode})}));
    S.commandes.forEach(c=>(c.avances||[]).forEach(a=>{if(a.date.slice(0,7)===m)rows.push({d:a.date,t:esc(c.client||'Client'),s:`Avance commande ${cmdLib(c)}${a.mode?' · '+esc(a.mode):''}`,v:+a.montant||0,c:`go('commande','${c.id}')`,mode:a.mode})}));
    (S.credits||[]).forEach(x=>{if(x.montant>0&&x.date.slice(0,7)===m)rows.push({d:x.date,t:esc(x.client||'Client'),s:'Reliquat gardé en avoir · '+esc(x.mode||''),v:+x.montant||0,c:x.clientId?`go('client','${x.clientId}')`:'',mode:x.mode})});
    const pm={};rows.forEach(r=>{const md=r.mode||'Non précisé';pm[md]=(pm[md]||0)+r.v});
    extra=Object.keys(pm).length?`<div class="card"><h3>Par moyen de paiement</h3>${Object.entries(pm).sort((a,b)=>b[1]-a[1]).map(([md,v])=>kpiRow(esc(md),'',v)).join('')}</div>`:'';
  }else if(k==='ca'){
    S.factures.filter(f=>f.date.slice(0,7)===m).forEach(f=>{const st=fStat(f);rows.push({d:f.date,t:esc(f.client||'Client'),s:`Facture ${f.num} · ${fLabel(st)}`,v:+f.total||0,c:`go('facture','${f.id}')`})});
  }else if(k==='ach'){
    S.achats.filter(a=>a.date.slice(0,7)===m).forEach(a=>{const v=a.lignes.reduce((x,l)=>x+l.q*l.pu,0)+(+a.transport||0);rows.push({d:a.date,t:esc(a.fournisseur||'Achat'),s:a.lignes.map(l=>`${esc(l.nom)} ${l.q} ${l.unite}`).join(', ')+(a.transport?` · transport ${fmt(a.transport)}`:''),v,c:''})});
  }else{
    const cs=S.commandes.filter(c=>c.statut!=='Livrée').map(c=>({d:c.date||'',t:esc(c.client||'Client'),s:`Commande ${cmdLib(c)} · ${esc(c.statut||'')}${c.livraison?' · livraison '+dfr(c.livraison):''}`,v:Math.max(totalC(c)-sumAv(c),0),c:`go('commande','${c.id}')`})).filter(r=>r.v>0);
    const fs=S.factures.filter(f=>fReste(f)>0).map(f=>({d:f.date,t:esc(f.client||'Client'),s:`Facture ${f.num} du ${dfr(f.date)} · ${fLabel(fStat(f))}`,v:fReste(f),c:`go('facture','${f.id}')`}));
    const sc=cs.reduce((s,r)=>s+r.v,0),sf=fs.reduce((s,r)=>s+r.v,0);tot=sc+sf;
    const sec=(h,arr,st)=>`<div class="card"><h3>${h} <span class="muted" style="font-weight:400">(${arr.length})</span></h3><div class="kpisub">${fmt(st)}</div>${arr.sort((a,b)=>b.v-a.v).map(r=>kpiRow(r.t,r.s,r.v,r.c,'warn')).join('')||'<p class="muted">Rien.</p>'}</div>`;
    return `${back('accueil')}<h2>${KPI_T.reste}</h2>${tabs}${canManage()?`<button class="btn sec" onclick="go('recouvrement')">Ouvrir le recouvrement (relances par client)</button>`:''}<div class="kpi kpibig"><small>Total à encaisser</small><b style="color:var(--warn)">${fmt(tot)}</b></div>
    ${sec('Commandes en cours',cs,sc)}${sec('Factures non soldées',fs,sf)}`;
  }
  tot=rows.reduce((s,r)=>s+r.v,0);rows.sort((a,b)=>b.d.localeCompare(a.d));
  const mn=`<div class="kpimois"><button class="btn sec" onclick="go('kpi','${k}|${moisDec(m,-1)}')">‹</button><b>${moisLib(m)}</b><button class="btn sec" onclick="go('kpi','${k}|${moisDec(m,1)}')"${m>=today().slice(0,7)?' disabled':''}>›</button></div>`;
  return `${back('accueil')}<h2>${KPI_T[k]}</h2>${tabs}${nav?mn:''}
  <div class="kpi kpibig"><small>Total ${moisLib(m)} · ${rows.length} opération${rows.length>1?'s':''}</small><b>${fmt(tot)}</b></div>
  <div class="card">${rows.map(r=>kpiRow(r.t,dfr(r.d)+' · '+r.s,r.v,r.c)).join('')||'<div class="empty">Aucune opération ce mois-ci</div>'}</div>${extra}`;
};
