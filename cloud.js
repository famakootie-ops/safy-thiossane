// ---------- Données en ligne (Supabase) ----------
const CFG=window.SAFY_CONFIG||{};
const isAdmin=()=>!sb||userRole==='admin';
let sb=null,cloudReady=false,cloudVer=0,saveT=null,saving=false,dirty=false,retryT=null,userEmail='',userRole='';
try{if(window.supabase&&CFG.supabaseUrl&&CFG.supabaseKey)sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey)}catch(e){sb=null}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  if(sb&&cloudReady){dirty=true;clearTimeout(saveT);saveT=setTimeout(pushCloud,700)}}
async function fetchCloud(){const {data,error}=await sb.from('etat').select('data,version').eq('id',1).maybeSingle();if(error)throw error;return data}
async function pushCloud(){if(!sb||!cloudReady)return;if(saving){clearTimeout(saveT);saveT=setTimeout(pushCloud,500);return}
  saving=true;dirty=false;let res;
  try{res=await sb.rpc('sauver_etat',{p_data:S,p_version:cloudVer})}catch(e){res={error:e}}
  saving=false;
  if(res.error){dirty=true;syncState('off');clearTimeout(retryT);retryT=setTimeout(pushCloud,15000);return}
  if(res.data===-1){// une autre utilisatrice a enregistré entre-temps
    try{const r=await fetchCloud();if(r&&r.data){S=r.data;cloudVer=r.version;prep();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}}catch(e){}
    syncState('ok');toast('Données mises à jour depuis un autre appareil : vérifiez votre dernière saisie');render();return}
  cloudVer=res.data;syncState('ok');if(dirty){clearTimeout(saveT);saveT=setTimeout(pushCloud,300)}}
const FORM_VIEWS=['achatForm','commandeForm','modeleForm','vente','factureForm','tissusCmd','mesures','factCmd'];
async function pullCloud(){if(!sb||!cloudReady||dirty||saving||document.hidden)return;
  try{const r=await fetchCloud();if(r&&r.version>cloudVer){if(FORM_VIEWS.includes(view))return;S=r.data;cloudVer=r.version;prep();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}render()}syncState('ok')}catch(e){syncState('off')}}
function syncState(s){const h=document.getElementById('hsub');if(!h)return;h.dataset.sync=s}
window.addEventListener('online',()=>{if(dirty)pushCloud();else pullCloud()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pullCloud()});
window.addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue=''}});
async function applyUser(session){userEmail=(session&&session.user&&session.user.email||'').toLowerCase();
  let mustChange=false;
  try{const {data}=await sb.from('membres').select('role,doit_changer').maybeSingle();userRole=data&&data.role||'';mustChange=!!(data&&data.doit_changer)}catch(e){userRole=''}
  if(!userRole){await sb.auth.signOut();showLogin('Ce compte n\'a pas accès à l\'atelier.');return false}
  if(userRole==='gerante'&&role==='proprio')role='gerante';if(userRole==='admin'&&role==='gerante')role='proprio';
  if(mustChange){showSetPassword(true);return false}return true}
async function boot(){if(!sb){render();return}
  const setPw=/type=(invite|recovery|signup)/.test(location.hash);
  let session=null;try{session=(await sb.auth.getSession()).data.session}catch(e){}
  if(session&&setPw){history.replaceState(null,'',location.pathname);showSetPassword();return}
  if(!session){showLogin(/error_code=otp_expired/.test(location.hash)?'Ce lien a expiré : demandez-en un nouveau avec « Mot de passe oublié ».':'');return}
  if(await applyUser(session))await loadCloud()}
async function loadCloud(){loading('Chargement des données…');let empty=false;
  try{const r=await fetchCloud();
    if(r&&r.data&&r.data.factures){S=r.data;cloudVer=r.version;prep();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}else{empty=true;cloudVer=0}
    cloudReady=true;if(empty)await pushCloud();syncState('ok')}
  catch(e){toast('Connexion impossible : données de cet appareil affichées');syncState('off');setTimeout(()=>{if(!cloudReady)loadCloud()},20000)}
  loading();render();if(!window._pullI)window._pullI=setInterval(pullCloud,45000)}
function brandHeader(){document.getElementById('hname').textContent=S.set.nom;const lg=document.getElementById('hlogo');if(lg&&S.set.logo)lg.src=S.set.logo}
function showLogin(msg){brandHeader();document.getElementById('nav').innerHTML='';document.getElementById('role').style.display='none';
  document.getElementById('app').innerHTML=`<div class="card" style="max-width:420px;margin:30px auto"><h2 style="margin-top:0">Connexion</h2>
  <div class="muted" style="margin-bottom:6px">Espace de gestion de l'atelier ${esc(S.set.nom)}</div>
  <label>Numéro de téléphone</label><input id="lgE" type="tel" inputmode="tel" autocomplete="username" placeholder="77 123 45 67">
  <label>Mot de passe</label><input id="lgP" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
  <button class="btn" onclick="doLogin()">Se connecter</button><button class="btn sec" onclick="showFirst()">Première connexion : créer mon mot de passe</button><div class="muted" style="margin-top:10px;text-align:center">Mot de passe oublié ? Contactez Fama.</div><div id="lgErr" class="muted" style="color:var(--warn);margin-top:8px">${msg?esc(msg):''}</div></div>`}
