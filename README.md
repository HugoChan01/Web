# ⚓ Signal Station — Naval Morse Command
Static multiplayer Morse game for GitHub Pages.
- Academy (menu):
  - Placement Test: 24 signals (4 per stage, easy→hard), recommends a starting stage and unlocks up to it.
  - Stage Select: 6 ranks (Recruit → Captain). Each lesson = intro → self-paced learning cards → 15-signal drill. 80% unlocks the next stage. Progress saved in the browser.
  - Key Practice: telegraph key (hold SPACE).
  - Signal Book: tap-to-play Morse chart.
  - Nothing flashes until the learner presses Start.
- Fleet Battle: enemy ships flash IDs by signal lamp; first to decode sinks them.
- Solo Drill: defend the base, escalating difficulty.

Light & sound sync: every tone is pre-scheduled on the Web Audio clock; the lamp is rendered each frame from that same clock (minus output latency), so they cannot drift.

Deploy: upload files → Settings → Pages → Deploy from branch → main / root.
Multiplayer uses PeerJS (WebRTC, free public broker); host keeps the tab open.
