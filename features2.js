// ===================== Commandes multi-tenues et attribution des tailleurs =====================
// Une commande (bon) regroupe plusieurs tenues. Chaque tenue reste une fiche « commande » (statut, tailleur, tissus, façon),
// reliée au bon par c.bon / c.bonNum. Le tailleur n'est plus obligatoire : la gérante l'attribue ensuite.
const bonId=c=>c.bon||c.id;
const bonNum=c=>c.bonNum||c.num;
const bonTenues=b=>S.commandes.filter(c=>bonId(c)===b);
const sansTailleur=c=>!c.tailleur;
const _openCommande=openCommande;
openCommande=function(id,clientId){if(id)return _openCommande(id,clientId);const cl=clientId&&S.clients.find(x=>x.id===clientId);
  D={client:cl?cl.nom:'',clientId:cl?cl.id:null,tel:cl?cl.tel:'',email:cl?(cl.email||''):'',livraison:'',livMode:'Retrait',adresse:cl?cl.adresse:'',fraisLiv:0,avance:0,mode:'Wave',tenues:[newTenue()]};go('bonForm')};
function newTenue(o){return Object.assign({modele:'',qte:1,tissu:'',lignes:[],facon:'',extras:'',prix:'',manuel:false,tissuClient:false,tailleur:''},o||{})}
// ---- Calcul du prix : coût (tissu + façon + extras) + frais de l'atelier, puis marge de la commande ----
const normM=m=>String(m||'').trim().toLowerCase().replace(/\s+/g,' ');
function tCout(t){const tis=t.tissuClient?0:(+t.tissu||0);return (tis+(+t.facon||0)+(+t.extras||0))*(1+(+S.set.fg||0)/100)}
function tConseil(t){const m=Math.max(+D.marge||0,0);const c=tCout(t);return c?up500(c*(1+m/100)):0}
function tPrix(t){return t.manuel?(+t.prix||0):tConseil(t)}
function bonTotal(){return D.tenues.reduce((s,t)=>s+tPrix(t)*Math.max(1,+t.qte||1),0)+(D.livMode==='Livraison'?(+D.fraisLiv||0):0)}
function updT(i){const t=D.tenues[i];const e=document.getElementById('tc'+i),p=document.getElementById('tp'+i);if(!t)return;
  const c=tCout(t),cs=tConseil(t);if(p&&!t.manuel)p.value=cs||'';
  if(e){const pr=tPrix(t),b=pr-c;e.innerHTML=c?`Coût ${fmt(c)} · conseillé ${fmt(cs)}${pr?` · bénéfice <b style="color:${b<0?'var(--warn)':'var(--ok)'}">${fmt(b)}</b>${b<0?' ⚠️':''}`:''}`:'Saisissez tissu et façon pour calculer le prix'}bonSum()}
function bonSum(){const e=document.getElementById('bsum');if(!e)return;const n=D.tenues.reduce((s,t)=>s+Math.max(1,+t.qte||1),0),tot=bonTotal();
  const cout=D.tenues.reduce((s,t)=>s+tCout(t)*Math.max(1,+t.qte||1),0);const mr=tot?Math.round((tot-cout)/tot*100):0;
  e.innerHTML=`<div class="row"><span>${n} tenue${n>1?'s':''}</span><span class="price">${fmt(tot)}</span></div>${cout?`<div class="row"><span>Coût total</span><b>${fmt(cout)}</b></div><div class="row"><span>Bénéfice de la commande</span><b style="color:${tot-cout<0?'var(--warn)':'var(--ok)'}">${fmt(tot-cout)} (${mr} %)</b></div>`:''}<div class="row"><span>Acompte demandé (${S.set.acompte} %)</span><b>${fmt(up500(tot*S.set.acompte/100))}</b></div>`}
