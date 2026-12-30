// ---------- Main-d'œuvre à compléter (gérante) ----------
GROUP.mainoeuvre='commandes';
const sansMO=c=>!(+(c.cost&&c.cost.mo)||0);
function moAFaire(){return S.commandes.filter(c=>sansMO(c)).sort((a,b)=>(a.statut==='Livrée')-(b.statut==='Livrée')||String(b.date).localeCompare(String(a.date)))}
function setMO(id,v){const c=S.commandes.find(x=>x.id===id);if(!c)return;c.cost=c.cost||newCost();c.cost.mo=+v||0;
  (S.travaux||[]).forEach(t=>{if(t.type==='commande'&&t.ref===id&&!t.paieId)t.facon=c.cost.mo});save();toast(c.cost.mo?'Main-d’œuvre enregistrée : '+fmt(c.cost.mo):'Main-d’œuvre effacée')}
let MOF='';
V.mainoeuvre=()=>{if(isT())return V.commandes();const all=moAFaire();const q=nrm(MOF);const L=all.filter(c=>!q||nrm(c.client).includes(q)||nrm(c.modele).includes(q)||nrm(c.tailleur).includes(q));
  return `${back('commandes')}<h2>Main-d’œuvre à compléter</h2><div class="muted" style="margin:-8px 0 12px">${all.length} tenue${all.length>1?'s':''} sans montant de main-d’œuvre. Saisissez le montant du tailleur : il est enregistré dès que vous quittez la case et sert à la paie.</div>
  ${all.length>6?`<input placeholder="Rechercher un client, un modèle ou un tailleur" value="${esc(MOF)}" oninput="MOF=this.value;clearTimeout(window._mq);window._mq=setTimeout(()=>{render();const i=document.querySelector('#app input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)"><div style="height:10px"></div>`:''}
  <div class="card">${moRows(L)||'<div class="empty">Toutes les tenues ont leur main-d’œuvre</div>'}</div>
  ${L.length?`<button class="btn sec" onclick="render()">Actualiser la liste</button>`:''}`};
// Bandeau d'accueil
const _vAccMO=V.accueil;
V.accueil=()=>{const h=_vAccMO();if(isT())return h;const n=moAFaire().filter(c=>c.statut!=='Livrée').length;
  return n?h.replace('<div class="kpis">',`<div class="hint tap" onclick="go('mainoeuvre')" style="font-weight:800">${n} tenue${n>1?'s':''} sans main-d’œuvre : touchez ici pour saisir le montant du tailleur</div><div class="kpis">`):h};
// Liste des commandes : lien vers l'écran
const _vCmdMO=V.commandes;
V.commandes=(p)=>{const h=_vCmdMO(p);if(isT())return h;const n=moAFaire().length;if(!n)return h;
  const i=h.indexOf('<div class="chips"');const btn=`<button class="btn sec" onclick="go('mainoeuvre')">Main-d’œuvre à compléter (${n})</button><div style="height:8px"></div>`;return i>=0?h.slice(0,i)+btn+h.slice(i):btn+h};
// Fiche d'une tenue : saisie directe si manquante
const _vCmdeMO=V.commande;
V.commande=(id)=>{const h=_vCmdeMO(id);const c=S.commandes.find(x=>x.id===id);if(!c||isT()||!sansMO(c))return h;
  const card=`<div class="card" style="border:2px solid var(--gold)"><h3>Main-d’œuvre non renseignée</h3><div class="muted" style="margin-bottom:6px">Montant à payer au tailleur pour cette tenue.</div><input type="number" inputmode="numeric" placeholder="Montant en F" onchange="setMO('${c.id}',this.value);render()"></div>`;
  const k=h.indexOf('</h2>');return k>=0?h.slice(0,k+5)+card+h.slice(k+5):card+h};
// « Travail des tailleurs » : section main-d'œuvre à compléter en tête d'écran
function moRows(L){return L.map(c=>`<div class="row"><div style="flex:1;min-width:0" class="tap" onclick="go('commande','${c.id}')"><div class="t">${esc(c.modele)}</div>
    <div class="s">${esc(c.client)} · ${c.num} · ${dfr(c.date)}</div><div class="s">${c.tailleur?'Tailleur : '+esc(c.tailleur):'Tailleur à attribuer'} · ${esc(c.statut)}</div></div>
    <input type="number" inputmode="numeric" placeholder="F" style="width:105px;text-align:right" onchange="setMO('${c.id}',this.value);render()" aria-label="Main-d’œuvre"></div>`).join('')}
