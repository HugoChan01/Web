# ⚓ Signal Station — Naval Morse Command
Static multiplayer Morse game for GitHub Pages (index.html, style.css, game.js).
- Academy menu: Placement Test → Stage Select (6 ranks, lesson waits for Start, 80% unlocks next) · Key Practice (free send + send challenge, live dit/dah meter, SPACE or touch) · Signal Book (sticky lamp, elements light in sync).
- Fleet Battle (PeerJS multiplayer) and Solo Drill.
- Speed slider (WPM) on the main menu drives all timing.
Deploy: Settings → Pages → Deploy from branch → main / root.

### Improved build
- Escapes player-controlled names by rendering scoreboard and lobby entries as text nodes.
- Host validates round IDs and rejects late answers against a host-side deadline.
- Cancels stale host round transitions and prevents duplicate timeout transitions.
- Guards delayed telegraph challenge updates.

### Verification
`node --check game.js` checks JavaScript syntax. Test solo and two-browser PeerJS multiplayer before deployment. PeerJS requires network access to its signaling service.
