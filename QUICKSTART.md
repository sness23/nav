# Filecity - Quick Start

A 3D filesystem visualizer built with Babylon.js. Files are buildings, folders are districts!

## Install & Run

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Controls

**Camera:**
- Right Mouse: Rotate
- Middle Mouse: Pan
- Scroll: Zoom
- F: Fly mode (WASD + QE)
- O: Orbit mode

**Interaction:**
- Click: Select file
- Ctrl+Click: Multi-select
- Hover: Show info
- I: Toggle inspector
- Esc: Clear selection

## Visual Encoding

- **Height** = File size (log scale)
- **Color** = File type
  - Blue: Code (.js, .py, etc)
  - Teal: Docs (.md, .pdf, etc)
  - Amber: Archives (.zip, .tar, etc)
  - Violet: Media (.jpg, .mp4, .mp3)
  - Gray: Binaries

## Current Status

✅ Working:
- 3D visualization with 50 mock files
- Orbit & fly camera modes
- Click selection & multi-select
- Hover tooltips
- Inspector panel

🚧 In Progress:
- Real filesystem scanning
- Image textures on buildings
- File actions (open, reveal, etc)
- Quest system

## Documentation

- `README.md` - Full specification
- `docs/USER-GUIDE.md` - Detailed usage guide
- `docs/PLAN-architecture.md` - Technical architecture
- `docs/IMPLEMENTATION-STATUS.md` - Progress tracker

Built with Babylon.js + Vite
