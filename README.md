# 🚌 WinBus DZ — Votre bus, en direct, à Tizi Ouzou

> Projet réalisé pendant le **hackathon WEBLINE** (CSI – UMMTO, 8 décembre 2026)
> Thème : **« La technologie au service de la société »** · Catégories : Mobilité, Vie quotidienne, Inclusion

## 🎯 Le projet

À Tizi Ouzou, les voyageurs attendent à l'arrêt sans savoir si le bus est déjà passé, s'il est en retard ou en panne, ni quelle ligne prendre.
**WinBus DZ** est une plateforme web gratuite et non commerciale qui permet à chaque citoyen de :

- **voir les bus en temps réel** sur une carte et les prochains passages à chaque arrêt ;
- **trouver le trajet le plus rapide** (algorithme de Dijkstra : bus, correspondances, marche, retards) ;
- **signaler** un retard, un bus bondé, une panne, un changement d'itinéraire ou un arrêt inaccessible, **à l'écrit ou à la voix** ;
- **être prévenu** (cloche + son, notification sur le téléphone, e-mail) dès qu'un problème touche ses lignes ;
- **demander à l'assistant IA**, même en darija, comment aller quelque part.

## ⭐ Ce qui le rend unique

| Innovation | Détail |
|---|---|
| **Le téléphone du chauffeur = GPS du bus** | Mode chauffeur : la position est envoyée toutes les 5 s, le bus apparaît en « GPS réel ». Aucun matériel à acheter. |
| **Prévision des retards** | Modèle statistique appris ligne par ligne et heure par heure à partir des signalements (probabilité × retard moyen, pondération par la récence). |
| **Anti-faux signalements** | Score de confiance, vérification de position, confirmations / contestations des voisins, modération par l'admin. |
| **Écran d'arrêt + QR code** | Chaque arrêt a un QR code : passages en direct sans rien installer. |
| **Assistant IA avec de vrais outils** | Le modèle de langage appelle Dijkstra, les horaires et l'état des lignes : il n'invente rien. |
| **Rapport intelligent** | Pour la Direction des transports : résumé rédigé par l'IA, lu à voix haute, export PDF (avec graphique) et CSV. |

## 🧩 Fonctionnalités

**Public (sans compte)** : accueil animé, carte en direct, itinéraire, lignes et prévisions, écran d'arrêt, contact, avis, démo guidée avec voix.
**Voyageur** : inscription avec code e-mail à 6 chiffres, validation par l'admin, mot de passe oublié, tableau de bord, signalement (formulaire + voix), mes lignes suivies, assistant IA écrit et vocal, notifications (in-app, push, e-mail), profil.
**Chauffeur** (validé par l'admin) : mode chauffeur GPS, bus plein / places disponibles, signalement de panne.
**Administrateur** (adresse secrète + double authentification) : statistiques, alertes réseau, validation / refus (avec motif envoyé par e-mail) / suspension des comptes, attribution des lignes aux chauffeurs, modération des signalements et des avis, édition des lignes, ajout d'arrêts sur la carte, QR codes imprimables, annonces aux voyageurs, messages de contact, rapport intelligent PDF/CSV, régénération des données de démo.
**Partout** : français, anglais, arabe (de droite à gauche), mode clair / sombre, application installable (PWA) et page hors ligne, responsive.

## 🛠️ Technologies

- **Next.js 16** (App Router, React 19, TypeScript) — interface et API dans un seul projet déployé sur **Vercel**
- **Tailwind CSS 4**, **Motion** (animations), **Lucide** (icônes)
- **Leaflet / React-Leaflet** + OpenStreetMap (CARTO) — carte
- **Drizzle ORM** + **libSQL / Turso** — base de données
- **Vercel AI SDK** (fournisseur compatible OpenAI, ex. Groq) — assistant à outils, compréhension de la voix, rapport
- **Web Speech API** — reconnaissance vocale et lecture à voix haute
- **jose** (sessions JWT httpOnly), **bcryptjs**, **zod**, **nodemailer** (SMTP), **web-push** (notifications)
- **next-intl** (FR / EN / AR), **next-themes**, **Recharts**, **jsPDF** + autotable, **PapaParse**, **qrcode**

### Algorithmes

- **Dijkstra** (`src/lib/network.ts`) : graphe dont les nœuds sont (arrêt, ligne, sens) ; arêtes pondérées par le temps de trajet, l'attente moyenne (demi-fréquence + retard en cours), la correspondance et la marche (< 900 m).
- **Simulation des bus** : position calculée à partir des horaires (départs, vitesse, arrêts de 30 s) → tous les écrans voient les mêmes bus.
- **Projection GPS** : la position du chauffeur est projetée sur le tracé pour estimer l'arrivée aux arrêts suivants.
- **Modèle de retards** (`src/lib/delays.ts`) : pondération des signalements (confiance, GPS, chauffeur, votes), demi-vie de 7 jours, lissage horaire.

## 🚀 Lancer le projet en local

Prérequis : Node.js 20 ou plus.

```bash
git clone https://github.com/<votre-compte>/winbus-dz.git
cd winbus-dz
npm install
npm run dev
```

Ouvrez http://localhost:3000 — sans configuration, le site fonctionne en **mode démo** (base SQLite locale `data/winbus.db`, codes e-mail affichés à l'écran, assistant sans IA générative).

Comptes de démonstration : `demo@winbus.dz` (voyageur) et `chauffeur@winbus.dz` (chauffeur), mot de passe `Demo2026!`.
L'administration est accessible uniquement par l'adresse secrète définie dans `ADMIN_PATH`.

## ☁️ Déploiement (Vercel)

1. Créez une base **Turso** : `turso db create winbus`, puis récupérez l'URL (`turso db show winbus --url`) et un jeton (`turso db tokens create winbus`).
2. Dans Vercel → *Settings → Environment Variables*, renseignez les variables listées dans **`.env.example`** (session, admin, Turso, SMTP, IA, VAPID).
3. `npx vercel --prod`

## 🔒 Sécurité et vie privée

Mots de passe chiffrés (bcrypt) · sessions JWT en cookie httpOnly · codes à 6 chiffres hachés (10 min, 5 essais, renvoi après 60 s) · limitation des requêtes · administration invisible (adresse secrète, 404 sinon) + double authentification · droits vérifiés côté serveur sur chaque API · position des voyageurs jamais enregistrée · seul le prénom apparaît publiquement.

## 🌱 Modèle et impact

Service **gratuit** pour les citoyens, sans publicité. Pérennité par des partenariats publics (wilaya, opérateur de transport, université). Feuille de route : pilote à Tizi Ouzou → partenariat avec l'opérateur et la direction des transports → fourgons privés, autres wilayas, données ouvertes.

> ⚠️ Les lignes, horaires et bus « simulés » sont des **données de démonstration** clairement signalées dans l'interface. Les bus « GPS réel » proviennent du mode chauffeur.
