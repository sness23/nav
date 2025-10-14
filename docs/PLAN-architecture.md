# Filecity Architecture Plan

## 1. Overview

This document outlines the technical architecture for implementing the Filecity filesystem visualization game using Babylon.js, Vite, and Node.js.

### 1.1 Technology Stack

**Frontend:**
- **Babylon.js** - 3D rendering engine
- **Vite** - Development server with HMR (hot module reload)
- **Vanilla JavaScript** (ES modules) - Core application logic
- **HTML5/CSS3** - UI overlays and HUD

**Backend/Node Layer:**
- **Node.js** - Filesystem access and scanning
- **better-sqlite3** - Local database for file index
- **chokidar** - Filesystem watching
- **xxhash** - Fast file hashing for duplicates

**Development:**
- **Vite dev server** - Auto-reload during development
- **ESLint** - Code quality
- **Prettier** - Code formatting

---

## 2. Architecture Layers

```
┌─────────────────────────────────────────────────┐
│            UI Layer (HTML/CSS)                  │
│  - HUD overlays                                 │
│  - Inspector panel                              │
│  - Quest/Stats display                          │
└─────────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────────┐
│         Babylon.js Scene Layer                  │
│  - 3D city rendering                            │
│  - Camera controls                              │
│  - Interaction system (picking, selection)      │
│  - Material & texture management                │
└─────────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────────┐
│          Game Systems Layer                     │
│  - FileCity manager (scene state)               │
│  - Selection manager                            │
│  - Quest system                                 │
│  - XP/progression                               │
└─────────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────────┐
│         Data/Index Layer                        │
│  - File indexer (SQLite)                        │
│  - Filesystem watcher                           │
│  - Thumbnail cache                              │
│  - Query engine                                 │
└─────────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────────┐
│          Filesystem Layer                       │
│  - Native fs operations                         │
│  - File metadata extraction                     │
│  - Safe action executor (vault, archive, etc.)  │
└─────────────────────────────────────────────────┘
```

---

## 3. Module Structure

```
nav/
├── src/
│   ├── main.js                    # Entry point, scene setup
│   ├── core/
│   │   ├── engine.js              # Babylon engine wrapper
│   │   ├── scene.js               # Scene manager
│   │   └── config.js              # App configuration
│   ├── filesystem/
│   │   ├── scanner.js             # Async directory scanner
│   │   ├── watcher.js             # Filesystem change watcher
│   │   ├── indexer.js             # SQLite database operations
│   │   ├── actions.js             # Safe file operations
│   │   └── types.js               # File type detection
│   ├── city/
│   │   ├── FileCity.js            # Main city manager
│   │   ├── District.js            # Folder/district representation
│   │   ├── Building.js            # File/building representation
│   │   ├── Grid.js                # Ground grid system
│   │   └── layout.js              # Building placement algorithms
│   ├── rendering/
│   │   ├── materials.js           # Material definitions by file type
│   │   ├── instancing.js          # GPU instancing for buildings
│   │   ├── textures.js            # Texture loading & caching
│   │   └── effects.js             # Heat overlay, selection effects
│   ├── camera/
│   │   ├── CameraController.js    # Multi-mode camera system
│   │   ├── OrbitMode.js           # Orbit camera behavior
│   │   ├── FlyMode.js             # Fly camera behavior
│   │   └── FocusJump.js           # Smooth camera transitions
│   ├── interaction/
│   │   ├── SelectionManager.js    # Multi-select, marquee
│   │   ├── PickingSystem.js       # Raycasting & hover detection
│   │   └── InputHandler.js        # Keyboard/mouse input routing
│   ├── ui/
│   │   ├── HUD.js                 # Heads-up display
│   │   ├── Inspector.js           # Right-side file inspector
│   │   ├── QuestPanel.js          # Left-side quest/stats
│   │   ├── Minimap.js             # Top-right 2D minimap
│   │   └── Tooltips.js            # Hover info popovers
│   ├── game/
│   │   ├── QuestSystem.js         # Quest definitions & tracking
│   │   ├── XPSystem.js            # Experience & progression
│   │   ├── Events.js              # Dynamic events (Space Hog, etc.)
│   │   └── Stats.js               # Player stats tracking
│   └── utils/
│       ├── formatters.js          # Size, date formatting
│       ├── colors.js              # Color utilities
│       └── math.js                # Log scaling, distance calcs
├── public/
│   └── assets/                    # Static assets (icons, etc.)
├── cache/                         # Runtime thumbnail cache
├── data/
│   └── filecity.db                # SQLite database
├── docs/
│   └── PLAN-architecture.md       # This document
├── index.html
├── style.css
├── package.json
└── vite.config.js
```

