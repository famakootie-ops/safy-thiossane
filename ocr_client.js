// Lecture des factures : envoi de la photo à la fonction /api/ocr du site (Claude, via la clé API de l'atelier)
function shrinkImage(file,max=1568,q=0.85){return new Promise((ok,ko)=>{const u=URL.createObjectURL(file);const img=new Image();
  img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q).split(',')[1])};
  img.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('Image illisible : essayez une autre photo'))};img.src=u})}
let _clSampler=null;
function claudeSampler(){if(!_clSampler){try{_clSampler=(window.claude&&window.claude.use)?window.claude.use('sample'):Promise.resolve(null)}catch(e){_clSampler=Promise.resolve(null)}}return _clSampler}
function getSampler(){if(!sb)return claudeSampler();return Promise.resolve({limits:async()=>({images:true}),
  json:async(prompt,opts)=>{const img=await shrinkImage(opts.images[0]);const {data:{session}}=await sb.auth.getSession();
    if(!session)throw new Error('Session expirée : reconnectez-vous');
    let r;try{r=await fetch('/api/ocr',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({image:img,mediaType:'image/jpeg',prompt})})}
    catch(e){throw new Error('Pas de connexion internet : saisie manuelle')}
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Lecture impossible : saisie manuelle');
    const m=String(j.text||'').match(/\{[\s\S]*\}/);if(!m)throw new Error('Lecture impossible : saisie manuelle');return JSON.parse(m[0])}})}