// Modèles types : chaque modèle enregistré est retenu avec ses coûts, et pré-remplit la tenue la fois suivante
function tarifs(){S.tarifs=S.tarifs||{};return S.tarifs}
function pickModele(i,v){const t=D.tenues[i];t.modele=v;const r=tarifs()[normM(v)];
  if(r&&!(+t.tissu)&&!(+t.facon)&&!(+t.extras)){Object.assign(t,{tissu:r.tissu||'',lignes:JSON.parse(JSON.stringify(r.lignes||[])),facon:r.facon||'',extras:r.extras||'',manuel:false});render();toast('Coûts repris du modèle type ✔')}}
function setStockT(i){const t=D.tenues[i];const a=art(document.getElementById('sa'+i).value),q=+document.getElementById('sq'+i).value||0;if(!a||!q){toast('Tissu et mètres ?');return}
  t.lignes=[{aid:a.id,q}];t.tissu=Math.round(q*a.cout);t.stockOpen=false;render()}
V.bonForm=()=>{const tl=S.set.tailleurs;if(D.marge==null)D.marge=S.set.marge;const names=[...new Set([...Object.values(tarifs()).map(r=>r.modele),...S.modeles.map(m=>m.nom)])];
  return `${back(D.addTo?'bon':'commandes',D.addTo||'')}<h2>✂️ ${D.addTo?'Ajouter des tenues':'Nouvelle commande'}</h2>
  ${D.addTo?'':`<div class="card"><h3>👤 Client</h3><label>Nom (tapez pour retrouver un client)</label>${clientPick('fcl',D.client,'pickClient')}
  <div id="clInfo" class="muted" style="margin-top:6px">${clInfo()}</div>
  <div class="grid2"><div><label>Téléphone (WhatsApp)</label><input id="ftel" type="tel" inputmode="tel" value="${esc(D.tel)}" oninput="D.tel=this.value" placeholder="77 123 45 67"></div>
  <div><label>Date promise</label><input type="date" value="${D.livraison}" oninput="D.livraison=this.value"></div></div></div>`}
  <div class="card"><h3>📊 Marge de la commande</h3><div class="chips">${[30,40,50,60,70,80,90,100].map(m=>`<button class="chip ${+D.marge===m?'on':''}" onclick="D.marge=${m};D.tenues.forEach(t=>t.manuel=false);render()">${m} %</button>`).join('')}</div>
  <div class="muted" style="margin-top:6px">Prix conseillé = (tissu + façon + extras + ${S.set.fg} % de frais d'atelier) + ${D.marge} % de marge sur ce coût, arrondi aux 500 F. Ex. : coût 10 000 F + 100 % = 20 000 F.</div></div>
  <datalist id="mtypes">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
  ${D.tenues.map((t,i)=>`<div class="card tenue"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><h3 style="margin:0">👗 Tenue ${i+1}</h3>
    <span>${D.tenues.length>1?`<button class="btn ghost sm" onclick="D.tenues.splice(${i},1);render()">Retirer</button>`:''}</span></div>
    <div class="mrow"><div><label>Modèle (avec les détails)</label><input list="mtypes" value="${esc(t.modele)}" placeholder="ex. Grand boubou bazin, col rond, broderie dorée" onchange="pickModele(${i},this.value)" oninput="D.tenues[${i}].modele=this.value"></div>
    <div><label>Nombre</label><input type="number" inputmode="numeric" min="1" value="${t.qte}" oninput="D.tenues[${i}].qte=+this.value||1;bonSum()" aria-label="Nombre de tenues de ce modèle"></div></div>
    <div class="grid3c"><div><label>Tissu</label><input id="tis${i}" type="number" inputmode="numeric" value="${t.tissuClient?'':t.tissu}" ${t.tissuClient?'disabled placeholder="client"':'placeholder="0"'} oninput="D.tenues[${i}].tissu=this.value;D.tenues[${i}].lignes=[];D.tenues[${i}].tm='';D.tenues[${i}].tpu='';updT(${i})"></div>
    <div><label>Façon</label><input type="number" inputmode="numeric" value="${t.facon}" placeholder="0" oninput="D.tenues[${i}].facon=this.value;updT(${i})"></div>
    <div><label>Extras</label><input type="number" inputmode="numeric" value="${t.extras}" placeholder="0" oninput="D.tenues[${i}].extras=this.value;updT(${i})"></div></div>
    ${t.tissuClient?'':`<div class="muted" style="margin-top:4px">${t.lignes&&t.lignes.length&&art(t.lignes[0].aid)?`🧵 ${esc(art(t.lignes[0].aid).nom)} · ${t.lignes[0].q} ${art(t.lignes[0].aid).unite} (sortira du stock à la coupe) · `:''}<a href="#" onclick="event.preventDefault();D.tenues[${i}].stockOpen=!D.tenues[${i}].stockOpen;D.tenues[${i}].mpOpen=false;render()">${t.lignes&&t.lignes.length?'changer':'depuis le stock'}</a> · <a href="#" onclick="event.preventDefault();D.tenues[${i}].mpOpen=!D.tenues[${i}].mpOpen;D.tenues[${i}].stockOpen=false;render()">mètres × prix</a>${t.tm&&t.tpu?` <span id="mpl${i}">· ${String(t.tm).replace('.',',')} m × ${fmt(t.tpu)}</span>`:`<span id="mpl${i}"></span>`}</div>
    ${t.mpOpen?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><input type="number" inputmode="decimal" step="0.5" placeholder="Mètres" value="${t.tm||''}" oninput="setMP(${i},'tm',this.value)"><input type="number" inputmode="numeric" placeholder="Prix du mètre" value="${t.tpu||''}" oninput="setMP(${i},'tpu',this.value)"></div>`:''}
    ${t.stockOpen?`<div class="grid2" style="margin-top:6px"><select id="sa${i}">${S.articles.filter(a=>a.cat==='tissu').map(a=>`<option value="${a.id}">${esc(a.nom)} · ${fmt(a.cout)}/${a.unite}</option>`).join('')}</select><input id="sq${i}" type="number" inputmode="decimal" step="0.5" placeholder="Mètres"></div><button class="btn sec sm" style="margin-top:6px" onclick="setStockT(${i})">OK</button>`:''}`}
    <div class="grid2" style="margin-top:8px"><div><div id="tc${i}" class="muted" style="font-size:14px"></div></div>
    <div><label>Prix de vente (unité)</label><input id="tp${i}" type="number" inputmode="numeric" value="${tPrix(t)||''}" style="font-weight:800;color:var(--pri)" oninput="D.tenues[${i}].prix=this.value;D.tenues[${i}].manuel=this.value!=='';updT(${i})"></div></div>
    <div class="grid2" style="margin-top:4px"><select onchange="D.tenues[${i}].tailleur=this.value"><option value="">Tailleur : à attribuer</option>${tl.map(x=>`<option value="${esc(x)}" ${t.tailleur===x?'selected':''}>${esc(x)}</option>`).join('')}</select>
    <label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:0"><input type="checkbox" style="width:22px;height:22px" ${t.tissuClient?'checked':''} onchange="D.tenues[${i}].tissuClient=this.checked;render()"> Tissu du client</label></div></div>`).join('')}
  <button class="btn sec" onclick="D.tenues.push(newTenue());render()">+ Ajouter une autre tenue</button>
  ${D.addTo?'':`<div class="card" style="margin-top:12px"><h3>🚚 Remise</h3><div class="chips">${['Retrait','Livraison'].map(m=>`<button class="chip ${D.livMode===m?'on':''}" onclick="D.livMode='${m}';render()">${m==='Retrait'?'🏠 Retrait à l\'atelier':'🚚 Livraison'}</button>`).join('')}</div>
  ${D.livMode==='Livraison'?`<div class="grid2"><div><label>Adresse</label><input value="${esc(D.adresse||'')}" oninput="D.adresse=this.value" placeholder="Quartier, repère…"></div><div><label>Frais de livraison</label><input type="number" inputmode="numeric" value="${D.fraisLiv||''}" placeholder="0" oninput="D.fraisLiv=+this.value;bonSum()"></div></div>`:''}</div>`}
  <div class="card" style="margin-top:12px"><h3>💰 Avance reçue maintenant</h3><div class="grid2"><input type="number" inputmode="numeric" placeholder="0" value="${D.avance||''}" oninput="D.avance=+this.value"><select onchange="D.mode=this.value">${MODES.map(m=>`<option ${D.mode===m?'selected':''}>${m}</option>`).join('')}</select></div>
  <div class="sum" id="bsum"></div></div>
  <button class="btn ok" onclick="saveBon()">✔ Enregistrer ${D.addTo?'les tenues':'la commande'}</button>`};
// Fabrique les fiches tenues à partir du formulaire (et retient les modèles types)
function mkTenues(ts,base){const out=[];ts.forEach(t=>{const q=Math.max(1,+t.qte||1);const prix=tPrix(t);
  tarifs()[normM(t.modele)]={modele:t.modele.trim(),tissu:t.tissuClient?(tarifs()[normM(t.modele)]||{}).tissu||'':t.tissu,lignes:t.tissuClient?[]:t.lignes||[],facon:t.facon,extras:t.extras};
  for(let k=0;k<q;k++){S.seq.cmd++;const libre=t.tissuClient||(t.lignes&&t.lignes.length)?0:(+t.tissu||0);
    const cost=Object.assign(newCost(),{lignes:t.tissuClient?[]:JSON.parse(JSON.stringify(t.lignes||[])),mo:+t.facon||0,brod:0,autres:(+t.extras||0)+libre,tissuLibre:libre,marge:+D.marge,prix,manuel:true});
    out.push(Object.assign({id:uid(),num:'C-'+String(S.seq.cmd).padStart(3,'0'),date:today(),statut:'Nouvelle',consomme:false,modele:t.modele.trim()+(q>1?` (${k+1}/${q})`:''),details:'',tissuClient:!!t.tissuClient,
      tailleur:t.tailleur||'',fraisLiv:0,cost,prix,avances:[]},base))}});return out}
function saveBon(){const ts=D.tenues.filter(t=>t.modele.trim());if(!D.client.trim()||!ts.length){toast('Client et au moins une tenue obligatoires');return}
  if(ts.some(t=>!tPrix(t))){toast('Une tenue n\'a pas de prix : saisissez tissu/main-d’œuvre ou le prix');return}
  let cl=D.clientId&&S.clients.find(x=>x.id===D.clientId);
  if(!cl){cl={id:uid(),nom:D.client.trim(),tel:D.tel,email:D.email||'',adresse:D.adresse||'',mesures:{},notes:'',maj:today()};S.clients.push(cl)}else{if(D.tel)cl.tel=D.tel;if(D.adresse)cl.adresse=D.adresse}
  S.seq.bon=(S.seq.bon||0)+1;const bid=uid(),bnum='B-'+String(S.seq.bon).padStart(3,'0');
  const made=mkTenues(ts,{client:cl.nom,clientId:cl.id,tel:D.tel,livraison:D.livraison,livMode:D.livMode,adresse:D.adresse||'',bon:bid,bonNum:bnum});
  if(D.livMode==='Livraison'&&+D.fraisLiv)made[0].fraisLiv=+D.fraisLiv;
  if(+D.avance>0)splitAvance(made,+D.avance,D.mode,today());
  S.commandes.unshift(...made);save();toast(`Commande ${bnum} enregistrée : ${made.length} tenue${made.length>1?'s':''} ✔`);go('bon',bid)}
// L'avance du client est répartie sur les tenues au prorata de leur prix (pour la règle d'acompte de chaque tenue)
function splitAvance(cs,m,mode,date){const tot=cs.reduce((s,c)=>s+totalC(c),0)||cs.length;let rest=m;
  cs.forEach((c,i)=>{const part=i===cs.length-1?rest:Math.round(m*(tot===cs.length?1:totalC(c))/tot);rest-=part;if(part>0)c.avances.push({date,montant:part,mode})})}
V.bon=(b)=>{const cs=bonTenues(b);if(!cs.length)return V.commandes();const c0=cs[0];const tot=cs.reduce((s,c)=>s+totalC(c),0),av=cs.reduce((s,c)=>s+sumAv(c),0);
  const pretes=cs.filter(c=>c.statut==='Prête'),nonLiv=cs.filter(c=>c.statut!=='Livrée');const canAssign=!isT();const need=up500(tot*S.set.acompte/100);
  return `${back('commandes')}<h2>Commande ${esc(bonNum(c0))}</h2><div class="muted" style="margin:-8px 0 12px">${esc(c0.client)} · ${cs.length} tenue${cs.length>1?'s':''} · prise le ${dfr(c0.date)}${c0.livraison?' · promise pour le '+dfr(c0.livraison):''}</div>
  <div class="card"><h3>👗 Tenues</h3>${cs.map(c=>`<div class="row"><div style="flex:1;min-width:0" class="tap" onclick="go('commande','${c.id}')"><div class="t">${esc(c.modele)}</div><div class="s">${c.num} · ${fmt(c.prix)}${c.tissuClient?' · tissu client':''}</div></div>
    <div style="text-align:right;min-width:130px"><span class="tag ${c.statut==='Prête'?'ok':c.statut==='Livrée'?'':'gold'}">${c.statut}</span>
    ${canAssign&&c.statut!=='Livrée'?`<select style="margin-top:6px;min-height:40px;font-size:16px" onchange="assignT('${c.id}',this.value)"><option value="">À attribuer</option>${S.set.tailleurs.map(t=>`<option ${c.tailleur===t?'selected':''}>${esc(t)}</option>`).join('')}</select>`:`<div class="s">${esc(c.tailleur||'à attribuer')}</div>`}</div></div>`).join('')}</div>
  ${isT()?'':`<div class="card"><h3>💰 Paiement</h3><div class="row"><span><b>Total commande</b></span><span class="price">${fmt(tot)}</span></div><div class="row"><span>Avances reçues</span><b style="color:var(--ok)">${fmt(av)}</b></div>
  <div class="row"><span>Reste</span><b style="color:var(--warn)">${fmt(Math.max(tot-av,0))}</b></div>${av<need-1?`<div class="tag warn" style="margin-top:6px">Acompte ${S.set.acompte} % : il manque ${fmt(need-av)}</div>`:''}
  ${nonLiv.length?`<div class="grid2" style="margin-top:10px"><input id="bavM" type="number" inputmode="numeric" placeholder="Montant"><select id="bavMode">${MODES.map(m=>`<option>${m}</option>`).join('')}</select></div><button class="btn sec" onclick="addAvanceBon('${b}')">+ Enregistrer une avance</button>`:''}
  ${c0.tel&&av<need-1?`<a class="btn wa" href="${waLink(c0.tel,`Bonjour ${c0.client}, merci pour votre commande ${bonNum(c0)} chez ${S.set.nom} (${cs.length} tenue${cs.length>1?'s':''}, total ${fmt(tot)}). Pour lancer la confection, merci de verser une avance de ${fmt(need-av)} (Wave / Orange Money au ${S.set.tel}).`)}" target="_blank" rel="noopener">💬 Demander l'acompte</a>`:''}
  ${pretes.length&&c0.tel?`<a class="btn wa" href="${waLink(c0.tel,`Bonjour ${c0.client}, ${pretes.length} tenue${pretes.length>1?'s sont prêtes':' est prête'} : ${pretes.map(c=>c.modele).join(', ')}. Reste à payer : ${fmt(Math.max(tot-av,0))}. ${S.set.nom}`)}" target="_blank" rel="noopener">💬 Prévenir : tenues prêtes</a>`:''}</div>
  ${pretes.length?`<button class="btn ok" onclick="go('factBon','${b}')">✔ Remettre ${pretes.length} tenue${pretes.length>1?'s':''} prête${pretes.length>1?'s':''} et facturer</button>`:''}`}
  <button class="btn sec" onclick="addTenueBon('${b}')">+ Ajouter une tenue à cette commande</button>`};