---

## 4. Core Systems Design

### 4.1 Filesystem Scanner & Indexer

**Purpose:** Asynchronously scan directories and maintain an SQLite index of file metadata.

**Key Classes:**
- `FileScanner` - Recursive directory traversal
- `FileIndexer` - SQLite CRUD operations
- `FileWatcher` - Listen for filesystem changes

**Database Schema:**
```sql
CREATE TABLE files (
    path TEXT PRIMARY KEY,
    parent TEXT NOT NULL,
    name TEXT NOT NULL,
    size INTEGER NOT NULL,
    mtime INTEGER NOT NULL,
    ctime INTEGER NOT NULL,
    type TEXT NOT NULL,        -- code, docs, media, archive, binary, system
    ext TEXT,
    is_dir BOOLEAN,
    hash TEXT,                 -- populated on-demand
    thumb_path TEXT,           -- path to cached thumbnail
    tags TEXT,                 -- JSON array
    FOREIGN KEY (parent) REFERENCES files(path)
);

CREATE INDEX idx_parent ON files(parent);
CREATE INDEX idx_type ON files(type);
CREATE INDEX idx_size ON files(size);
CREATE INDEX idx_mtime ON files(mtime);

CREATE TABLE duplicates (
    hash TEXT NOT NULL,
    path TEXT NOT NULL,
    size INTEGER NOT NULL,
    PRIMARY KEY (hash, path)
);

CREATE TABLE actions_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp INTEGER NOT NULL,
    action TEXT NOT NULL,      -- archive, move, delete, compress
    paths TEXT NOT NULL,       -- JSON array
    params TEXT,               -- JSON object
    space_delta INTEGER,
    undoable BOOLEAN DEFAULT 1
);
```

**Flow:**
1. User selects root path(s) to scan
2. Scanner emits file records in batches (e.g., 1000 at a time)
3. Indexer inserts into SQLite with transaction batching
4. Thumbnail generator runs in background worker
5. Watcher updates index on file changes

---

### 4.2 3D City Representation

**Purpose:** Map filesystem structure to 3D city with visual encoding.

**Key Classes:**

#### `FileCity` (Scene Manager)
```javascript
class FileCity {
    constructor(scene, rootPath) {
        this.scene = scene;
        this.rootPath = rootPath;
        this.districts = new Map(); // path -> District
        this.buildingMeshes = new Map(); // path -> Building
        this.grid = new Grid(scene);
    }

    async loadDirectory(path) {
        // Query indexer for files/folders at path
        // Create District for folder
        // Create Buildings for files
        // Layout buildings in district
    }

    async refresh() {
        // Re-query index and update scene
    }
}
```

#### `District` (Folder Representation)
```javascript
class District {
    constructor(scene, folderPath, metadata) {
        this.path = folderPath;
        this.name = metadata.name;
        this.platform = this.createPlatform();
        this.buildings = [];
        this.nameplate = this.createNameplate();
    }

    createPlatform() {
        // Rounded platform mesh with size based on child count
        // Returns BABYLON.Mesh
    }

    layoutBuildings() {
        // Grid or radial layout algorithm
        // Position buildings on platform
    }
}
```

#### `Building` (File Representation)
```javascript
class Building {
    constructor(scene, fileRecord) {
        this.path = fileRecord.path;
        this.metadata = fileRecord;
        this.mesh = this.createMesh();
        this.setupMaterial();
    }

    createMesh() {
        // Height = log10(size) * scale
        // Base dimensions by file type
        // Returns instanced mesh for performance
    }

    setupMaterial() {
        // Color by file type
        // Add image texture for image files
        // Add emissive for recent files (heat overlay)
    }

    updateTexture(imagePath) {
        // Load image and apply to largest vertical face
    }
}
```

