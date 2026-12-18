# ⚓ Signal Station — Naval Morse Command
Static multiplayer Morse game for GitHub Pages.
- Academy: Koch-method tutorial + telegraph key practice.
- Fleet Battle: enemy ships flash IDs by signal lamp; first to decode sinks them.
- Solo Drill: defend the base, escalating difficulty.

Light & sound sync: every tone is pre-scheduled on the Web Audio clock; the lamp is rendered each frame from that same clock (minus output latency), so they cannot drift.

Deploy: upload files → Settings → Pages → Deploy from branch → main / root.
Multiplayer uses PeerJS (WebRTC, free public broker); host keeps the tab open.