function loginId(v){v=String(v||'').trim();if(v.includes('@'))return v.toLowerCase();let n=v.replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.length===9)n='221'+n;return n?n+'@tel.safy-thiossane.app':''}
async function doLogin(){const e=loginId(document.getElementById('lgE').value),p=document.getElementById('lgP').value;if(!e||!p)return;
  loading('Connexion…');const {data,error}=await sb.auth.signInWithPassword({email:e,password:p});loading();
  if(error){document.getElementById('lgErr').textContent='Numéro ou mot de passe incorrect.';return}
  document.getElementById('role').style.display='';if(await applyUser(data.session))await loadCloud()}
async function logout(){if(dirty||saving){toast('Synchronisation en cours, réessayez dans un instant');pushCloud();return}
  await sb.auth.signOut();cloudReady=false;location.reload()}
function importData(file){if(!file)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);const d=o&&o.data?o.data:o;
    if(!d||!Array.isArray(d.factures)||!d.set)throw 0;
    if(!confirm('Remplacer toutes les données actuelles par celles de ce fichier ('+d.factures.length+' factures, '+(d.commandes||[]).length+' commandes) ?'))return;
    S=d;prep();save();toast('Sauvegarde importée ✔');go('accueil')}catch(e){toast('Fichier de sauvegarde non reconnu')}};r.readAsText(file)}
function showSetPassword(first){brandHeader();document.getElementById('nav').innerHTML='';document.getElementById('role').style.display='none';
  document.getElementById('app').innerHTML=`<div class="card" style="max-width:420px;margin:30px auto"><h2 style="margin-top:0">${first?'Bienvenue ! Choisissez votre mot de passe':'Changer mon mot de passe'}</h2>
  <div class="muted">${first?'Le mot de passe de départ est provisoire. ':''}Au moins 6 caractères. Il vous servira à vous connecter sur tous vos appareils.</div>
  <label>Nouveau mot de passe</label><input id="np1" type="password" autocomplete="new-password">
  <label>Confirmez</label><input id="np2" type="password" autocomplete="new-password">
  <button class="btn" onclick="doSetPassword()">Enregistrer</button><div id="npErr" class="muted" style="color:var(--warn);margin-top:8px"></div></div>`}
async function doSetPassword(){const a=document.getElementById('np1').value,b=document.getElementById('np2').value,er=document.getElementById('npErr');
  if(a.length<6){er.textContent='6 caractères minimum.';return}if(a==='123456'){er.textContent='Choisissez un autre mot de passe que celui de départ.';return}if(a!==b){er.textContent='Les deux mots de passe sont différents.';return}
  loading('Enregistrement…');const {error}=await sb.auth.updateUser({password:a});loading();
  if(error){er.textContent='Impossible d\'enregistrer : '+error.message;return}
  try{await sb.rpc('mdp_change')}catch(e){}
  toast('Mot de passe enregistré ✔');document.getElementById('role').style.display='';if(cloudReady){go('plus');return}
  const {data:{session}}=await sb.auth.getSession();if(await applyUser(session))await loadCloud()}
async function forgotPw(){const e=(document.getElementById('lgE')||{}).value||'';if(!e.trim()){document.getElementById('lgErr').textContent='Saisissez d\'abord votre e-mail ci-dessus.';return}
  loading('Envoi…');const {error}=await sb.auth.resetPasswordForEmail(e.trim(),{redirectTo:location.origin+'/'});loading();
  document.getElementById('lgErr').textContent=error?'Envoi impossible, réessayez plus tard.':'Si ce compte existe, un e-mail vient de vous être envoyé pour choisir un nouveau mot de passe.'}
function showFirst(){brandHeader();document.getElementById('app').innerHTML=`<div class="card" style="max-width:420px;margin:30px auto"><h2 style="margin-top:0">Première connexion</h2>
  <div class="muted">Saisissez votre numéro, puis choisissez votre mot de passe (6 caractères minimum).</div>
  <label>Numéro de téléphone</label><input id="fcT" type="tel" inputmode="tel" autocomplete="username" placeholder="77 123 45 67">
  <label>Mot de passe</label><input id="fcP1" type="password" autocomplete="new-password">
  <label>Confirmez le mot de passe</label><input id="fcP2" type="password" autocomplete="new-password">
  <button class="btn" onclick="doFirst()">Créer mon accès</button><button class="btn ghost" onclick="showLogin()">‹ Retour</button>
  <div id="fcErr" class="muted" style="color:var(--warn);margin-top:8px"></div></div>`}
async function doFirst(){const e=loginId(document.getElementById('fcT').value),a=document.getElementById('fcP1').value,b=document.getElementById('fcP2').value,er=document.getElementById('fcErr');
  if(!e){er.textContent='Numéro ?';return}if(a.length<6){er.textContent='6 caractères minimum.';return}if(a!==b){er.textContent='Les deux mots de passe sont différents.';return}
  loading('Création de votre accès…');const {data,error}=await sb.rpc('premiere_connexion',{p_email:e,p_password:a});loading();
  const msg={non_autorise:'Ce numéro n\'est pas autorisé. Contactez Fama.',deja_cree:'Ce numéro a déjà un accès : utilisez « Se connecter ». Mot de passe oublié ? Contactez Fama.',mdp_court:'6 caractères minimum.'};
  if(error||data!=='ok'){er.textContent=msg[data]||'Création impossible pour le moment, réessayez.';return}
  loading('Connexion…');const r=await sb.auth.signInWithPassword({email:e,password:a});loading();
  if(r.error){showLogin('Accès créé : connectez-vous avec votre numéro et votre mot de passe.');return}
  document.getElementById('role').style.display='';toast('Bienvenue ✔');if(await applyUser(r.data.session))await loadCloud()}