**Visual Encoding:**
```javascript
// Height calculation
function calculateHeight(sizeBytes) {
    const MIN_HEIGHT = 0.5;
    const MAX_HEIGHT = 50;
    const scale = 2.5;
    return Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.log10(sizeBytes + 1) * scale));
}

// Type to color mapping
const TYPE_COLORS = {
    code: new BABYLON.Color3(0.3, 0.5, 0.9),     // cool blue
    docs: new BABYLON.Color3(0.2, 0.7, 0.7),     // teal
    archive: new BABYLON.Color3(1.0, 0.7, 0.2),  // amber
    media: new BABYLON.Color3(0.6, 0.3, 0.8),    // violet
    binary: new BABYLON.Color3(0.5, 0.5, 0.5),   // gray
    system: new BABYLON.Color3(0.3, 0.3, 0.3)    // dark gray
};

// Heat overlay (recency)
function calculateHeatEmissive(mtimeMs) {
    const ageMs = Date.now() - mtimeMs;
    const oneHour = 3600000;
    if (ageMs < oneHour) {
        const intensity = 1 - (ageMs / oneHour);
        return new BABYLON.Color3(1, 0.5, 0) * intensity * 0.3;
    }
    return BABYLON.Color3.Black();
}
```

---

### 4.3 Camera System

**Purpose:** Multiple camera modes with smooth transitions.

**Key Classes:**

#### `CameraController`
```javascript
class CameraController {
    constructor(scene, canvas) {
        this.scene = scene;
        this.canvas = canvas;
        this.orbitMode = new OrbitMode(scene, canvas);
        this.flyMode = new FlyMode(scene, canvas);
        this.currentMode = this.orbitMode;
        this.setupInputHandlers();
    }

    switchMode(mode) {
        this.currentMode.detach();
        this.currentMode = mode;
        this.currentMode.attach();
    }

    focusOn(target, distance = 10) {
        // Smooth camera animation to frame target
        // Uses BABYLON.Animation
    }
}
```

#### `OrbitMode`
```javascript
class OrbitMode {
    constructor(scene, canvas) {
        this.camera = new BABYLON.ArcRotateCamera(
            'orbitCam',
            -Math.PI / 2,
            Math.PI / 2.5,
            15,
            BABYLON.Vector3.Zero(),
            scene
        );
        // RMB drag orbit, MMB pan, scroll zoom
        this.camera.attachControl(canvas, true);
    }
}
```

#### `FlyMode`
```javascript
class FlyMode {
    constructor(scene, canvas) {
        this.camera = new BABYLON.UniversalCamera(
            'flyCam',
            new BABYLON.Vector3(0, 5, -10),
            scene
        );
        // WASD + mouse look
        this.camera.keysUp = [87]; // W
        this.camera.keysDown = [83]; // S
        this.camera.keysLeft = [65]; // A
        this.camera.keysRight = [68]; // D
        this.camera.speed = 0.5;
        this.setupMouseLook();
    }
}
```

---

### 4.4 Selection & Interaction System

**Purpose:** Handle hover, click, multi-select, marquee selection.

**Key Classes:**

#### `SelectionManager`
```javascript
class SelectionManager {
    constructor(scene) {
        this.selected = new Set(); // Set of Building instances
        this.hovered = null;
        this.setupEffects();
    }

    select(building, multi = false) {
        if (!multi) this.clearSelection();
        this.selected.add(building);
        building.setSelected(true);
        this.updateStats();
    }

    clearSelection() {
        this.selected.forEach(b => b.setSelected(false));
        this.selected.clear();
    }

    marqueeSelect(screenRect) {
        // Frustum-based selection
        // Returns buildings within screen rect
    }
}
```

#### `PickingSystem`
```javascript
class PickingSystem {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.currentPick = null;
    }

    update(pointerX, pointerY) {
        const pickResult = this.scene.pick(pointerX, pointerY);
        if (pickResult.hit) {
            this.onHover(pickResult.pickedMesh);
        } else {
            this.onHoverEnd();
        }
    }

    onClick(pointerX, pointerY) {
        const pickResult = this.scene.pick(pointerX, pointerY);
        if (pickResult.hit) {
            return this.getBuildingFromMesh(pickResult.pickedMesh);
        }
        return null;
    }
}
```

**Hover Info Popover:**
```javascript
class Tooltip {
    constructor() {
        this.element = document.createElement('div');
        this.element.className = 'tooltip';
        document.body.appendChild(this.element);
    }

    show(building, screenX, screenY) {
        const info = `
            <div class="tooltip-content">
                <div class="name">${building.metadata.name}</div>
                <div class="size">${formatBytes(building.metadata.size)}</div>
                <div class="type">${building.metadata.type}</div>
                <div class="modified">${formatDate(building.metadata.mtime)}</div>
                <div class="path">${building.metadata.path}</div>
            </div>
        `;
        this.element.innerHTML = info;
        this.element.style.left = screenX + 'px';
        this.element.style.top = screenY + 'px';
        this.element.style.display = 'block';
    }

    hide() {
        this.element.style.display = 'none';
    }
}
```

