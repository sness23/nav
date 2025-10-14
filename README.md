# fsn (2025) — “Filecity” (Playable Filesystem)

*A game-first, 3D city-builder/looter-cleaner that is actually your disk.*

## 1) Vision & Core Loop

**Premise:** Your filesystem is a living city. Files are buildings; folders are districts. You *play* by exploring, collecting, cleaning, and optimizing. Real actions (archiving, tagging, deduping) are framed as quests, puzzles, and events—with safety rails.

**Core Loop (5–10 min):**

1. **Scout** a district (folder) → skyline reveals space hogs, recent activity “hot blocks.”
2. **Investigate** buildings (files) with quick-inspect overlays (preview, dependencies, duplicates).
3. **Act** via “moves”: compress, tag, archive, quarantine, share, delete-to-safe-vault.
4. **Score** gains: freed space, reduced entropy, tidy tags. Earn XP, cosmetics, and unlocks.
5. **Evolve** your city: districts gain “health,” streets get cleaner, skyline rebalances.

**Player Fantasy:** You’re the City Steward—turn chaos into harmony. Make the skyline beautiful and efficient.

---

## 2) World & Visual Encoding (3D Grammar)

* **Ground Grid:** Neutral matte, subtle meter ticks.
* **District Pads (folders):** Rounded platforms with a nameplate and tiny breadcrumb pylons.
* **Buildings (files):** Instanced rectangular prisms (“towers”).

  * **Height:** File size (log-scaled by default; linear toggle).
  * **Footprint:** Uniform per type family (media > docs > code > misc) for silhouette diversity.
  * **Color (default theme):**

    * Code: cool blue
    * Docs: teal
    * Archives: amber
    * Media: violet
    * Binaries: gray
    * System/hidden: desaturated
  * **Heat Overlay (optional):** Recency = emissive warmth (last hour → faint bloom).
* **Labels:** Distance-based billboarding; fade in on focus.
* **Minimap:** Top-right 2D schematic; click to teleport camera.

### 2.1 Image & Media Surfaces

* **Images:** The *actual image* is texture-mapped onto the **largest vertical face** of the building (and the roof when close).

  * Mipmapped, sRGB-correct; max texture size configurable (e.g., 1024px).
  * Portrait vs landscape: building auto-rotates so the mapped side faces the street by default.
* **Video:** Animated flipbook on hover (first 1–2 seconds) or a timeline-scrub on press; static poster at rest.
* **Audio:** Top edge displays a scrolling waveform; hover plays a -18 LUFS gated preview.
* **3D assets (.glb/.fbx):** Thumbnail turntable baked into an animated roof billboard.

---

## 3) Navigation & Controls

**Camera Modes**

* **Orbit** (default): RMB drag orbit, MMB pan, scroll zoom.
* **Fly**: WASD + mouse look; Shift for sprint; Q/E up/down.
* **Focus Jump**: Double-click any building or breadcrumb—eases to ideal framing.

**Selection & Manipulation**

* Hover → info popover (name, size, type, mtime, path).
* Click → selects (stackable with Ctrl/Shift).
* Drag-Select (screen-space marquee) or **Query-Select** (e.g., `*.mp4 size>500MB age>90d`).

**Accessibility**

* Reduced-motion camera, high-contrast theme, keyboard-first menus, text-to-speech for HUD.

---

## 4) Game Systems

### 4.1 Stats, XP, & Cosmetics

* **Metrics:** Space freed, duplicates removed, entropy (file count × dispersion), “clutter index.”
* **XP:** Granted per safe action; higher multipliers for “sets” (e.g., clean 10 logfiles).
* **Cosmetics:** District skins (streetlights, foliage), building crowns, drone pets (purely visual).

### 4.2 Quests & Events

* **Daily Quests:** “Cull the Cache” (find and archive >1GB in caches), “Log Roller” (compress old logs).
* **Contracts (Weekly):** “Studio Spring Clean” (scan ~/Videos for >5GB reclaimed).
* **Dynamic Events:**

  * **Space Hog Boss:** A massive tower spawns FX; beat it by compressing/moving/deleting safe copies.
  * **Duplicate Swarm:** Clusters shimmer purple; resolve with the Deduper tool.
  * **Orphan Parade:** Build artifacts no longer referenced surface for action.
