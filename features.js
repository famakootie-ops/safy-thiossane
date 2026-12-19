// ===================== Nouvelles fonctions (site en ligne) =====================

// ---------- Recherche de client (liste déroulante qui filtre en tapant) ----------
let _cp=[];
function clientPick(id,val,fn){return `<div class="cpick"><input id="${id}" value="${esc(val)}" autocomplete="off" placeholder="Rechercher par nom ou téléphone…"
  onfocus="cpList('${id}','${fn}')" oninput="${fn}(this.value);cpList('${id}','${fn}')" onblur="setTimeout(()=>{const l=document.getElementById('${id}L');if(l)l.innerHTML=''},200)">
  <div id="${id}L" class="cplist"></div></div>`}
function cpList(id,fn){const i=document.getElementById(id),L=document.getElementById(id+'L');if(!i||!L)return;
  const q=i.value.trim().toLowerCase(),qd=q.replace(/\D/g,'');
  _cp=S.clients.filter(c=>!q||c.nom.toLowerCase().includes(q)||(qd.length>=3&&String(c.tel||'').replace(/\D/g,'').includes(qd))).sort((a,b)=>a.nom.localeCompare(b.nom)).slice(0,8);
  if(_cp.length===1&&_cp[0].nom.toLowerCase()===q){L.innerHTML='';return}
  L.innerHTML=_cp.map((c,k)=>{const n=S.factures.filter(f=>f.clientId===c.id).length;return `<div class="cpi" onmousedown="event.preventDefault();cpSel('${id}','${fn}',${k})"><b>${esc(c.nom)}</b><span>${[c.tel?esc(c.tel):'',n?n+' facture'+(n>1?'s':''):''].filter(Boolean).join(' · ')||'&nbsp;'}</span></div>`}).join('')
    +(q&&!S.clients.some(c=>c.nom.toLowerCase()===q)?`<div class="cpi new" onmousedown="event.preventDefault();document.getElementById('${id}L').innerHTML=''"><b>+ Nouveau client : ${esc(i.value.trim())}</b><span>sa fiche sera créée à l'enregistrement</span></div>`:'')}
function cpSel(id,fn,k){const c=_cp[k];if(!c)return;const i=document.getElementById(id);i.value=c.nom;window[fn](c.nom);document.getElementById(id+'L').innerHTML='';i.blur()}