---

### 4.5 UI System

**Purpose:** HTML/CSS overlays for HUD, inspector, quests.

**Structure:**
```html
<!-- index.html -->
<body>
    <canvas id="renderCanvas"></canvas>

    <!-- Top Bar -->
    <div id="top-bar">
        <div id="breadcrumbs"></div>
        <div id="city-stats"></div>
    </div>

    <!-- Left Dock: Quests -->
    <div id="left-dock">
        <div id="quest-panel"></div>
        <div id="player-stats"></div>
    </div>

    <!-- Right Dock: Inspector -->
    <div id="right-dock" class="hidden">
        <div id="inspector">
            <div id="file-preview"></div>
            <div id="file-metadata"></div>
            <div id="file-actions"></div>
        </div>
    </div>

    <!-- HUD Corners -->
    <div id="minimap"></div>
    <div id="legend"></div>
    <div id="fps-stats"></div>

    <script type="module" src="main.js"></script>
</body>
```

**Key UI Classes:**

#### `HUD`
```javascript
class HUD {
    constructor() {
        this.topBar = document.getElementById('top-bar');
        this.minimap = document.getElementById('minimap');
        this.legend = document.getElementById('legend');
    }

    updateBreadcrumbs(path) {
        // Update path display
    }

    updateCityStats(stats) {
        // Display total files, size, etc.
    }
}
```

#### `Inspector`
```javascript
class Inspector {
    constructor() {
        this.panel = document.getElementById('right-dock');
        this.preview = document.getElementById('file-preview');
        this.metadata = document.getElementById('file-metadata');
        this.actions = document.getElementById('file-actions');
    }

    show(building) {
        this.panel.classList.remove('hidden');
        this.renderPreview(building);
        this.renderMetadata(building);
        this.renderActions(building);
    }

    renderPreview(building) {
        if (building.metadata.type === 'media' &&
            /\.(jpg|jpeg|png|gif|webp)$/i.test(building.metadata.ext)) {
            this.preview.innerHTML = `<img src="file://${building.metadata.path}" />`;
        } else {
            this.preview.innerHTML = '<div class="no-preview">No preview</div>';
        }
    }

    renderActions(building) {
        this.actions.innerHTML = `
            <button onclick="openFile('${building.metadata.path}')">Open</button>
            <button onclick="revealInFinder('${building.metadata.path}')">Reveal</button>
            <button onclick="archiveFile('${building.metadata.path}')">Archive</button>
        `;
    }
}
```

---

### 4.6 Game Systems

**Purpose:** Quests, XP, events.

#### `QuestSystem`
```javascript
class QuestSystem {
    constructor() {
        this.activeQuests = [];
        this.completedQuests = [];
        this.loadDailyQuests();
    }

    loadDailyQuests() {
        // Generate or load daily quests
        this.activeQuests.push({
            id: 'cull_cache',
            title: 'Cull the Cache',
            description: 'Find and archive >1GB in cache directories',
            target: 1_000_000_000,
            progress: 0,
            reward: 500 // XP
        });
    }

    checkProgress(action) {
        // Update quest progress based on player actions
        this.activeQuests.forEach(quest => {
            if (quest.id === 'cull_cache' && action.type === 'archive') {
                quest.progress += action.spaceFreed;
                if (quest.progress >= quest.target) {
                    this.completeQuest(quest);
                }
            }
        });
    }

    completeQuest(quest) {
        this.completedQuests.push(quest);
        this.activeQuests = this.activeQuests.filter(q => q.id !== quest.id);
        XPSystem.addXP(quest.reward);
    }
}
```

#### `XPSystem`
```javascript
class XPSystem {
    constructor() {
        this.xp = 0;
        this.level = 1;
        this.xpToNextLevel = 1000;
    }

    addXP(amount) {
        this.xp += amount;
        while (this.xp >= this.xpToNextLevel) {
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.xp -= this.xpToNextLevel;
        this.xpToNextLevel = Math.floor(this.xpToNextLevel * 1.5);
        // Unlock new abilities
    }
}
```

---

### 4.7 File Actions System

**Purpose:** Safe, reversible file operations with vault.