* **Puzzles:** “Height Gate” doors open only if selection total size within a target band (teaches batch filters).

### 4.3 Progression & Unlocks

* Start with **Archive**, **Tag**, **Open**, **Reveal in 2D**.
* Unlock **Smart Move** (rules-based routing), **Batch Compress**, **Version Grouper**, **Timeline Diff**.
* Late-game tools: **Cold Storage Bridge** (move to object storage), **Snapshot Scenes** (one-click report renders).

---

## 5) Safety, Privacy, & Reversibility

* **Zero destructive default:** Delete = **to Vault** (local recycle under app control).
* **Timeboxed Undo:** 30-day retention by default; per-action Undo stack.
* **Dry-Run Mode:** All actions simulate first and show impact deltas.
* **Permission Badges:** Lock icons on non-writable; attempts show clear reason (owner/group).
* **Data stays local:** No file contents leave machine unless you explicitly connect cloud targets.

---

## 6) Power Tools (that feel like toys)

* **Filter Chips:** Type, size band, age, owner, extension.
* **Height Clip:** Vertical range slider isolates skyscrapers.
* **Entropy Lens:** Colors by folder entropy (diversity) to target messy areas.
* **Timeline Scrub:** View skyline as-of-date (leveraging FS mtime; optional snapshots).
* **Duplicate Radar:** MSI bloom on suspected dupes; click to open a side-by-side inspector.
* **Query Views:** Saved smart views become “Virtual Districts” (e.g., “All *.ipynb last 30d”).

---

## 7) UI Surfaces

* **Left Dock:** Quests, contracts, and score.
* **Right Dock (Inspector):** Metadata, preview, actions.
* **Top Bar:** Breadcrumbs, path search, city stats.
* **HUD Corners:** Legend (size/heat), minimap, FPS/scan status.

---

## 8) Tech Spec (2025)

**Platforms:** Linux (Ubuntu 24.04+), Windows 11, macOS 14+. Optional VR (OpenXR).

**Rendering:**

* **Engine:**

  * Desktop-native: **Unity** or **Unreal** for fastest route to polish;
  * Web/Desktop hybrid: **Three.js + WebGPU** via Tauri (great for portability).
* **Performance Tactics:** GPU instancing for towers; per-district frustum culling; HLOD aggregation (far = single proxy mesh); occlusion queries; texture atlases for icons.

**Media Pipeline:**

* **Thumbnails:**

  * Images: libvips/stb for fast decode & downscale.
  * Video: ffmpeg to extract poster + short loop.
  * Audio: libsndfile for waveform peaks (downsampled).
  * Cache all under `~/.filecity/cache` keyed by inode + mtime.
* **Texture Policy:** sRGB, mipmaps, anisotropic filtering; global cap per scene (e.g., 512 MB) with LRU eviction.

**Filesystem & Indexer:**

* Async crawlers (thread pool) emit **file records** to a local SQLite/duckDB index.
* Watchers (inotify/FSEvents/USN) stream live diffs to update the scene.
* **Schema (simplified):**

  ```sql
  files(path TEXT PRIMARY KEY, parent TEXT, size BIGINT, mtime BIGINT, ctime BIGINT,
        type TEXT, ext TEXT, mode INT, owner TEXT, group TEXT, hash TEXT NULL,
        media_kind TEXT NULL, thumb_key TEXT NULL, tags TEXT NULL);
  ```
* **Hashing:** Opportunistic (idle-time xxhash → sha256 on promote), only for >1MB or by request.

**Actions API (local only):**

```ts
POST /act/archive {paths[], targetDir}
POST /act/compress {paths[], format, level}
POST /act/move {paths[], targetDir}
POST /act/delete {paths[], toVault:true}
POST /act/tag {paths[], add[], remove[]}
POST /dryrun {...same payloads...}
```

All actions return a “plan,” then apply with transactional logging. Vault keeps original paths + checksums.

**Scripting/CLI:**

