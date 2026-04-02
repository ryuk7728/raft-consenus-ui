# Raft-OT UI

**Raft Consensus–based Collaborative Document Editing System**  
SWE4003 · Distributed Computing · Frontend Demo

---

## Quick Start

```bash
cd raft-ot-ui
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173)

---

## File Structure

```
raft-ot-ui/
├── index.html                          # Entry HTML + Google Fonts
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx                        # React root
    ├── App.jsx                         # Landing ↔ Editor router
    ├── index.css                       # Global styles + CSS variables
    ├── data/
    │   └── mockData.js                 # Initial nodes, logs, election steps
    ├── hooks/
    │   └── useRaftSimulation.js        # Full Raft state machine
    └── components/
        ├── LandingPage.jsx             # Create / Join room UI
        ├── EditorPage.jsx              # Main two-column layout
        ├── editor/
        │   └── DocumentEditor.jsx      # Collaborative text editor
        ├── raft/
        │   ├── ClusterVisualization.jsx  # SVG topology + animated arrows
        │   └── ElectionNarrator.jsx      # Step-by-step election walkthrough
        └── panels/
            ├── RoomHeader.jsx          # Top bar: room code, status
            ├── LogsPanel.jsx           # Raft log entries
            └── ControlsPanel.jsx       # Simulation buttons
```

---

## Features

| Feature | Where |
|---|---|
| Create / Join room | `LandingPage.jsx` |
| Collaborative editor with line numbers | `DocumentEditor.jsx` |
| SVG cluster topology with animated message arrows | `ClusterVisualization.jsx` |
| 7-step election walkthrough with narration | `ElectionNarrator.jsx` |
| Raft log with commit status | `LogsPanel.jsx` |
| Simulate leader failure / partition / recovery | `ControlsPanel.jsx` + `useRaftSimulation.js` |
| Typing indicators & active users | `DocumentEditor.jsx` |
| Download document | `DocumentEditor.jsx` |

---

## Simulation Walkthrough

1. Enter a name → **Create Room**  
2. Edit the document — watch log entries appear on the right  
3. Click **Send Heartbeat** — see animated arrows fly from leader to followers  
4. Click **Simulate Leader Failure** — election walkthrough panel activates  
5. Step through the 7 election phases with **Next Step →**  
6. Click **↺ Reset Cluster** to restore  
7. Try **Simulate Network Partition** — N4 & N5 turn orange/isolated  
8. **Recover / Heal Cluster** to reconnect them  

---

## Tech Stack

- React 18
- Vite 5
- Tailwind CSS 3
- SVG `<animateMotion>` for message animations
- Google Fonts: Syne · Plus Jakarta Sans · JetBrains Mono