function assignT(id,t){const c=S.commandes.find(x=>x.id===id);if(!c)return;c.tailleur=t;save();toast(t?`Attribuée à ${t} ✔`:'Remise « à attribuer »')}
function addAvanceBon(b){const m=+document.getElementById('bavM').value;if(!m){toast('Montant ?');return}const cs=bonTenues(b).filter(c=>c.statut!=='Livrée');
  splitAvance(cs,m,document.getElementById('bavMode').value,today());save();toast('Avance enregistrée ✔');render()}
function addTenueBon(b){const c0=bonTenues(b)[0];D={client:c0.client,clientId:c0.clientId,tel:c0.tel,email:'',livraison:c0.livraison,livMode:c0.livMode,adresse:c0.adresse,fraisLiv:0,avance:0,mode:'Wave',tenues:[newTenue()],addTo:b};go('bonForm')}
const _saveBon=saveBon;
saveBon=function(){if(!D.addTo)return _saveBon();const b=D.addTo,c0=bonTenues(b)[0];const ts=D.tenues.filter(t=>t.modele.trim());if(!ts.length){toast('Modèle ?');return}
  const made=mkTenues(ts,{client:c0.client,clientId:c0.clientId,tel:c0.tel,livraison:c0.livraison,livMode:c0.livMode,adresse:c0.adresse||'',bon:b,bonNum:bonNum(c0)});
  if(+D.avance>0)splitAvance(made,+D.avance,D.mode,today());S.commandes.unshift(...made);save();toast(made.length+' tenue(s) ajoutée(s) ✔');go('bon',b)};
