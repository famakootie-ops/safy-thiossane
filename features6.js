// ---------- Créances passées en perte (SYSCOHADA 6511 / 4111) ----------
PC['6511']='Pertes sur créances clients';
function perteFacture(fid,motif,date){const f=S.factures.find(x=>x.id===fid);const m=fReste(f);if(m<=0)return 0;f.pertes=f.pertes||[];f.pertes.push({date:date||today(),montant:m,motif:motif||'Créance irrécouvrable'});return m}
function doPerte(fid,btn){if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer : passer '+fmt(fReste(S.factures.find(x=>x.id===fid)))+' en perte';return}
  const motif=(document.getElementById('pfM')||{}).value;const date=(document.getElementById('pfD')||{}).value;const m=perteFacture(fid,motif,date);save();toast('Créance de '+fmt(m)+' passée en perte');go('facture',fid)}
function annulPerte(fid,i,btn){if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer ?';return}const f=S.factures.find(x=>x.id===fid);f.pertes.splice(i,1);save();toast('Passage en perte annulé');go('facture',fid)}
function pertesClient(key,btn){const fs=impayees(key);const tot=fs.reduce((s,f)=>s+fReste(f),0);if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer : '+fs.length+' facture'+(fs.length>1?'s':'')+' · '+fmt(tot)+' en perte';return}
  const motif=(document.getElementById('pcM'+key.replace(/\W/g,''))||{}).value;fs.forEach(f=>perteFacture(f.id,motif,today()));save();toast(fmt(tot)+' passés en perte');render()}
const _vFactPerte=V.facture;
V.facture=(id)=>{let h=_vFactPerte(id);const f=S.factures.find(x=>x.id===id);if(!f||isT())return h;const pt=f.pertes||[];const reste=fReste(f);
  if(fStat(f)==='Perte')h=h.replace('✗ Non payée : '+fmt(0)+' à encaisser','Créance passée en perte : '+fmt(fPerte(f)));
  const card=(pt.length?`<div class="card"><h3>Passée en perte</h3>${pt.map((p,i)=>`<div class="row"><div><div class="t">${esc(p.motif||'')}</div><div class="s">${dfr(p.date)} · compte 6511</div></div><span><b style="color:var(--warn)">${fmt(p.montant)}</b>${canManage()?` <button class="btn ghost sm" onclick="annulPerte('${f.id}',${i},this)">Annuler</button>`:''}</span></div>`).join('')}</div>`:'')+
    (reste&&canManage()?`<details class="card"><summary style="cursor:pointer;font-weight:700">Passer la créance en perte (${fmt(reste)})</summary><div class="muted" style="margin:8px 0">À utiliser quand le client ne paiera pas. L'écriture 6511 Pertes sur créances clients / 4111 Clients est créée. Annulable.</div>
    <label>Motif</label><input id="pfM" value="Créance irrécouvrable"><label>Date</label><input id="pfD" type="date" value="${today()}"><button class="btn sec" onclick="doPerte('${f.id}',this)">Passer en perte</button></details>`:'');
  const k=h.indexOf('<button class="btn" onclick="downloadPdf(');return k>=0?h.slice(0,k)+card+h.slice(k):h+card};
const _ecrPerte=ecritures;
ecritures=function(){const E=_ecrPerte();S.factures.forEach(f=>(f.pertes||[]).forEach(p=>{const m=Math.round(+p.montant||0);if(m)E.push({date:p.date,j:'OD',piece:f.num,lib:'Créance passée en perte '+f.client+(p.motif?' ('+p.motif+')':''),lignes:[{cpt:'6511',d:m,c:0},{cpt:'4111',d:0,c:m}]})}));
  return E.sort((a,b)=>a.date.localeCompare(b.date)||JORD[a.j]-JORD[b.j])};
// Recouvrement : bouton « tout passer en perte » par client
const _vReco=V.recouvrement;
V.recouvrement=()=>{let h=_vReco();recoList().forEach(x=>{const id=x.key.replace(/\W/g,'');const anchor=`<!--rk:${x.key}-->`;h=h.replace(anchor,`<details style="margin-top:6px"><summary style="cursor:pointer;color:var(--muted)">Passer ses créances en perte</summary><label>Motif</label><input id="pcM${id}" value="Créance irrécouvrable"><button class="btn ghost sm" onclick="pertesClient('${x.key}',this)">Passer ${fmt(x.du)} en perte</button></details>`)});return h};

// ---------- Fusion de clients ----------
GROUP.fusion='plus';
let FU={sel:[],q:'',ch:{},nomFact:false,ok:false};
function fuToggle(id){FU.sel=FU.sel.includes(id)?FU.sel.filter(x=>x!==id):[...FU.sel,id];FU.ch={};FU.ok=false;render()}
function fuFacts(){const cs=FU.sel.map(id=>S.clients.find(c=>c.id===id)).filter(Boolean);const noms=cs.map(c=>nrm(c.nom));
  return S.factures.filter(f=>FU.sel.includes(f.clientId)||(!f.clientId&&noms.includes(nrm(f.client))))}
function fuDoublons(){const fs=fuFacts();const sameNum=[],sameAmt=[];
  for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){const a=fs[i],b=fs[j];
    if(String(a.num).trim()===String(b.num).trim())sameNum.push([a,b]);else if(a.date===b.date&&Math.round(a.total)===Math.round(b.total))sameAmt.push([a,b])}
  return {sameNum,sameAmt}}
