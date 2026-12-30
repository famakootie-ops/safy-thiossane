// ---------- Recouvrement : clients qui doivent de l'argent, classés par montant ----------
GROUP.recouvrement='plus';
let RC={q:'',tri:'montant'};
function recoList(){const g={};
  S.factures.forEach(f=>{const r=fReste(f);if(r<=0)return;const k=cKey(f);
    const x=g[k]||(g[k]={key:k,cid:f.clientId||null,nom:f.client||'Client',tel:f.tel||'',du:0,n:0,old:f.date,fs:[]});
    x.du+=r;x.n++;x.fs.push(f);if(f.date<x.old)x.old=f.date;if(!x.tel&&f.tel)x.tel=f.tel});
  return Object.values(g).map(x=>{if(x.cid){const c=S.clients.find(y=>y.id===x.cid);if(c){x.nom=c.nom;x.tel=c.tel||x.tel}}x.av=avoirSolde(x.key);x.net=Math.max(x.du-x.av,0);
    x.jours=Math.max(0,Math.round((new Date(today())-new Date(x.old))/864e5));x.rel=(S.relances||{})[x.key]||'';return x})}
function ageLib(j){return j<31?j+' j':j<365?Math.round(j/30)+' mois':(j/365).toFixed(1).replace('.',',')+' an'+(j>=730?'s':'')}
function marqueRelance(key){S.relances=S.relances||{};S.relances[key]=today();save()}
function recoPdf(key,cid){marqueRelance(key);shareReleve(cid)}
function recoWa(key){marqueRelance(key);setTimeout(render,300)}
function rattacher(key){const fs=S.factures.filter(f=>cKey(f)===key);if(!fs.length)return;const nom=fs[0].client;
  let c=S.clients.find(x=>nrm(x.nom)===nrm(nom));if(!c){c={id:uid(),nom,tel:fs.find(f=>f.tel)?.tel||'',email:'',adresse:'',mesures:{},notes:'',maj:today()};S.clients.push(c)}
  fs.forEach(f=>f.clientId=c.id);if(S.relances&&S.relances[key]){S.relances[c.id]=S.relances[key];delete S.relances[key]}(S.credits||[]).forEach(x=>{if(x.key===key){x.key=c.id;x.clientId=c.id}});
  save();toast('Factures rattachées à la fiche de '+nom);render()}
V.recouvrement=()=>{if(!canManage())return V.plus();let L=recoList();const tot=L.reduce((s,x)=>s+x.du,0);
  const q=nrm(RC.q);if(q)L=L.filter(x=>nrm(x.nom).includes(q)||String(x.tel).replace(/\D/g,'').includes(q.replace(/\D/g,'')||'§'));
  L.sort(RC.tri==='age'?(a,b)=>b.jours-a.jours||b.du-a.du:RC.tri==='relance'?(a,b)=>(a.rel||'0').localeCompare(b.rel||'0')||b.du-a.du:(a,b)=>b.du-a.du);
  const tri=(k,l)=>`<button class="chip ${RC.tri===k?'on':''}" onclick="RC.tri='${k}';render()">${l}</button>`;
  return `${back('plus')}<h2>Recouvrement</h2>
  <div class="kpis"><div class="kpi"><small>Total à recouvrer</small><b style="color:var(--warn)">${fmt(tot)}</b></div><div class="kpi"><small>Clients qui doivent</small><b>${recoList().length}</b></div></div>
  <input placeholder="Rechercher un client ou un numéro" value="${esc(RC.q)}" oninput="RC.q=this.value;clearTimeout(window._rq);window._rq=setTimeout(()=>{render();const i=document.querySelector('#app input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)">
  <div class="chips" style="margin:10px 0">${tri('montant','Plus gros montant')}${tri('age','Plus ancien')}${tri('relance','Pas relancé depuis longtemps')}</div>
  <div class="card" style="padding:10px 14px"><label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input id="relAll" type="checkbox" style="width:22px;height:22px"> Relevé : inclure aussi les factures payées</label>
  <label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input id="relDet" type="checkbox" checked style="width:22px;height:22px"> Relevé : joindre le détail de chaque facture</label></div>
  ${L.map((x,i)=>`<div class="card reco"><div class="row" style="border:0;padding:0 0 8px"><div><div class="t">${i+1}. ${esc(x.nom)}</div>
    <div class="s">${x.tel?esc(x.tel)+' · ':''}${x.n} facture${x.n>1?'s':''} · plus ancienne : ${dfr(x.old)} (${ageLib(x.jours)})</div>
    <div class="s">${x.rel?'Dernière relance : '+dfr(x.rel):'Jamais relancé depuis l\'app'}${x.av?` · <span style="color:var(--ok)">avoir ${fmt(x.av)}</span>`:''}</div></div>
    <b style="color:var(--warn);font-size:18px;white-space:nowrap">${fmt(x.du)}</b></div>
    ${x.cid?`<div class="grid2"><button class="btn wa sm" onclick="recoPdf('${x.key}','${x.cid}')">Envoyer le relevé PDF</button>
      <a class="btn sec sm" href="${waLink(x.tel,releveText(x.cid))}" target="_blank" rel="noopener" onclick="recoWa('${x.key}')">WhatsApp (texte)</a></div>
      <button class="btn ghost sm" onclick="go('client','${x.cid}')">Voir la fiche client</button>`
    :`<div class="muted" style="margin-bottom:6px">Ces factures ne sont pas liées à une fiche client : rattachez-les pour pouvoir envoyer le relevé.</div>
      <div class="grid2"><button class="btn sec sm" onclick="rattacher('${x.key}')">Rattacher à une fiche client</button><button class="btn ghost sm" onclick="go('facture','${x.fs[0].id}')">Voir la facture</button></div>`}<!--rk:${x.key}-->
    </div>`).join('')||'<div class="empty">Aucun client ne doit d\'argent</div>'}`};