const _vTermMO=V.termine;
V.termine=(p)=>{const h=_vTermMO(p);if(isT())return h;const L=moAFaire();if(!L.length)return h;const max=5;
  const card=`<div class="card" style="border:2px solid var(--gold)"><h3>Main-d’œuvre à compléter <span class="tag warn">${L.length}</span></h3><div class="muted" style="margin-bottom:6px">Commandes prises sans le montant du tailleur : saisissez-le ici.</div>
  ${moRows(L.slice(0,max))}${L.length>max?`<button class="btn sec sm" onclick="go('mainoeuvre')">Voir les ${L.length} tenues</button>`:''}</div>`;
  const k=h.indexOf('</h2>');return k>=0?h.slice(0,k+5)+card+h.slice(k+5):card+h};
// ---------- Recouvrement : tableau des créances passées en perte ----------
GROUP.pertes='plus';
function pertesList(){const g={};S.factures.forEach(f=>(f.pertes||[]).forEach((p,i)=>{const k=cKey(f);const x=g[k]||(g[k]={key:k,cid:f.clientId||null,nom:f.client,tot:0,items:[],last:''});
  x.tot+=+p.montant||0;x.items.push({f,p,i});if(p.date>x.last)x.last=p.date}));
  return Object.values(g).map(x=>{if(x.cid){const c=S.clients.find(y=>y.id===x.cid);if(c)x.nom=c.nom}return x}).sort((a,b)=>b.tot-a.tot)}
const _vRecoP=V.recouvrement;
V.recouvrement=()=>{const h=_vRecoP();const L=pertesList();const n=L.length,t=L.reduce((s,x)=>s+x.tot,0);
  const kpi=`<div class="kpi kpilink" onclick="go('pertes')"><small>Passés en perte</small><b>${n} dossier${n>1?'s':''}</b><div style="color:var(--warn);font-weight:700">${fmt(t)}</div></div>`;
  return h.replace(/(<div class="kpis">[\s\S]*?Clients qui doivent<\/small><b>\d+<\/b><\/div>)/,'$1'+kpi)};
V.pertes=()=>{if(!canManage())return V.plus();const L=pertesList();const t=L.reduce((s,x)=>s+x.tot,0);const nf=L.reduce((s,x)=>s+x.items.length,0);
  const ys={};L.forEach(x=>x.items.forEach(({p})=>{const y=p.date.slice(0,4);ys[y]=(ys[y]||0)+(+p.montant||0)}));
  return `${back('recouvrement')}<h2>Créances passées en perte</h2>
  <div class="kpis"><div class="kpi"><small>Montant total</small><b style="color:var(--warn)">${fmt(t)}</b></div><div class="kpi"><small>Dossiers (clients)</small><b>${L.length}</b><div class="muted">${nf} facture${nf>1?'s':''}</div></div></div>
  ${Object.keys(ys).length>1?`<div class="card"><h3>Par année</h3>${Object.entries(ys).sort().reverse().map(([y,v])=>`<div class="row"><span>${y}</span><b>${fmt(v)}</b></div>`).join('')}</div>`:''}
  <div class="card"><table class="otable" style="width:100%;min-width:0"><tr><th style="text-align:left">Client</th><th>Factures</th><th style="text-align:right">Montant</th></tr>
  ${L.map(x=>`<tr class="tap" onclick="${x.cid?`go('client','${x.cid}')`:`go('facture','${x.items[0].f.id}')`}"><td><b>${esc(x.nom)}</b><div class="s muted">le ${dfr(x.last)}</div></td><td style="text-align:center">${x.items.length}</td><td style="text-align:right;color:var(--warn);font-weight:700">${fmt(x.tot)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Aucune créance passée en perte</td></tr>'}
  ${L.length?`<tr><td><b>Total</b></td><td style="text-align:center"><b>${nf}</b></td><td style="text-align:right"><b>${fmt(t)}</b></td></tr>`:''}</table></div>
  ${L.length?`<div class="card"><h3>Détail par facture</h3>${L.flatMap(x=>x.items).sort((a,b)=>b.p.date.localeCompare(a.p.date)).map(({f,p})=>`<div class="row tap" onclick="go('facture','${f.id}')"><div><div class="t">${esc(f.client)} · ${esc(f.num)}</div><div class="s">Passée en perte le ${dfr(p.date)} · ${esc(p.motif||'')}</div></div><b style="color:var(--warn)">${fmt(p.montant)}</b></div>`).join('')}
  <div class="muted" style="margin-top:6px">Pour annuler un passage en perte (le client finit par payer), ouvrez la facture puis « Annuler ».</div></div>`:''}`};