// ---------- Factures : filtres par année, mois et jour ----------
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
let FP={y:'',m:'',d:''};
function factPer(f){if(FP.d)return f.date===FP.d;if(FP.y&&!f.date.startsWith(FP.y))return false;if(FP.m&&f.date.slice(5,7)!==FP.m)return false;return true}
function perLabel(){if(FP.d)return 'le '+dfr(FP.d);if(FP.y&&FP.m)return MOIS[+FP.m-1]+' '+FP.y;if(FP.y)return 'en '+FP.y;if(FP.m)return 'en '+MOIS[+FP.m-1]+' (toutes années)';return ''}
V.factures=(p)=>{const [fl,q]=(p||'Toutes|').split('|');const s=(q||'').toLowerCase();const P=`'${fl}|${esc(q||'')}'`;
  const years=[...new Set(S.factures.map(f=>f.date.slice(0,4)))].sort().reverse();
  const all=S.factures.filter(factPer);const tf=all.reduce((x,f)=>x+f.total,0),tp=all.reduce((x,f)=>x+fPaid(f),0),tr=all.reduce((x,f)=>x+fReste(f),0);
  const cnt=k=>all.filter(f=>fStat(f)===k).length;
  let list=all.filter(f=>(fl==='Toutes'||fStat(f)===fl)&&(!s||f.client.toLowerCase().includes(s)||String(f.num).toLowerCase().includes(s)));
  list=[...list].sort((a,b)=>b.date.localeCompare(a.date)||String(b.num).localeCompare(String(a.num)));
  const lb=perLabel();
  return `<h2>📄 Factures</h2>
  <div class="card fper"><div class="grid3"><div><label>Année</label><select onchange="FP.y=this.value;FP.d='';go('factures',${P})"><option value="">Toutes</option>${years.map(y=>`<option ${FP.y===y?'selected':''}>${y}</option>`).join('')}</select></div>
  <div><label>Mois</label><select onchange="FP.m=this.value;FP.d='';go('factures',${P})"><option value="">Tous</option>${MOIS.map((m,i)=>{const v=String(i+1).padStart(2,'0');return `<option value="${v}" ${FP.m===v?'selected':''}>${m}</option>`}).join('')}</select></div>
  <div><label>Jour</label><input type="date" value="${FP.d}" onchange="FP.d=this.value;if(this.value){FP.y='';FP.m=''}go('factures',${P})"></div></div>
  <div class="chips" style="margin-top:10px"><button class="chip" onclick="FP={y:'',m:'',d:today()};go('factures',${P})">Aujourd'hui</button><button class="chip" onclick="FP={y:today().slice(0,4),m:today().slice(5,7),d:''};go('factures',${P})">Ce mois</button><button class="chip" onclick="FP={y:today().slice(0,4),m:'',d:''};go('factures',${P})">Cette année</button>${lb?`<button class="chip" onclick="FP={y:'',m:'',d:''};go('factures',${P})">✕ Tout afficher</button>`:''}</div></div>
  <div class="kpis"><div class="kpi"><small>Facturé ${lb||'(total)'}</small><b>${fmt(tf)}</b></div><div class="kpi"><small>Encaissé sur ces factures</small><b style="color:var(--ok)">${fmt(tp)}</b></div>
  <div class="kpi" style="grid-column:1/-1"><small>Reste à encaisser ${lb}</small><b style="color:var(--warn)">${fmt(tr)}</b></div></div>
  <button class="btn" onclick="openFactLibre()">+ Nouvelle facture</button><div style="height:10px"></div>
  <div class="chips" style="margin-bottom:8px">${[['Toutes',all.length],['Impayée',cnt('Impayée')],['Partielle',cnt('Partielle')],['Payée',cnt('Payée')]].map(([k,n])=>`<button class="chip ${fl===k?'on':''}" onclick="go('factures','${k}|${esc(q||'')}')">${k==='Toutes'?'Toutes':k==='Partielle'?'Partielles':k+'s'} (${n})</button>`).join('')}</div>
  <input placeholder="🔍 Client ou n° de facture" value="${esc(q||'')}" onchange="go('factures','${fl}|'+this.value)"><div style="height:10px"></div>
  <div class="card">${list.map(f=>{const st=fStat(f);return `<div class="row tap" onclick="go('facture','${f.id}')"><div><div class="t">${esc(f.client)}</div><div class="s">${esc(f.num)} · ${dfr(f.date)}</div></div>
  <div style="text-align:right"><b>${fmt(f.total)}</b><br><span class="tag ${FCLS[st]}">${st==='Payée'?'Payée':st==='Partielle'?'Reste '+fmt(fReste(f)):'Non payée'}</span></div></div>`}).join('')||'<div class="empty">Aucune facture sur cette période</div>'}</div>`};

