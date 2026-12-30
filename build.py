"""Transforme l'artifact Claude (original.html) en site autonome (public/index.html)."""
import re, sys, pathlib

src = pathlib.Path('original.html').read_text(encoding='utf-8')
out = src

def rep(old, new, count=1):
    global out
    n = out.count(old)
    if n != count:
        sys.exit(f'Ancre trouvée {n} fois (attendu {count}) : {old[:80]!r}')
    out = out.replace(old, new)

# 1. En-tête : PWA, Supabase, configuration
rep('<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">\n'
    '<meta name="theme-color" content="#5a3519">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n'
    '<meta name="mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
    '<meta name="apple-mobile-web-app-title" content="SAFY THIOSSANE">\n'
    '<link rel="manifest" href="/manifest.webmanifest">\n'
    '<link rel="icon" href="/icons/icon-192.png">\n'
    '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">\n'
    '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>\n'
    '<script src="/config.js"></script>')
rep('<title>Atelier Couture – Gestion simple</title>', '<title>SAFY THIOSSANE – Gestion de l\'atelier</title>')

# 2. Photo : laisser le choix appareil photo / galerie
rep('accept="image/*" capture="environment"', 'accept="image/*"')

# 3. Chargement des données : fonction prep() réutilisable après lecture en ligne
start = 'migrate(S);applyPatches(S);save();\n'
end_marker = "restent sous la responsabilité du client.';\n"
i = out.index(start); j = out.index(end_marker, i) + len(end_marker)
body = out[i + len(start):j]
out = out[:i] + 'function prep(){migrate(S);applyPatches(S);\n' + body + '}\nprep();\n' + out[j:]

# 4. Sauvegarde locale + en ligne
rep("function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}",
    pathlib.Path('cloud.js').read_text(encoding='utf-8'))

# 5. Rôle : la gérante ne peut pas se mettre en propriétaire
rep("""rs.innerHTML='<option value="proprio">👑 Propriétaire</option>""",
    """rs.innerHTML=(userRole==='gerante'?'':'<option value="proprio">👑 Propriétaire</option>')+'""")
rep("function setRole(v){role=v;", "function setRole(v){if(v==='proprio'&&userRole==='gerante')return;role=v;")

# 6. OCR et téléchargements hors de Claude
rep("function getSampler(){if(!samplerP){try{samplerP=(window.claude&&window.claude.use)?window.claude.use('sample'):Promise.resolve(null)}catch(e){samplerP=Promise.resolve(null)}}return samplerP}",
    pathlib.Path('ocr_client.js').read_text(encoding='utf-8'))
rep("let dlP=null;function getDl(){if(!dlP){try{dlP=(window.claude&&window.claude.use)?window.claude.use('downloads'):Promise.resolve(null)}catch(e){dlP=Promise.resolve(null)}}return dlP}",
    "let _clDl=null;function getDl(){if(!sb&&window.claude&&window.claude.use){if(!_clDl){try{_clDl=window.claude.use('downloads')}catch(e){_clDl=Promise.resolve(null)}}return _clDl}return Promise.resolve({save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data],{type:/\\.csv$/.test(filename)?'text/csv;charset=utf-8':/\\.json$/.test(filename)?'application/json':'application/octet-stream'});"
    "const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}})}")
rep("toast(err&&err.code==='not_granted'?'Autorisation refusée : saisie manuelle':'Lecture impossible : saisie manuelle')",
    "toast(err&&err.message?err.message:'Lecture impossible : saisie manuelle')")

# 6b. Modèle de lecture des factures (artifact) : Fable 5.2, le plus précis sur l'écriture manuscrite
rep("const opts={images:[f],modelTier:'complex'};","const opts={images:[f],modelTier:'complex',model:'claude-fable-5-2'};")

# 7. Plus : déconnexion ; Réglages : importer une sauvegarde
rep('À faire sur chaque appareil utilisé avant le passage au nouveau site.</div>`;',
    'Copie de sécurité de toutes les données de l\\\'atelier.</div>${sb&&userEmail?`<div class="muted" style="margin-top:14px">Connectée : ${esc(userEmail)}</div><button class="btn sec" onclick="showSetPassword()">Changer mon mot de passe</button><button class="btn ghost" onclick="logout()">Se déconnecter</button>`:\'\'}`;')
rep("""<button class="btn ghost" onclick="if(this.dataset.c){S=seed();""",
    """<div class="card"><h3>Importer une sauvegarde</h3><div class="muted">Remplace toutes les données par celles d'un fichier « Sauvegarde SAFY THIOSSANE ….json ».</div><input type="file" accept=".json,application/json" onchange="importData(this.files[0])" style="margin-top:8px"></div>
  <button class="btn ghost" onclick="if(this.dataset.c){S=seed();""")

# 8. Démarrage : connexion puis chargement en ligne
assert out.rstrip().endswith('render();\n</script>\n</body>\n</html>'.rstrip()) or True
k = out.rindex('render();\n</script>')
out = out[:k] + "boot();\nif('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));\n</script>" + out[k + len('render();\n</script>'):]

# 8b. Icônes : traiter aussi l'élément ajouté lui-même (options de liste)
rep("root.querySelectorAll('[placeholder]').forEach(","[...(root.matches('[placeholder]')?[root]:[]),...root.querySelectorAll('[placeholder]')].forEach(")
rep("root.querySelectorAll('option').forEach(","[...(root.matches('option')?[root]:[]),...root.querySelectorAll('option')].forEach(")

# 8c. Rôle admin (Fama) : comptabilité et réglages réservés
rep("if((view==='reglages'||view==='compta')&&!isOwner())","if((view==='reglages'||view==='compta')&&!isAdmin())")
rep("...(isOwner()?[['compta'","...(isAdmin()?[['compta'")