```bash
filecity scan ~/Projects --focus "*.mp4" --min-size 200MB --log
filecity quest accept "Cull the Cache"
filecity view save "Big Logs" 'ext:log size>100MB age>30d'
```

---

## 9) Interaction Design Details

* **Focus Framing:** On entry to a district, auto-frame top 12 tallest buildings, angled 25° pitch for legibility.
* **Hover Preview:** 250 ms delay; media previews capped at 3s, muted by default.
* **Selection Feedback:** Subtle outline + ground glow ring; multi-select shows total size and count live.
* **Tooltips:** Keyboard hints always visible on first week of use (auto-hide after).
* **Animations:** 200–350 ms eased; respect “Reduced Motion” OS flag.

---

## 10) Game Economy (Optional, Local-Only)

* **Gold = Space Freed:** 1GB → 100 gold;
* **Shop (Cosmetics):** Street trees, fountains, night mode skylines, drone skins.
* **No IAPs by default**; all earnable. (If you ever add cloud services, keep cosmetics strictly local to avoid data concerns.)

---

## 11) Social & Collaboration (Opt-in)

* **Shared Scenes:** Export a **scene snapshot** (metadata + anonymized sizes) as `.filecityscene` to share before/after skyline images.
* **Co-op (Future):** Local network sessions with CRDT log for non-destructive, multi-user planning; “Apply Plan” requires file owner approval per path.

---

## 12) Safety Playbook

* **Two-Stage Destruction:** Delete → Vault → OS Trash (manual).
* **Danger Meter:** When selections include system paths or owner ≠ user, HUD turns amber and actions require extra confirm.
* **Guard Rails:**

  * Never write inside `.git`/`.svn`/`.hg` unless explicitly allowed.
  * Don’t change perms unless asked.
  * Show restore button in Inspector for any item altered in-session.

---

## 13) Performance Budgets (1080p, mid GPU)

* **Draw Calls:** < 2k (instancing target)
* **Triangles:** < 8M on-screen (HLOD)
* **Frame Time:** 8–12 ms GPU, 3–5 ms CPU
* **Scan Rate:** 50k files/minute target with thumbnails deferred

---

## 14) Example Mappings (cheat sheet)

| Attribute   | Visual Encoding                              |
| ----------- | -------------------------------------------- |
| Size        | Height (log10(size bytes) × scale)           |
| Age/Recency | Emissive heat tint                           |
| Type        | Base color family                            |
| Tags        | Small roof flags/decals                      |
| Duplicates  | Purple shimmer & link lines on focus         |
| Read-only   | Padlock badge                                |
| Image       | Actual bitmap as side texture (+ roof close) |
| Video       | Poster, hover flipbook                       |
| Audio       | Roof waveform                                |

---

## 15) Sample Config (`~/.filecity/config.json`)

```json
{
  "rootPaths": ["~/Projects", "~/Pictures", "~/Videos"],
  "heightScale": "log",
  "imageMaxTexture": 1024,
  "preview": { "videoFlipbookMs": 1500, "audioPreviewMs": 1500, "muted": true },
  "safety": { "deleteToVaultDays": 30, "systemPathsProtected": true },
  "theme": "NightViolet",
  "analytics": "local_only"
}
```

---

## 16) MVP Scope (8–10 solid features)

1. Async scan + live watch.
2. 3D city with instanced towers, size→height, type→color.
3. Image textures on buildings; video posters; audio waveforms.
4. Orbit/Fly camera + minimap.
5. Hover inspect + right-side Inspector.
6. Query-select & filter chips.
7. Basic actions: open, reveal, archive, move, delete-to-vault.
8. Undo/Vault with timeline.
9. Daily “Space Hog” quest + XP.
10. Cache/index (SQLite) with thumbnail pipeline.

---

## 17) Nice-to-Haves (Phase 2)

* Deduplicate visual links & one-click resolution.
* Time-lapse skyline (before/after export).
* VR mode (OpenXR) with teleport and grab-scale.
* Object storage bridge (rclone/s3) with stubs in city.
* Procedural ambience: day/night cycle, gentle crowd audio reacts to clutter.


