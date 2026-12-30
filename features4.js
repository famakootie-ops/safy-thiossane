// ---------- Règlement de plusieurs factures + avoir (reliquat en faveur du client) ----------
// S.credits : mouvements d'avoir client. montant > 0 = surplus reçu (trop-perçu) ; montant < 0 = remboursement au client.
// L'utilisation d'un avoir sur une facture = un paiement de la facture avec le moyen « Avoir client » (écriture 4191 -> 4111).
GROUP.reglement='factures';
const AVOIR='Avoir client';
TRESO[AVOIR]='4191';
const nrm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
function cKey(o){return o.clientId||('n:'+nrm(o.client))}
function cliRef(key){if(key.startsWith('n:'))return {id:null,nom:(S.factures.find(f=>cKey(f)===key)||{}).client||'Client'};const c=S.clients.find(x=>x.id===key);return c?{id:c.id,nom:c.nom,tel:c.tel}:{id:key,nom:'Client'}}
function cliFactures(key){return S.factures.filter(f=>cKey(f)===key||(!key.startsWith('n:')&&!f.clientId&&nrm(f.client)===nrm((S.clients.find(x=>x.id===key)||{}).nom)))}
function avoirSolde(key){S.credits=S.credits||[];const plus=S.credits.filter(x=>x.key===key).reduce((s,x)=>s+(+x.montant||0),0);
  const used=cliFactures(key).reduce((s,f)=>s+(f.paiements||[]).filter(p=>p.mode===AVOIR).reduce((x,p)=>x+(+p.montant||0),0),0);return Math.max(Math.round(plus-used),0)}
function impayees(key){return cliFactures(key).filter(f=>fReste(f)>0).sort((a,b)=>a.date.localeCompare(b.date)||String(a.num).localeCompare(String(b.num)))}
function addAvoir(key,montant,date,mode,lib,reg){S.credits=S.credits||[];const r=cliRef(key);S.credits.push({id:uid(),key,clientId:r.id,client:r.nom,date,montant,mode,lib,reg:reg||''})}

// ----- Écran « Encaisser un paiement » pour un client (plusieurs factures) -----
function initReg(key,fid){const fs=impayees(key);D={key,montant:'',mode:MODES[0],date:today(),useAv:avoirSolde(key)>0,sel:{},man:{}};fs.forEach(f=>D.sel[f.id]=!fid||f.id===fid)}
function openReglement(key,fid){initReg(key,fid);go('reglement',key)}
function regPlan(){const fs=impayees(D.key).filter(f=>D.sel[f.id]);const av=D.useAv?avoirSolde(D.key):0;const cash=Math.max(+D.montant||0,0);
  let resteAv=av,resteCash=cash;const plan=[];
  fs.forEach(f=>{let due=fReste(f);if(D.man[f.id]!==undefined&&D.man[f.id]!=='')due=Math.min(due,Math.max(+D.man[f.id]||0,0));
    const a=Math.min(resteAv,due);resteAv-=a;const c=Math.min(resteCash,due-a);resteCash-=c;plan.push({f,av:a,cash:c,reste:fReste(f)-a-c})});
  return {plan,cash,av,avUsed:av-resteAv,surplus:resteCash}}
function regSum(){const e=document.getElementById('regsum');if(!e)return;const p=regPlan();
  p.plan.forEach(x=>{const el=document.getElementById('ra'+x.f.id);if(el)el.textContent=(x.av||x.cash)?'Payé : '+fmt(x.av+x.cash)+(x.reste?' · reste '+fmt(x.reste):' · soldée'):'Non réglée'});
  const imput=p.plan.reduce((s,x)=>s+x.av+x.cash,0);
  e.innerHTML=`<div class="row"><span>Argent reçu</span><b>${fmt(p.cash)}</b></div>${p.avUsed?`<div class="row"><span>Avoir utilisé</span><b>${fmt(p.avUsed)}</b></div>`:''}
  <div class="row"><span>Imputé sur les factures</span><b>${fmt(imput)}</b></div>
  ${p.surplus?`<div class="row"><span><b>Reliquat en faveur du client (avoir)</b></span><b style="color:var(--ok)">${fmt(p.surplus)}</b></div>`:''}`}