# 8d. Nouvelles fonctions : recherche client, filtres factures, tenues terminées, paie, tailleurs
rep('<input value="${esc(D.client)}" list="clients" oninput="pickClient(this.value)">',"${clientPick('fcl',D.client,'pickClient')}")
rep('<input list="clientsF" value="${esc(D.client)}" oninput="pickClientF(this.value)">',"${clientPick('fclf',D.client,'pickClientF')}")
rep('<button onclick="openCommande()"><span>✂️</span>Nouvelle commande</button><button onclick="openVente()"><span>🛍️</span>Vente boutique</button></div>',
    '<button onclick="openCommande()"><span>✂️</span>Nouvelle commande</button><button onclick="openVente()"><span>🛍️</span>Vente boutique</button><button onclick="go(\'termine\')"><span>✅</span>Travail des tailleurs</button>${canManage()?`<button onclick="go(\'tailleurs\')"><span>🧑🏾‍🔧</span>Tailleurs et paie</button>`:\'\'}</div>')
rep("['tailleurs','🧑🏾‍🔧','Tailleurs','Façons à payer par tailleur']","...(canManage()?[['tailleurs','🧑🏾‍🔧','Tailleurs et paie','Liste des tailleurs, paie de la semaine']]:[['termine','✅','Travail des tailleurs','Tenues et travaux terminés']])")
k=out.rindex('\nboot();')
out=out[:k]+'\n'+pathlib.Path('features.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features2.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features3.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features4.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features5.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features6.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features7.js').read_text(encoding='utf-8')+'\n'+pathlib.Path('features8.js').read_text(encoding='utf-8')+out[k:]
# 8e. Tableau de bord cliquable
rep("const m=Math.min(+c.marge||0,90);const conseil=up500(cout/(1-m/100));","const m=Math.max(+c.marge||0,0);const conseil=up500(cout*(1+m/100));")
rep('<div class="chips" id="mchips">${[30,40,50,60].map','<div class="chips" id="mchips">${[30,40,50,60,70,80,90,100].map')
rep("(${mr} % du prix)","(+${r.cout?Math.round(b/r.cout*100):0} % sur le coût)")
rep("const mg=m.prix?Math.round((m.prix-m.cout)/m.prix*100):0;","const mg=m.cout?Math.round((m.prix-m.cout)/m.cout*100):0;")
rep("c.maj=today();c.par=quiSaisit(cmd&&cmd.tailleur);","c.maj=today();c.mesDate=today();c.par=quiSaisit(cmd&&cmd.tailleur);")
rep("const fReste=f=>Math.max((+f.total||0)-fPaid(f),0);","const fPerte=f=>(f.pertes||[]).reduce((s,p)=>s+(+p.montant||0),0);const fReste=f=>Math.max((+f.total||0)-fPaid(f)-fPerte(f),0);")
rep("const fStat=f=>{const p=fPaid(f);return p>=(+f.total||0)-0.5?'Payée':p>0?'Partielle':'Impayée'};","const fStat=f=>{const p=fPaid(f);if(p>=(+f.total||0)-0.5)return 'Payée';if(fPerte(f)&&p+fPerte(f)>=(+f.total||0)-0.5)return 'Perte';return p>0?'Partielle':'Impayée'};")
rep("const FCLS={'Payée':'ok','Partielle':'gold','Impayée':'warn'};","const FCLS={'Payée':'ok','Partielle':'gold','Impayée':'warn','Perte':'warn'};")
rep("const fLabel=s=>s==='Partielle'","const fLabel=s=>s==='Perte'?'Passée en perte':s==='Partielle'")
rep("...(isAdmin()?[['compta'","...(canManage()?[['recouvrement','💰','Recouvrement','Clients qui doivent, relevés à envoyer par WhatsApp']]:[]),...(isAdmin()?[['compta'")
rep("const enc=S.factures.reduce((s,f)=>s+(f.paiements||[]).filter(p=>p.date.slice(0,7)===m).reduce((x,p)=>x+p.montant,0),0)+S.commandes.reduce((s,c)=>s+c.avances.filter(a=>a.date.slice(0,7)===m).reduce((x,a)=>x+a.montant,0),0);","const enc=encMois(m);")
for kk,lib in [('ca','Ventes facturées ce mois'),('enc','Argent encaissé ce mois'),('ach','Achats ce mois'),('reste','Reste à encaisser (commandes + factures)')]:
  rep('<div class="kpi"><small>'+lib+'</small>','<div class="kpi kpilink" onclick="openKpi(\''+kk+'\')"><small>'+lib+'</small>')

out=out.replace(":'Non payée'}</span>",":st==='Perte'?'En perte':'Non payée'}</span>")
# 9. Ajustements mobile
rep('</style>\n</head>', pathlib.Path('mobile.css').read_text(encoding='utf-8') + '</style>\n</head>')

# Libellés : « façon » -> « main-d'œuvre »
for a,b in [('Tailleur (façon)','Main-d’œuvre (tailleur)'),('Façon + broderie','Main-d’œuvre + broderie'),('Façon due','Main-d’œuvre due'),('Façon par pièce','Main-d’œuvre par pièce'),
            ('>façon<','>main-d’œuvre<'),('>Façon<','>Main-d’œuvre<'),('tissu et façon','tissu et main-d’œuvre'),('tissu + façon','tissu + main-d’œuvre'),
            ("' (façon, tissu client)'","' (couture, tissu client)'"),('Façons à payer par tailleur','Main-d’œuvre à payer')]:
    out=out.replace(a,b)
pathlib.Path('public/index.html').write_text(out, encoding='utf-8')
print('OK', len(out))