V.factBon=(b)=>{const cs=bonTenues(b).filter(c=>c.statut==='Prête');const tot=cs.reduce((s,c)=>s+totalC(c),0),av=cs.reduce((s,c)=>s+sumAv(c),0);const reste=Math.max(tot-av,0);
  return `${back('bon',b)}<h2>Remettre et facturer</h2><div class="card">${cs.map(c=>`<div class="row"><span>${esc(c.modele)}</span><b>${fmt(totalC(c))}</b></div>`).join('')}
  <div class="row"><span>Avances déjà reçues</span><b>- ${fmt(av)}</b></div><div class="row"><span><b>Reste à payer</b></span><span class="price">${fmt(reste)}</span></div>
  <h3 style="margin-top:12px">Le client paie maintenant</h3>${payForm('fb',reste)}</div><button class="btn ok" onclick="factBon('${b}')">✔ Remettre les tenues et créer la facture</button>`};
function factBon(b){const cs=bonTenues(b).filter(c=>c.statut==='Prête');if(!cs.length)return;const c0=cs[0];const cl=S.clients.find(x=>x.id===c0.clientId);
  const lignes=cs.map(c=>({desc:c.modele+(c.tissuClient?' (façon, tissu client)':''),q:1,pu:c.prix}));const fr=cs.reduce((s,c)=>s+(c.livMode==='Livraison'?(+c.fraisLiv||0):0),0);if(fr)lignes.push({desc:'Frais de livraison',q:1,pu:fr});
  const f=newFacture({client:c0.client,clientId:c0.clientId,tel:c0.tel,email:(cl&&cl.email)||'',adresse:c0.livMode==='Livraison'?c0.adresse:'',lignes,avances:cs.reduce((s,c)=>s+sumAv(c),0),paiements:readPay('fb'),cmd:bonNum(c0)});
  cs.forEach(c=>{c.statut='Livrée';c.factureId=f.id});save();go('facture',f.id)}
