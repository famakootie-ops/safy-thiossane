# SAFY THIOSSANE – site de gestion de l'atelier

Site web (installable sur téléphone) : commandes sur mesure, boutique, factures, achats avec lecture des factures manuscrites, comptabilité SYSCOHADA.

## Organisation
- `public/` : le site (index.html, icônes, manifest, service worker, config.js)
- `functions/api/ocr.js` : fonction Cloudflare qui envoie la photo d'une facture à Claude
- `supabase/schema.sql` : base de données (à exécuter une fois dans Supabase)
- `build.py` + `cloud.js`, `ocr_client.js`, `mobile.css` : génèrent `public/index.html` à partir de l'app d'origine (`original.html`)

## Cloudflare Pages
- Build command : *(vide)* — Output directory : `public`
- Variables (Settings > Variables and Secrets) : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (secret), `OCR_MODEL` (facultatif, défaut `claude-sonnet-5-5`)

## Supabase
1. SQL Editor : exécuter `supabase/schema.sql`, puis insérer les e-mails autorisés dans `membres`.
2. Authentication > Sign In / Providers : désactiver « Allow new users to sign up ».
3. Authentication > Users : créer les comptes de la propriétaire et de la gérante.
4. Copier l'URL du projet et la clé publique (anon / publishable) dans `public/config.js`.

## En ligne
- Site : https://safy-thiossane.pages.dev
- Supabase : projet `safy-thiossane` (organisation SAFY THIOSSANE)