function regSet(k,v){D[k]=v;regSum()}
function regSel(id,v){D.sel[id]=v;regSum()}
function regMan(id,v){D.man[id]=v;regSum()}
V.reglement=(key)=>{if(!D||D.key!==key)initReg(key);const r=cliRef(key);const fs=impayees(key);const av=avoirSolde(key);const tot=fs.reduce((s,f)=>s+fReste(f),0);
  return `${back(r.id?'client':'factures',r.id||undefined)}<h2>Encaisser un paiement</h2><div class="muted" style="margin:-8px 0 12px">${esc(r.nom)} · ${fs.length} facture${fs.length>1?'s':''} à régler · total dû ${fmt(tot)}${av?` · avoir disponible ${fmt(av)}`:''}</div>
  <div class="card"><div class="grid2"><div><label>Montant reçu</label><input type="number" inputmode="numeric" value="${D.montant}" placeholder="0" oninput="regSet('montant',this.value)"></div>
  <div><label>Moyen</label><select onchange="regSet('mode',this.value)">${MODES.map(m=>`<option ${m===D.mode?'selected':''}>${m}</option>`).join('')}</select></div>
  <div style="grid-column:1/-1"><label>Date du paiement</label><input type="date" value="${D.date}" onchange="regSet('date',this.value)"></div></div>
  ${av?`<label style="display:flex;gap:10px;align-items:center;color:var(--ink);margin-top:8px"><input type="checkbox" ${D.useAv?'checked':''} onchange="regSet('useAv',this.checked)" style="width:22px;height:22px"> Utiliser l'avoir du client (${fmt(av)})</label>`:''}</div>
  <div class="card"><h3>Factures à régler</h3><div class="muted" style="margin-bottom:6px">Le paiement est réparti de la plus ancienne à la plus récente. Décochez une facture pour l'exclure, ou indiquez un montant précis.</div>
  ${fs.map(f=>`<div class="row" style="align-items:flex-start"><label style="display:flex;gap:10px;align-items:flex-start;color:var(--ink);flex:1"><input type="checkbox" ${D.sel[f.id]?'checked':''} onchange="regSel('${f.id}',this.checked)" style="width:22px;height:22px;margin-top:2px">
    <div><div class="t">${esc(f.num)} · ${dfr(f.date)}</div><div class="s">Reste ${fmt(fReste(f))} sur ${fmt(f.total)}</div><div class="s" id="ra${f.id}" style="color:var(--ok)"></div></div></label>
    <input type="number" inputmode="numeric" placeholder="Auto" value="${D.man[f.id]??''}" oninput="regMan('${f.id}',this.value)" style="width:110px"></div>`).join('')||'<p class="muted">Aucune facture à régler : tout le montant ira en avoir.</p>'}</div>
  <div class="sum" id="regsum"></div><button class="btn ok" onclick="saveReglement()">Enregistrer le paiement</button>`};
function saveReglement(){const p=regPlan();if(!p.cash&&!p.avUsed){toast('Indiquez le montant reçu');return}
  const reg='REG-'+uid();
  p.plan.forEach(x=>{x.f.paiements=x.f.paiements||[];if(x.av)x.f.paiements.push({date:D.date,montant:x.av,mode:AVOIR,reg});if(x.cash)x.f.paiements.push({date:D.date,montant:x.cash,mode:D.mode,reg})});
  if(p.surplus>0)addAvoir(D.key,p.surplus,D.date,D.mode,'Trop-perçu (reliquat en faveur du client)',reg);
  const n=p.plan.filter(x=>x.av||x.cash).length;const key=D.key;const r=cliRef(key);save();
  toast(`Paiement enregistré : ${n} facture${n>1?'s':''}${p.surplus?' · avoir '+fmt(p.surplus):''}`);D={};r.id?go('client',r.id):go('factures')}

// ----- Remboursement d'un avoir et suppression d'un mouvement -----
function rembAvoir(key){const av=avoirSolde(key);const m=+document.getElementById('rbM').value||0;if(m<=0||m>av){toast('Montant entre 1 et '+fmt(av));return}
  addAvoir(key,-m,document.getElementById('rbD').value||today(),document.getElementById('rbMode').value,'Remboursement au client');save();toast('Remboursement enregistré');render()}
function delAvoir(id,btn){if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer ?';return}S.credits=S.credits.filter(x=>x.id!==id);save();toast('Mouvement supprimé');render()}
function avoirCard(key){S.credits=S.credits||[];const av=avoirSolde(key);const mv=S.credits.filter(x=>x.key===key);const used=[];cliFactures(key).forEach(f=>(f.paiements||[]).forEach(p=>{if(p.mode===AVOIR)used.push({date:p.date,montant:-p.montant,lib:'Utilisé sur la facture '+f.num})}));
  if(!av&&!mv.length&&!used.length)return '';
  const rows=[...mv.map(x=>({...x,del:true})),...used].sort((a,b)=>b.date.localeCompare(a.date));
  return `<div class="card"><h3>Avoir du client <span class="tag ${av?'ok':''}">${fmt(av)}</span></h3><div class="muted" style="margin-bottom:6px">Argent versé en trop, gardé en faveur du client. Il s'utilise sur une prochaine facture ou se rembourse.</div>
  ${rows.map(x=>`<div class="row"><div><div class="t">${esc(x.lib||'')}</div><div class="s">${dfr(x.date)}${x.mode?' · '+esc(x.mode):''}</div></div><span><b style="color:${x.montant<0?'var(--warn)':'var(--ok)'}">${x.montant<0?'- ':'+ '}${fmt(Math.abs(x.montant))}</b>${x.del?` <button class="btn ghost sm" onclick="delAvoir('${x.id}',this)">✕</button>`:''}</span></div>`).join('')}
  ${av?`<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">Rembourser l'avoir au client</summary><div class="grid2" style="margin-top:8px"><div><label>Montant</label><input id="rbM" type="number" inputmode="numeric" value="${av}"></div>
  <div><label>Moyen</label><select id="rbMode">${MODES.map(m=>`<option>${m}</option>`).join('')}</select></div><div style="grid-column:1/-1"><label>Date</label><input id="rbD" type="date" value="${today()}"></div></div>
  <button class="btn sec" onclick="rembAvoir('${key}')">Enregistrer le remboursement</button></details>`:''}</div>`}

// ----- Fiche client : bouton « Encaisser un paiement » + avoir -----
const _vClientAv=V.client;
V.client=(id)=>{let h=_vClientAv(id);const c=S.clients.find(x=>x.id===id);if(!c||isT())return h;const key=id;const fs=impayees(key);const av=avoirSolde(key);
  const card=`<div class="card"><h3>Paiements${av?` <span class="tag ok">Avoir ${fmt(av)}</span>`:''}</h3><div class="muted" style="margin-bottom:8px">${fs.length?`${fs.length} facture${fs.length>1?'s':''} à régler · ${fmt(fs.reduce((s,f)=>s+fReste(f),0))}`:'Aucune facture à régler.'} Un seul paiement peut régler plusieurs factures ; le surplus devient un avoir.</div>
  <button class="btn ok" onclick="openReglement('${key}')">Encaisser un paiement</button></div>${avoirCard(key)}`;
  const i=h.indexOf('<div class="card"><h3>📄 Factures');return i>=0?h.slice(0,i)+card+h.slice(i):h+card};

// ----- Facture : paiement supérieur au reste, utilisation de l'avoir, plusieurs factures -----
const _vFactAv=V.facture;
V.facture=(id)=>{let h=_vFactAv(id);const f=S.factures.find(x=>x.id===id);if(!f||isT())return h;const key=cKey(f);const av=avoirSolde(key);const others=impayees(key).filter(x=>x.id!==f.id);const reste=fReste(f);
  const extra=(reste&&av?`<div class="card"><h3>Avoir disponible : ${fmt(av)}</h3><button class="btn sec" onclick="useAvoir('${f.id}')">Utiliser l'avoir sur cette facture (${fmt(Math.min(av,reste))})</button></div>`:'')+
    (others.length||reste?`<div class="card"><div class="muted" style="margin-bottom:6px">${others.length?`Ce client a ${others.length} autre${others.length>1?'s':''} facture${others.length>1?'s':''} à régler (${fmt(others.reduce((s,x)=>s+fReste(x),0))}).`:'Un montant supérieur au reste sera gardé en avoir pour le client.'}</div>
    <button class="btn sec" onclick="openReglement('${key}'${others.length?'':`,'${f.id}'`})">${others.length?'Payer plusieurs factures de ce client':'Encaisser avec reliquat (avoir)'}</button></div>`:'')+
    (!reste&&av?`<div class="card"><h3>Avoir du client : ${fmt(av)}</h3><div class="muted">Il sera proposé sur sa prochaine facture.</div></div>`:'');
  const k=h.indexOf('<button class="btn" onclick="downloadPdf(');return k>=0?h.slice(0,k)+extra+h.slice(k):h+extra};