// Liste des commandes : une ligne par commande (bon), avec l'avancement des tenues
V.commandes=(f)=>{const fl=f||'En cours';const groups={};S.commandes.forEach(c=>{const b=bonId(c);(groups[b]=groups[b]||[]).push(c)});
  let gs=Object.entries(groups).map(([b,cs])=>({b,cs,c0:cs[0]}));
  const match=g=>fl==='Toutes'?true:fl==='En cours'?g.cs.some(c=>c.statut!=='Livrée'):fl==='À attribuer'?g.cs.some(c=>c.statut!=='Livrée'&&sansTailleur(c)):fl==='Prêtes'?g.cs.some(c=>c.statut==='Prête'):fl==='Livrées'?g.cs.every(c=>c.statut==='Livrée'):true;
  if(isT())gs=gs.filter(g=>g.cs.some(c=>c.tailleur===tName()));gs=gs.filter(match).sort((a,b)=>(a.c0.livraison||'9').localeCompare(b.c0.livraison||'9'));
  const nAttr=S.commandes.filter(c=>c.statut!=='Livrée'&&sansTailleur(c)).length;
  return `<h2>✂️ Commandes</h2>${isT()?'':`<button class="btn" onclick="openCommande()">+ Nouvelle commande</button>${nAttr?`<button class="btn sec" onclick="go('attribuer')">👥 ${nAttr} tenue${nAttr>1?'s':''} à attribuer à un tailleur</button>`:''}<div style="height:10px"></div>`}
  <div class="chips" style="margin-bottom:10px">${['En cours','À attribuer','Prêtes','Livrées','Toutes'].map(s=>`<button class="chip ${fl===s?'on':''}" onclick="go('commandes','${s}')">${s}</button>`).join('')}</div>
  <div class="card">${gs.map(({b,cs,c0})=>{const n=cs.length,pr=cs.filter(c=>c.statut==='Prête'||c.statut==='Livrée').length,na=cs.filter(c=>c.statut!=='Livrée'&&sansTailleur(c)).length;const late=c0.livraison&&c0.livraison<today()&&cs.some(c=>c.statut!=='Livrée'&&c.statut!=='Prête');
    const tot=cs.reduce((s,c)=>s+totalC(c),0),av=cs.reduce((s,c)=>s+sumAv(c),0);
    return `<div class="row tap" onclick="go('${n>1||c0.bon?'bon':'commande'}','${n>1||c0.bon?b:c0.id}')"><div style="min-width:0"><div class="t">${esc(c0.client)} · ${n>1?n+' tenues':esc(c0.modele)}</div>
      <div class="s">${esc(bonNum(c0))} · ${c0.livMode==='Livraison'?'🚚':'🏠'} ${dfr(c0.livraison)||'—'}${na?` · <span style="color:var(--warn);font-weight:800">${na} à attribuer</span>`:''}</div>
      <div class="prog"><span style="width:${Math.round(pr/n*100)}%"></span></div></div>
      <div style="text-align:right"><span class="tag ${pr===n?'ok':late?'warn':'gold'}">${late?'En retard':pr+'/'+n+' prête'+(pr>1?'s':'')}</span>${isT()?'':`<div class="s">${tot-av>0?'reste '+fmt(tot-av):'payé'}</div>`}</div></div>`}).join('')||'<div class="empty">Aucune commande</div>'}</div>`};