#### `ActionExecutor`
```javascript
class ActionExecutor {
    constructor(vaultPath) {
        this.vaultPath = vaultPath;
        this.undoStack = [];
    }

    async execute(action) {
        // Validate action
        const plan = await this.dryRun(action);
        if (!plan.safe) {
            throw new Error(plan.errors.join(', '));
        }

        // Execute with logging
        const result = await this.apply(action);
        this.logAction(action, result);
        return result;
    }

    async dryRun(action) {
        // Simulate action and check permissions, space, etc.
        return {
            safe: true,
            spaceDelta: 0,
            affectedFiles: [],
            errors: []
        };
    }

    async deleteToVault(paths) {
        // Move files to vault instead of real deletion
        const vaultSubdir = path.join(this.vaultPath, Date.now().toString());
        await fs.mkdir(vaultSubdir, { recursive: true });

        for (const filePath of paths) {
            const dest = path.join(vaultSubdir, path.basename(filePath));
            await fs.rename(filePath, dest);
            this.undoStack.push({
                action: 'delete',
                original: filePath,
                vaultPath: dest
            });
        }
    }

    async undo() {
        const lastAction = this.undoStack.pop();
        if (!lastAction) return;

        if (lastAction.action === 'delete') {
            await fs.rename(lastAction.vaultPath, lastAction.original);
        }
    }
}
```

---

## 5. Performance Optimization

### 5.1 GPU Instancing

**Strategy:** Use Babylon's `InstancedMesh` for buildings of same type.

```javascript
class BuildingInstancer {
    constructor(scene) {
        this.scene = scene;
        this.templates = new Map(); // type -> master mesh
        this.instances = new Map(); // path -> instance
    }

    createTemplate(type) {
        const box = BABYLON.MeshBuilder.CreateBox('template_' + type, {
            width: 1,
            height: 1,
            depth: 1
        }, this.scene);
        box.material = MaterialLibrary.getMaterial(type);
        box.isVisible = false;
        return box;
    }

    createBuilding(fileRecord) {
        const template = this.templates.get(fileRecord.type) ||
                        this.createTemplate(fileRecord.type);

        const instance = template.createInstance('building_' + fileRecord.path);
        instance.scaling.y = calculateHeight(fileRecord.size);
        instance.position = calculatePosition(fileRecord);

        this.instances.set(fileRecord.path, instance);
        return instance;
    }
}
```

### 5.2 LOD (Level of Detail)

```javascript
class LODManager {
    constructor(camera) {
        this.camera = camera;
    }

    setupLOD(building) {
        const mesh = building.mesh;

        // High detail (< 20 units)
        const highDetail = mesh;

        // Medium detail (20-50 units)
        const medDetail = mesh.clone();
        medDetail.simplify([{
            quality: 0.5,
            distance: 20
        }]);

        // Low detail (> 50 units)
        const lowDetail = BABYLON.MeshBuilder.CreateBox('lod_low', {
            width: 1,
            height: mesh.scaling.y,
            depth: 1
        });

        mesh.addLODLevel(20, medDetail);
        mesh.addLODLevel(50, lowDetail);
    }
}
```

### 5.3 Texture Streaming

```javascript
class TextureCache {
    constructor(maxMemoryMB = 512) {
        this.cache = new Map();
        this.lru = [];
        this.currentMemoryMB = 0;
        this.maxMemoryMB = maxMemoryMB;
    }

    async load(imagePath, maxSize = 1024) {
        if (this.cache.has(imagePath)) {
            this.touch(imagePath);
            return this.cache.get(imagePath);
        }

        // Load and resize if needed
        const texture = await this.loadTexture(imagePath, maxSize);
        this.add(imagePath, texture);
        return texture;
    }

    add(path, texture) {
        const sizeMB = this.estimateSize(texture);

        // Evict if over budget
        while (this.currentMemoryMB + sizeMB > this.maxMemoryMB && this.lru.length > 0) {
            this.evict();
        }

        this.cache.set(path, texture);
        this.lru.push(path);
        this.currentMemoryMB += sizeMB;
    }

    evict() {
        const path = this.lru.shift();
        const texture = this.cache.get(path);
        texture.dispose();
        this.cache.delete(path);
        this.currentMemoryMB -= this.estimateSize(texture);
    }
}
```

---

## 6. Implementation Phases

### Phase 1: Foundation (Week 1)
- [ ] Set up project structure
- [ ] Implement filesystem scanner & SQLite indexer
- [ ] Basic 3D scene with grid
- [ ] Simple building generation (boxes with height/color)
- [ ] Orbit camera control
- [ ] Basic HUD showing file count and total size