function useAvoir(fid){const f=S.factures.find(x=>x.id===fid);const m=Math.min(avoirSolde(cKey(f)),fReste(f));if(m<=0)return;f.paiements=f.paiements||[];f.paiements.push({date:today(),montant:m,mode:AVOIR});save();toast('Avoir utilisé : '+fmt(m));go('facture',fid)}
addPaiement=function(fid){const f=S.factures.find(x=>x.id===fid);const p=readPay('ap');if(!p.length){toast('Montant ?');return}const reste=fReste(f);
  if(p[0].montant>reste+0.5){const sur=Math.round(p[0].montant-reste);const b=document.querySelector('[onclick^="addPaiement"]');
    if(b&&!b.dataset.c){b.dataset.c=1;b.textContent='Confirmer : '+fmt(reste)+' sur la facture + avoir de '+fmt(sur);return}
    const reg='REG-'+uid();if(reste>0)f.paiements.push({...p[0],montant:reste,reg});addAvoir(cKey(f),sur,p[0].date,p[0].mode,'Trop-perçu sur la facture '+f.num,reg);save();toast('Facture soldée · avoir de '+fmt(sur));go('facture',fid);return}
  f.paiements.push(p[0]);save();toast(fStat(f)==='Payée'?'Facture soldée':'Paiement enregistré');go('facture',fid)};