// Attribution des tailleurs (gérante) : cocher des tenues puis choisir le tailleur
let ASEL={};
V.attribuer=()=>{const cs=S.commandes.filter(c=>c.statut!=='Livrée'&&sansTailleur(c));const n=Object.keys(ASEL).filter(k=>ASEL[k]).length;const groups={};cs.forEach(c=>{const b=bonId(c);(groups[b]=groups[b]||[]).push(c)});
  return `${back('commandes')}<h2>👥 Tenues à attribuer</h2><div class="hint">Cochez une ou plusieurs tenues, puis touchez le tailleur qui va les coudre.</div>
  ${Object.values(groups).map(g=>`<div class="card"><h3>${esc(g[0].client)} <span class="muted" style="font-weight:600">· ${esc(bonNum(g[0]))}${g[0].livraison?' · pour le '+dfr(g[0].livraison):''}</span></h3>
    ${g.map(c=>{const on=!!ASEL[c.id];return `<div class="tcard ${on?'on':''}" onclick="ASEL['${c.id}']=!ASEL['${c.id}'];render()"><div class="tbox">${on?'✔':''}</div><div style="flex:1"><div class="t">${esc(c.modele)}</div><div class="s">${c.num}${c.details?' · '+esc(c.details):''}</div></div></div>`}).join('')}</div>`).join('')||'<div class="card empty">Toutes les tenues ont un tailleur ✔</div>'}
  ${n?`<div class="tbar card" style="margin:0"><b>Attribuer ${n} tenue${n>1?'s':''} à :</b><div class="chips" style="margin-top:8px">${S.set.tailleurs.map(t=>`<button class="chip on" onclick="assignSel('${esc(t)}')">${esc(t)}</button>`).join('')}</div></div>`:''}`};
