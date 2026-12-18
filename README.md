# ⚓ Signal Station — Naval Morse Command

Multiplayer Morse code training game set on a naval base. Pure static site → runs on **GitHub Pages**.

## Modes
- **Academy (Tutorial)** – Koch method: starts with E T I A, adds letters each promotion (8 correct in a row). Signal lamp + audio, plus a telegraph key (hold SPACE) to practice sending.
- **Fleet Battle (Multiplayer)** – Host creates a room code, crew joins. Enemy ships approach the base flashing their ID in Morse (light + sound). First to decode and type it sinks the ship and scores the most points. No visible cheat sheet — players must recall from memory.
- **Solo Drill** – Defend the base alone; difficulty escalates letters → words → messages; missed ships damage hull.

## Deploy to GitHub Pages
1. Create a repo, upload `index.html`, `style.css`, `game.js`.
2. Settings → Pages → Source: *Deploy from branch* → `main` / root → Save.
3. Open `https://<user>.github.io/<repo>/`.

## How multiplayer works
GitHub Pages has no server, so players connect peer‑to‑peer via WebRTC using [PeerJS](https://peerjs.com) and its free public broker. The host's browser is the authoritative game server (scoring, rounds). Host must keep the tab open. For heavy/production use, swap in Firebase Realtime DB or your own PeerServer.
