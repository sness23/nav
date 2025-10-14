# Filecity User Guide

Welcome to **Filecity** - a 3D filesystem visualizer that turns your files into an explorable city!

---

## Getting Started

### Running the Application

```bash
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

---

## Controls

### Camera Controls

#### Orbit Mode (Default)
- **Right Mouse Button + Drag**: Rotate around the city
- **Middle Mouse Button + Drag**: Pan the view
- **Scroll Wheel**: Zoom in/out
- **Double Click**: Focus on a building (coming soon)

#### Fly Mode
- **W**: Move forward
- **S**: Move backward
- **A**: Strafe left
- **D**: Strafe right
- **Q**: Move down
- **E**: Move up
- **Mouse**: Look around

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `F` | Switch to Fly mode |
| `O` | Switch to Orbit mode |
| `I` | Toggle Inspector panel |
| `Escape` | Clear selection and close inspector |

### Selection

- **Left Click**: Select a building
- **Ctrl + Click**: Add to selection (multi-select)
- **Shift + Click**: Add to selection (multi-select)
- **Click Empty Space**: Clear selection

---

## Understanding the Visualization

### Building Heights
Buildings represent files. The **height** of each building corresponds to the file size:
- Small files: Short buildings
- Large files: Tall skyscrapers
- Uses logarithmic scale for better visualization

### Building Colors

Each building is colored based on file type:

| Color | File Type | Examples |
|-------|-----------|----------|
| **Blue** | Code | .js, .py, .java, .c, .html, .css |
| **Teal** | Documents | .md, .txt, .pdf, .doc |
| **Amber** | Archives | .zip, .tar, .gz, .rar |
| **Violet** | Media | .jpg, .png, .mp4, .mp3, .svg |
| **Gray** | Binaries | .exe, .dll, .so, .bin |
| **Dark Gray** | System | Hidden files (starting with .) |

### Selection Feedback
- **Selected buildings** glow with a yellow emissive color
- **Hovered buildings** become slightly brighter
- Stats in the HUD update to show selection info

---

## UI Elements

### Top Bar (HUD)
- **Files**: Total number of files in the city
- **Total Size**: Combined size of all files
- **Selection Info** (when selected): Count and size of selected files

### Tooltip (Hover)
When you hover over a building, you'll see:
- File name
- File type
- Size (human-readable)
- Last modified time

### Inspector Panel (Right Side)
Click on a building to open the inspector, which shows:
- **Information**:
  - File type
  - Size
  - Last modified date
  - Full path
- **Actions** (coming soon):
  - Open file
  - Reveal in file explorer
  - Archive
  - Move
  - Delete to vault

---

## Tips & Tricks

### Navigation
1. **Start with orbit mode** to get an overview of the city
2. **Switch to fly mode** when you want to explore up close
3. **Use scroll wheel** generously to find the perfect viewing distance

### Selection
1. **Hover first** to see file info without selecting
2. **Multi-select** by holding Ctrl while clicking
3. **Press I** to toggle the inspector on/off

### Performance
- The application uses GPU acceleration for smooth rendering
- 50+ buildings currently render smoothly
- More performance optimizations coming in future updates

---

## Current Limitations

This is an MVP (Minimum Viable Product) with mock data. Some features are not yet implemented:

### Not Yet Working
- ❌ Real filesystem scanning (uses mock data currently)
- ❌ Image textures on buildings
- ❌ File actions (open, reveal, delete, etc.)
- ❌ Minimap
- ❌ Query/filter system
- ❌ Quest system
- ❌ Undo/redo
- ❌ Drag-select (marquee selection)

### Coming Soon
See `docs/IMPLEMENTATION-STATUS.md` for the full roadmap.

---

## Understanding Mock Data

Currently, the app generates 50 mock files with:
- Random sizes (100 bytes to 50 MB)
- Various file types
- Random modification times (within last 30 days)

This helps demonstrate the visualization while real filesystem integration is in progress.

---

## Troubleshooting

### The scene is black/empty
- Check the browser console for errors
- Make sure Vite dev server is running
- Try refreshing the page

### Camera won't move
- Make sure you're clicking on the canvas (not UI elements)
- Try switching camera modes (F for fly, O for orbit)
- Check if the inspector panel is blocking clicks

### Buildings look weird
- This might be a GPU driver issue
- Try a different browser (Chrome/Firefox recommended)
- Check browser console for WebGL errors

### Performance issues
- Close inspector panel when not needed
- Use orbit mode instead of fly mode
- Reduce browser window size

---

## Keyboard Reference Card

```
┌─────────────────────────────────────────┐
│         FILECITY CONTROLS               │
├─────────────────────────────────────────┤
│ CAMERA                                  │
│  F        → Fly mode                    │
│  O        → Orbit mode                  │
│  WASD     → Move (fly mode)             │
│  QE       → Up/Down (fly mode)          │
│  RMB drag → Rotate (orbit mode)         │
│  MMB drag → Pan (orbit mode)            │
│  Scroll   → Zoom                        │
├─────────────────────────────────────────┤
│ INTERACTION                             │
│  Click    → Select                      │
│  Ctrl+Clk → Multi-select                │
│  I        → Toggle inspector            │
│  Esc      → Clear selection             │
└─────────────────────────────────────────┘
```

---

## What's Next?

Check out these documents for more information:
- `README.md` - Full feature specification
- `docs/PLAN-architecture.md` - Technical architecture
- `docs/IMPLEMENTATION-STATUS.md` - Current progress

Enjoy exploring your filesystem city! 🏙️
