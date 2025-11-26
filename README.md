
---

### 🔷 B. Repo `streaming-chat-overlay`

**Description GitHub** :  
> Overlay de chat temps réel pour Twitch / YouTube / Kick (Node.js + WebSockets + HTML/TS)

**README.md :**

```md
# Streaming Chat Overlay (Twitch + YouTube + Kick)

Overlay de chat temps réel pour streamers, affiché dans OBS via une page web locale.
Le serveur agrège les messages provenant de plusieurs plateformes et les envoie à l'overlay via WebSockets.

## 🚀 Fonctionnalités

- Agrégation de messages de chat depuis :
  - Twitch (EventSub WebSocket)
  - YouTube Live Chat
  - Kick (scraping / API selon implémentation)
- Serveur Node.js + Express pour gérer l'overlay
- WebSocket entre le serveur et la page overlay (HTML/TypeScript)
- Affichage temps réel des messages dans OBS (source navigateur)

## 🛠️ Stack

- Node.js / TypeScript
- WebSockets
- Express
- HTML / CSS / TypeScript

## ▶️ Démarrage (exemple)

```bash
npm install
npm run dev

http://localhost:3000/overlay