function fuOpts(k){const cs=FU.sel.map(id=>S.clients.find(c=>c.id===id)).filter(Boolean);return [...new Set(cs.map(c=>String(c[k]||'').trim()).filter(Boolean))]}
V.fusion=()=>{if(!canManage())return V.plus();const q=nrm(FU.q);
  const list=S.clients.filter(c=>FU.sel.includes(c.id)||!q||nrm(c.nom).includes(q)||String(c.tel||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'§')).sort((a,b)=>(FU.sel.includes(b.id)-FU.sel.includes(a.id))||a.nom.localeCompare(b.nom)).slice(0,60);
  const nf=id=>S.factures.filter(f=>f.clientId===id).length;
  let step='';
  if(FU.sel.length>=2){const D2=fuDoublons();const fs=fuFacts();const fields=[['nom','Nom'],['tel','Téléphone'],['email','E-mail'],['adresse','Adresse']];
    fields.forEach(([k])=>{const o=fuOpts(k);if(FU.ch[k]===undefined)FU.ch[k]=o[0]||''});
    const dl=(a,b)=>`<div class="row"><div><div class="t">${esc(a.num)} · ${esc(a.client)}</div><div class="s">${dfr(a.date)} · ${fmt(a.total)} · payé ${fmt(fPaid(a))}</div></div><button class="btn ghost sm" onclick="go('facture','${a.id}')">Voir</button></div>
      <div class="row"><div><div class="t">${esc(b.num)} · ${esc(b.client)}</div><div class="s">${dfr(b.date)} · ${fmt(b.total)} · payé ${fmt(fPaid(b))}</div></div><button class="btn ghost sm" onclick="go('facture','${b.id}')">Voir</button></div>`;
    step=`<div class="card"><h3>2. Choisir les informations à garder</h3>${fields.map(([k,l])=>{const o=fuOpts(k);return o.length>1?`<label>${l}</label><div class="chips">${o.map(v=>`<button class="chip ${FU.ch[k]===v?'on':''}" onclick='FU.ch["${k}"]=${JSON.stringify(v).replace(/'/g,"&#39;")};render()'>${esc(v)}</button>`).join('')}</div>`:o.length?`<div class="row"><span>${l}</span><b>${esc(o[0])}</b></div>`:''}).join('')}
      <div class="muted" style="margin-top:8px">Les mesures sont réunies (en cas de doublon, celles du client gardé pour le nom l'emportent). ${fs.length} facture${fs.length>1?'s':''} et ${S.commandes.filter(c=>FU.sel.includes(c.clientId)).length} commande(s) iront dans un seul dossier.</div>
      <label style="display:flex;gap:10px;align-items:center;color:var(--ink);margin-top:8px"><input type="checkbox" ${FU.nomFact?'checked':''} onchange="FU.nomFact=this.checked" style="width:22px;height:22px"> Mettre aussi ce nom sur les anciennes factures</label></div>
    <div class="card"><h3>3. Vérification des doublons de factures</h3>
      ${D2.sameNum.length?`<div class="hint" style="background:var(--warnbg);color:var(--warn);font-weight:700">${D2.sameNum.length} facture(s) avec le même numéro : supprimez ou corrigez le doublon avant de fusionner.</div>${D2.sameNum.map(([a,b])=>dl(a,b)).join('')}`:''}
      ${D2.sameAmt.length?`<div class="hint" style="background:#fbf0d9;color:#8a5b00;font-weight:700">${D2.sameAmt.length} paire(s) de factures du même jour et du même montant : vérifiez qu'il ne s'agit pas de la même facture saisie deux fois.</div>${D2.sameAmt.map(([a,b])=>dl(a,b)).join('')}
        <label style="display:flex;gap:10px;align-items:center;color:var(--ink);margin-top:8px"><input type="checkbox" ${FU.ok?'checked':''} onchange="FU.ok=this.checked;render()" style="width:22px;height:22px"> J'ai vérifié : ce sont bien des factures différentes</label>`:''}
      ${!D2.sameNum.length&&!D2.sameAmt.length?'<div class="hint" style="background:var(--okbg);color:var(--ok);font-weight:700">Aucun doublon de facture détecté.</div>':''}</div>
    ${D2.sameNum.length||(D2.sameAmt.length&&!FU.ok)?'<button class="btn" disabled style="opacity:.5">Fusionner (vérification à terminer)</button>':`<button class="btn ok" onclick="doFusion(this)">Fusionner ${FU.sel.length} clients en un seul dossier</button>`}`}
  return `${back('clients')}<h2>Fusionner des clients</h2><div class="muted" style="margin:-8px 0 12px">Pour réunir les fiches d'une même personne (ex. « NDASH » et « NDEYE ASTOU »).</div>
  <div class="card"><h3>1. Sélectionner les fiches à réunir ${FU.sel.length?`<span class="tag">${FU.sel.length} choisie${FU.sel.length>1?'s':''}</span>`:''}</h3>
  <input placeholder="Rechercher un nom ou un numéro" value="${esc(FU.q)}" oninput="FU.q=this.value;clearTimeout(window._fq);window._fq=setTimeout(()=>{render();const i=document.querySelector('#app input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)"><div style="height:6px"></div>
  ${list.map(c=>`<label class="row" style="cursor:pointer"><div style="display:flex;gap:10px;align-items:center"><input type="checkbox" ${FU.sel.includes(c.id)?'checked':''} onchange="fuToggle('${c.id}')" style="width:22px;height:22px"><div><div class="t">${esc(c.nom)}</div><div class="s">${esc(c.tel||'Sans numéro')} · ${nf(c.id)} facture(s)</div></div></div></label>`).join('')}</div>
  ${FU.sel.length===1?'<div class="muted">Sélectionnez au moins une autre fiche.</div>':''}${step}`};
function doFusion(btn){const D2=fuDoublons();if(D2.sameNum.length||(D2.sameAmt.length&&!FU.ok))return;
  const cs=FU.sel.map(id=>S.clients.find(c=>c.id===id)).filter(Boolean);if(cs.length<2)return;
  const main=cs.find(c=>String(c.nom).trim()===FU.ch.nom)||cs[0];
  if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='Confirmer la fusion sous le nom « '+FU.ch.nom+' »';return}
  const fs=fuFacts();const others=cs.filter(c=>c!==main);const oids=others.map(c=>c.id);
  const mes={};[...others,main].forEach(c=>Object.entries(c.mesures||{}).forEach(([k,v])=>{if(v!==''&&v!=null)mes[k]=v}));
  main.nom=FU.ch.nom||main.nom;main.tel=FU.ch.tel??main.tel;main.email=FU.ch.email??main.email;main.adresse=FU.ch.adresse??main.adresse;main.mesures=mes;
  main.notes=[main.notes,...others.map(c=>c.notes)].filter(Boolean).join(' / ');{const ds=cs.map(c=>mesDate(c)).filter(Boolean).sort();if(ds.length){main.mesDate=ds.pop();main.maj=main.mesDate}}
  fs.forEach(f=>{f.clientId=main.id;if(FU.nomFact)f.client=main.nom;if(main.tel&&!f.tel)f.tel=main.tel});
  S.commandes.forEach(c=>{if(oids.includes(c.clientId)||c.clientId===main.id){c.clientId=main.id;c.client=main.nom;if(main.tel)c.tel=main.tel}});
  (S.credits||[]).forEach(x=>{if(oids.includes(x.key)||oids.includes(x.clientId)){x.key=main.id;x.clientId=main.id;x.client=main.nom}});
  if(S.relances){const d=[main.id,...oids].map(i=>S.relances[i]).filter(Boolean).sort().pop();oids.forEach(i=>delete S.relances[i]);if(d)S.relances[main.id]=d}
  S.clients=S.clients.filter(c=>!oids.includes(c.id));save();toast(cs.length+' fiches réunies : '+main.nom);FU={sel:[],q:'',ch:{},nomFact:false,ok:false};go('client',main.id)}
const _vClientsFu=V.clients;
V.clients=(q)=>{const h=_vClientsFu(q);if(isT()||!canManage())return h;
  const byTel={};S.clients.forEach(c=>{const t=String(c.tel||'').replace(/\D/g,'').slice(-9);if(t.length>=9)(byTel[t]=byTel[t]||[]).push(c)});const sug=Object.values(byTel).filter(a=>a.length>1);
  const card=`<div class="card"><button class="btn sec" onclick="FU={sel:[],q:'',ch:{},nomFact:false,ok:false};go('fusion')">Fusionner des clients (doublons)</button>${sug.length?`<div class="muted" style="margin-top:8px">Fiches avec le même numéro :</div>${sug.map(a=>`<div class="row tap" onclick='FU={sel:${JSON.stringify(a.map(c=>c.id))},q:"",ch:{},nomFact:false,ok:false};go("fusion")'><div><div class="t">${a.map(c=>esc(c.nom)).join(' + ')}</div><div class="s">${esc(a[0].tel)}</div></div><b>›</b></div>`).join('')}`:''}</div>`;
  const i=h.indexOf('<div class="card">');return i>=0?h.slice(0,i)+card+h.slice(i):h+card};