// ----- Comptabilité : trop-perçus (4191) et remboursements -----
const _ecrAv=ecritures;
ecritures=function(){const E=_ecrAv();const R=Math.round;
  (S.credits||[]).forEach(x=>{const m=R(Math.abs(+x.montant||0));if(!m)return;const t=TRESO[x.mode]||'571';
    E.push(x.montant>0?{date:x.date,j:'TR',piece:x.reg||'AVOIR',lib:'Trop-perçu '+x.client+' ('+x.mode+')',lignes:[{cpt:t,d:m,c:0},{cpt:'4191',d:0,c:m}]}
                      :{date:x.date,j:'TR',piece:'AVOIR',lib:'Remboursement avoir '+x.client+' ('+x.mode+')',lignes:[{cpt:'4191',d:m,c:0},{cpt:t,d:0,c:m}]})});
  return E.sort((a,b)=>a.date.localeCompare(b.date)||JORD[a.j]-JORD[b.j])};

// ----- Accueil : l'argent encaissé compte les trop-perçus, pas l'utilisation d'un avoir -----
function encMois(m){return S.factures.reduce((s,f)=>s+(f.paiements||[]).filter(p=>p.date.slice(0,7)===m&&p.mode!==AVOIR).reduce((x,p)=>x+p.montant,0),0)
  +S.commandes.reduce((s,c)=>s+c.avances.filter(a=>a.date.slice(0,7)===m).reduce((x,a)=>x+a.montant,0),0)
  +(S.credits||[]).filter(x=>x.montant>0&&x.date.slice(0,7)===m).reduce((s,x)=>s+x.montant,0)}

const _renderR=render;render=function(){_renderR();if(view==='reglement')regSum()};