// ---------- Tenues terminées (gérante) et paie des tailleurs ----------
// S.travaux : {id,date,tailleur,type:'commande'|'boutique'|'autre',ref,lib,q,facon,paieId}
function ensureTrav(){S.travaux=S.travaux||[];S.paies=S.paies||[]}
let TSEL={},TFIL='';
const EN_COURS=['Nouvelle','Coupe','Couture'];
V.termine=()=>{ensureTrav();const td=today();
  const cmds=S.commandes.filter(c=>EN_COURS.includes(c.statut)&&(!TFIL||c.tailleur===TFIL));
  const byT={};cmds.forEach(c=>{(byT[c.tailleur||'Sans tailleur']=byT[c.tailleur||'Sans tailleur']||[]).push(c)});
  const n=Object.keys(TSEL).filter(k=>TSEL[k]).length;const jour=S.travaux.filter(t=>t.date===td);
  return `${back('accueil')}<h2>✅ Tenues terminées</h2>
  <div class="hint">Touchez les tenues que les tailleurs ont finies, puis validez en une fois. Elles passent en « Prête » et comptent dans la paie de la semaine.</div>
  <div class="chips" style="margin-bottom:10px"><button class="chip ${!TFIL?'on':''}" onclick="TFIL='';render()">Tous les tailleurs</button>${S.set.tailleurs.map(t=>`<button class="chip ${TFIL===t?'on':''}" onclick="TFIL='${esc(t)}';render()">${esc(t)}</button>`).join('')}</div>
  ${Object.keys(byT).sort().map(t=>`<div class="card"><h3>✂️ ${esc(t)} <span class="muted" style="font-weight:600">· ${byT[t].length} en cours</span></h3>
    ${byT[t].sort((a,b)=>(a.livraison||'9').localeCompare(b.livraison||'9')).map(c=>{const on=!!TSEL[c.id];const late=c.livraison&&c.livraison<td;return `<div class="tcard ${on?'on':''}" onclick="TSEL['${c.id}']=!TSEL['${c.id}'];render()">
      <div class="tbox">${on?'✔':''}</div><div style="flex:1;min-width:0"><div class="t">${esc(c.modele)}</div><div class="s">${esc(c.client)} · ${c.num}${c.livraison?` · <span style="${late?'color:var(--warn);font-weight:800':''}">pour le ${dfr(c.livraison)}</span>`:''}</div></div>
      <div style="text-align:right"><div class="s">façon</div><b>${+c.cost.mo?fmt(c.cost.mo):'—'}</b></div></div>`}).join('')}</div>`).join('')||'<div class="card empty">Aucune tenue en cours'+(TFIL?' pour '+esc(TFIL):'')+'</div>'}
  <div class="card"><h3>🛍️ Pièces boutique cousues</h3>${S.modeles.length?`<div class="grid2"><div><label>Tailleur</label><select id="tbT">${S.set.tailleurs.map(t=>`<option ${TFIL===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
    <div><label>Modèle</label><select id="tbM" onchange="const m=S.modeles.find(x=>x.id===this.value);document.getElementById('tbF').value=m&&m.costD&&+m.costD.mo||''">${S.modeles.map(m=>`<option value="${m.id}">${esc(m.nom)}</option>`).join('')}</select></div>
    <div><label>Nombre de pièces</label><input id="tbQ" type="number" inputmode="numeric" value="1" min="1"></div>
    <div><label>Façon par pièce</label><input id="tbF" type="number" inputmode="numeric" value="${(S.modeles[0].costD&&+S.modeles[0].costD.mo)||''}" placeholder="0"></div></div>
    <button class="btn sec" onclick="addTravBoutique()">+ Ajouter (stock boutique mis à jour)</button>`:'<p class="muted">Aucun modèle de collection pour l\'instant.</p>'}</div>
  <div class="card"><h3>🪡 Autre travail (retouche, ourlet…)</h3><div class="grid2"><div><label>Tailleur</label><select id="taT">${S.set.tailleurs.map(t=>`<option ${TFIL===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
    <div><label>Montant à payer</label><input id="taF" type="number" inputmode="numeric" placeholder="0"></div><div style="grid-column:1/-1"><label>Description</label><input id="taL" placeholder="ex. Retouche robe Mme Diop"></div></div>
    <button class="btn sec" onclick="addTravAutre()">+ Ajouter</button></div>
  ${jour.length?`<div class="card"><h3>📋 Enregistré aujourd'hui</h3>${jour.map(t=>`<div class="row"><div><div class="t">${esc(t.lib)}${t.q>1?' ×'+t.q:''}</div><div class="s">${esc(t.tailleur)}${t.paieId?' · payé':''}</div></div><span><b>${fmt(t.facon*t.q)}</b>${t.paieId?'':` <button class="btn ghost sm" onclick="undoTrav('${t.id}',this)">Annuler</button>`}</span></div>`).join('')}</div>`:''}
  ${n?`<div class="tbar"><button class="btn ok" onclick="validTermine()">✔ Valider ${n} tenue${n>1?'s':''} terminée${n>1?'s':''}</button></div>`:''}`};
function validTermine(){ensureTrav();const ids=Object.keys(TSEL).filter(k=>TSEL[k]);let k=0;
  ids.forEach(id=>{const c=S.commandes.find(x=>x.id===id);if(!c||!EN_COURS.includes(c.statut))return;
    c.statut='Prête';c.pretLe=today();S.travaux.push({id:uid(),date:today(),tailleur:c.tailleur||'',type:'commande',ref:c.id,lib:c.modele+' – '+c.client,q:1,facon:+c.cost.mo||0,paieId:null});k++});
  TSEL={};save();toast(k+' tenue'+(k>1?'s':'')+' prête'+(k>1?'s':'')+' ✔ Pensez à prévenir les clients');render()}
function addTravBoutique(){ensureTrav();const t=document.getElementById('tbT').value,m=S.modeles.find(x=>x.id===document.getElementById('tbM').value);const q=Math.max(1,+document.getElementById('tbQ').value||0),f=+document.getElementById('tbF').value||0;if(!m)return;
  if(m.costD&&m.costD.lignes)m.costD.lignes.forEach(l=>{const a=art(l.aid);if(a)a.qte=+(a.qte-l.q*q).toFixed(2)});
  m.stock=(+m.stock||0)+q;S.productions=S.productions||[];S.productions.push({date:today(),mid:m.id,nom:m.nom,q,cout:+m.cout||0});
  S.travaux.push({id:uid(),date:today(),tailleur:t,type:'boutique',ref:m.id,lib:m.nom,q,facon:f,paieId:null});save();toast(q+' pièce(s) ajoutée(s) en boutique ✔');render()}
function addTravAutre(){ensureTrav();const t=document.getElementById('taT').value,l=document.getElementById('taL').value.trim(),f=+document.getElementById('taF').value||0;if(!l||!f){toast('Description et montant ?');return}
  S.travaux.push({id:uid(),date:today(),tailleur:t,type:'autre',ref:null,lib:l,q:1,facon:f,paieId:null});save();toast('Travail enregistré ✔');render()}
function undoTrav(id,btn){if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer ?';return}const i=S.travaux.findIndex(t=>t.id===id);if(i<0)return;const t=S.travaux[i];
  if(t.type==='commande'){const c=S.commandes.find(x=>x.id===t.ref);if(c&&c.statut==='Prête'){c.statut='Couture';delete c.pretLe}}
  if(t.type==='boutique'){const m=S.modeles.find(x=>x.id===t.ref);if(m){m.stock=Math.max(0,(+m.stock||0)-t.q);if(m.costD&&m.costD.lignes)m.costD.lignes.forEach(l=>{const a=art(l.aid);if(a)a.qte=+(a.qte+l.q*t.q).toFixed(2)})}
    const pi=(S.productions||[]).map(p=>p.date===t.date&&p.mid===t.ref&&p.q===t.q).lastIndexOf(true);if(pi>=0)S.productions.splice(pi,1)}
  S.travaux.splice(i,1);save();toast('Annulé');render()}

// Semaines du lundi au dimanche
function lundi(d){const x=new Date(d+'T12:00:00');const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return x.toISOString().slice(0,10)}
function plusJ(d,n){const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)}
V.tailleurs=(p)=>{ensureTrav();const L=p||lundi(today()),D=plusJ(L,6);
  const tw=S.travaux.filter(t=>t.date>=L&&t.date<=D);const imp=S.travaux.filter(t=>!t.paieId&&t.date<L);
  const tot=tw.reduce((s,t)=>s+t.facon*t.q,0);
  return `${back('plus')}<h2>🧑🏾‍🔧 Paie des tailleurs</h2>
  <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><button class="btn sec sm" onclick="go('tailleurs','${plusJ(L,-7)}')">‹</button>
  <div style="text-align:center"><b>Semaine du ${dfr(L)} au ${dfr(D)}</b><div class="muted">${tw.length} travaux · ${fmt(tot)}</div></div>
  <button class="btn sec sm" onclick="go('tailleurs','${plusJ(L,7)}')" ${L>=lundi(today())?'disabled style="opacity:.4"':''}>›</button></div>
  <button class="btn sec" onclick="go('termine')">✅ Enregistrer des tenues terminées</button><div style="height:10px"></div>
  <div class="card"><h3>👥 Tailleurs de l'atelier</h3><div class="chips">${S.set.tailleurs.map((t,i)=>`<span class="chip on" style="display:inline-flex;gap:8px;align-items:center">${esc(t)}<button class="tx" onclick="delTailleur(${i},this)" aria-label="Retirer">✕</button></span>`).join('')||'<span class="muted">Aucun tailleur</span>'}</div>
  <div class="grid2" style="margin-top:10px"><input id="ntN" placeholder="Nom du nouveau tailleur" onkeydown="if(event.key==='Enter')addTailleur()"><button class="btn" style="margin:0" onclick="addTailleur()">+ Ajouter</button></div></div>
  ${imp.length?`<div class="hint">${imp.length} travail(aux) de semaines précédentes non payé(s) : ${fmt(imp.reduce((s,t)=>s+t.facon*t.q,0))}. Ils sont ajoutés ci-dessous au tailleur concerné.</div>`:''}
  ${S.set.tailleurs.map(t=>{const mine=tw.filter(x=>x.tailleur===t),old=imp.filter(x=>x.tailleur===t);const due=[...old,...mine].filter(x=>!x.paieId);const sd=due.reduce((s,x)=>s+x.facon*x.q,0);const pay=S.paies.filter(x=>x.tailleur===t&&x.semaine===L);
    if(!mine.length&&!old.length&&!pay.length)return `<div class="card"><h3>${esc(t)}</h3><p class="muted">Rien d'enregistré cette semaine.</p></div>`;
    return `<div class="card"><h3>${esc(t)} ${sd?`<span class="tag warn">À payer ${fmt(sd)}</span>`:'<span class="tag ok">Payé</span>'}</h3>
    ${[...old,...mine].map(x=>`<div class="row"><div><div class="t">${esc(x.lib)}${x.q>1?' ×'+x.q:''}</div><div class="s">${dfr(x.date)} · ${x.type==='commande'?'commande':x.type==='boutique'?'boutique':'autre'}${x.paieId?' · payé':''}</div></div>
      ${x.paieId?`<b>${fmt(x.facon*x.q)}</b>`:`<input type="number" inputmode="numeric" value="${x.facon}" style="width:110px;text-align:right" onchange="setFacon('${x.id}',this.value)" aria-label="Façon">`}</div>`).join('')}
    ${pay.map(x=>`<div class="muted">Payé le ${dfr(x.date)} : ${fmt(x.montant)} (${esc(x.mode)})</div>`).join('')}
    ${sd?`<div class="grid2" style="margin-top:10px"><select id="pm_${esc(t)}">${MODES.filter(m=>m!=='Chèque').map(m=>`<option>${m}</option>`).join('')}</select><button class="btn ok" style="margin:0" onclick="payerTailleur('${esc(t)}','${L}')">Payer ${fmt(sd)}</button></div>`:''}</div>`}).join('')}`};
function setFacon(id,v){const t=S.travaux.find(x=>x.id===id);if(!t||t.paieId)return;t.facon=+v||0;if(t.type==='commande'){const c=S.commandes.find(x=>x.id===t.ref);if(c&&c.cost)c.cost.mo=t.facon}save();render()}
function payerTailleur(t,L){ensureTrav();const D=plusJ(L,6);const due=S.travaux.filter(x=>x.tailleur===t&&!x.paieId&&x.date<=D);const m=due.reduce((s,x)=>s+x.facon*x.q,0);if(!m)return;
  const sel=document.getElementById('pm_'+t);const p={id:uid(),date:today(),tailleur:t,semaine:L,montant:m,mode:sel?sel.value:'Espèces',travaux:due.map(x=>x.id)};
  S.paies.push(p);due.forEach(x=>x.paieId=p.id);save();toast('Paie de '+t+' enregistrée : '+fmt(m)+' ✔');render()}

// Paie des tailleurs en comptabilité : 661 Rémunérations / trésorerie
PC['661']='Rémunérations directes versées au personnel (façons des tailleurs)';
const _ecritures=ecritures;
ecritures=function(){const E=_ecritures();(S.paies||[]).forEach(p=>{const m=Math.round(+p.montant||0);if(m)E.push({date:p.date,j:'TR',piece:'PAIE-'+p.semaine,lib:'Paie '+p.tailleur+' semaine du '+dfr(p.semaine)+' ('+p.mode+')',lignes:[{cpt:'661',d:m,c:0},{cpt:TRESO[p.mode]||'571',d:0,c:m}]})});
  return E.sort((a,b)=>a.date.localeCompare(b.date)||JORD[a.j]-JORD[b.j])};
GROUP.termine='accueil';
function addTailleur(){const i=document.getElementById('ntN');const n=(i.value||'').trim().toUpperCase();if(!n){toast('Nom du tailleur ?');return}
  if(S.set.tailleurs.some(t=>t.toUpperCase()===n)){toast('Ce tailleur existe déjà');return}S.set.tailleurs.push(n);save();toast(n+' ajouté ✔');render()}
function delTailleur(i,btn){const t=S.set.tailleurs[i];if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Retirer ?';return}
  S.set.tailleurs.splice(i,1);save();toast(t+' retiré de la liste (son historique est conservé)');render()}