### Phase 2: Core Visualization (Week 2)
- [ ] District/folder platforms
- [ ] Building layout algorithm
- [ ] Type-to-color and size-to-height mapping
- [ ] GPU instancing for performance
- [ ] Fly camera mode
- [ ] Focus jump on double-click

### Phase 3: Interaction (Week 3)
- [ ] Hover detection and tooltip
- [ ] Click selection
- [ ] Multi-select (Ctrl/Shift)
- [ ] Inspector panel with metadata
- [ ] Basic file actions (open, reveal)
- [ ] Minimap

### Phase 4: Media Integration (Week 4)
- [ ] Image texture mapping on buildings
- [ ] Thumbnail generation pipeline
- [ ] Texture caching system
- [ ] Video poster frames
- [ ] Audio waveform visualization

### Phase 5: Game Systems (Week 5)
- [ ] Quest system
- [ ] XP and progression
- [ ] Daily quest: "Cull the Cache"
- [ ] Stats tracking
- [ ] Action logging

### Phase 6: Safety & Actions (Week 6)
- [ ] Delete-to-vault
- [ ] Undo system
- [ ] Archive action
- [ ] Move action
- [ ] Dry-run mode

### Phase 7: Advanced Features (Week 7+)
- [ ] Duplicate detection
- [ ] Query/filter system
- [ ] Heat overlay (recency)
- [ ] Dynamic events (Space Hog boss)
- [ ] Timeline scrubbing
- [ ] Filesystem watcher integration

---

## 7. Configuration

### 7.1 App Config (`~/.filecity/config.json`)
```json
{
  "rootPaths": ["~/Projects", "~/Downloads"],
  "heightScale": "log",
  "imageMaxTexture": 1024,
  "preview": {
    "videoFlipbookMs": 1500,
    "audioPreviewMs": 1500,
    "muted": true
  },
  "safety": {
    "deleteToVaultDays": 30,
    "systemPathsProtected": true
  },
  "performance": {
    "maxTextureCacheMB": 512,
    "instancedRendering": true,
    "lodEnabled": true
  },
  "theme": "NightViolet"
}
```

### 7.2 Vite Config
```javascript
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: true
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: true
  },
  optimizeDeps: {
    include: ['@babylonjs/core']
  }
});
```

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Filesystem scanner with mock fs
- File type detection
- Height/color calculations
- Query parser

### 8.2 Integration Tests
- Index build and query
- File actions (with temp directories)
- Camera transitions
- Selection manager

### 8.3 Performance Tests
- Render 10k+ buildings
- Texture memory management
- Query response time (<100ms for 100k files)

---

## 9. Security & Safety

### 9.1 Filesystem Protections
```javascript
const PROTECTED_PATHS = [
    '/System',
    '/Windows',
    '/etc',
    '/boot',
    process.env.HOME + '/.ssh'
];

function isSafePath(filePath) {
    return !PROTECTED_PATHS.some(p => filePath.startsWith(p));
}
```

### 9.2 Permission Checks
```javascript
async function canModify(filePath) {
    try {
        await fs.access(filePath, fs.constants.W_OK);
        const stat = await fs.stat(filePath);
        return stat.uid === process.getuid();
    } catch {
        return false;
    }
}
```

---

## 10. Open Questions & Decisions

1. **Node Integration:** How to bridge browser-based Babylon.js with Node.js filesystem access?
   - **Option A:** Electron app (full native access)
   - **Option B:** Vite + local API server (HTTP endpoints)
   - **Option C:** Tauri (Rust backend, smaller footprint)
   - **Decision:** Start with Option B for web-first approach, migrate to Tauri later

2. **Image Texture Loading:** How to load local images in browser?
   - Use `file://` URLs with proper CORS handling
   - Or base64 encode small images
   - Or serve via local dev server

3. **Database Location:** Where to store SQLite file?
   - `~/.filecity/filecity.db` for persistent index
   - Or in project directory for portability

4. **Real-time Updates:** How aggressive should filesystem watching be?
   - Debounce changes (e.g., 500ms)
   - Batch updates to scene
   - Allow manual refresh option

---

## 11. Next Steps

1. Review this architecture plan
2. Set up basic project scaffolding
3. Implement Phase 1 foundation
4. Create simple demo with sample directory
5. Iterate based on performance and UX feedback

---

**Version:** 1.0
**Last Updated:** 2025-10-13
**Author:** Claude + sness