function assignSel(t){const ids=Object.keys(ASEL).filter(k=>ASEL[k]);ids.forEach(id=>{const c=S.commandes.find(x=>x.id===id);if(c)c.tailleur=t});ASEL={};save();toast(`${ids.length} tenue${ids.length>1?'s':''} attribuée${ids.length>1?'s':''} à ${t} ✔`);render()}
// Fiche d'une tenue : retour vers sa commande
const _vCommande=V.commande;
V.commande=(id)=>{const c=S.commandes.find(x=>x.id===id);let h=_vCommande(id);if(c&&c.bon)h=h.replace(back('commandes'),back('bon',c.bon)+`<div class="muted" style="margin:-4px 0 6px">Commande ${esc(c.bonNum)}</div>`);
  if(c&&!c.tailleur&&!isT())h=h.replace('<div class="card"><h3>Étape</h3>',`<div class="card"><h3>✂️ Tailleur</h3><select onchange="assignT('${c.id}',this.value);render()"><option value="">À attribuer</option>${S.set.tailleurs.map(t=>`<option>${esc(t)}</option>`).join('')}</select></div><div class="card"><h3>Étape</h3>`);return h};
GROUP.bon='commandes';GROUP.bonForm='commandes';GROUP.factBon='commandes';GROUP.attribuer='commandes';
const _vAccueil=V.accueil;
V.accueil=()=>{const h=_vAccueil();if(isT())return h;const n=S.commandes.filter(c=>c.statut!=='Livrée'&&sansTailleur(c)).length;
  return n?h.replace('<div class="kpis">',`<div class="hint tap" onclick="go('attribuer')" style="font-weight:800">👥 ${n} tenue${n>1?'s':''} sans tailleur : touchez ici pour les attribuer</div><div class="kpis">`):h};
const _render2=render;
render=function(){_render2();if(view==='bonForm'&&D&&D.tenues)D.tenues.forEach((t,i)=>updT(i))};

function setMP(i,k,v){const t=D.tenues[i];t[k]=v;t.lignes=[];const m=parseFloat(String(t.tm).replace(',','.'))||0,pu=+t.tpu||0;
  if(m&&pu){t.tissu=Math.round(m*pu);const e=document.getElementById('tis'+i);if(e)e.value=t.tissu;const l=document.getElementById('mpl'+i);if(l)l.textContent='· '+String(t.tm).replace('.',',')+' m × '+fmt(pu)}updT(i)}
