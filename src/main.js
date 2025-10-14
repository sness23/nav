import * as BABYLON from '@babylonjs/core';
import { FileScanner } from './filesystem/scanner.js';
import { Grid } from './city/Grid.js';
import { FileCity } from './city/FileCity.js';
import { CameraController } from './camera/CameraController.js';
import { SelectionManager } from './interaction/SelectionManager.js';
import { PickingSystem } from './interaction/PickingSystem.js';
import { InputHandler } from './interaction/InputHandler.js';
import { HUD } from './ui/HUD.js';
import { Tooltip } from './ui/Tooltip.js';
import { Inspector } from './ui/Inspector.js';
import { TextureCache } from './rendering/TextureCache.js';
import { api } from './filesystem/api-client.js';

class FileCityApp {
    constructor() {
        this.canvas = document.getElementById('renderCanvas');
        this.init();
    }

    async init() {
        // Create Babylon engine
        this.engine = new BABYLON.Engine(this.canvas, true);

        // Create scene
        this.scene = new BABYLON.Scene(this.engine);
        this.scene.clearColor = new BABYLON.Color4(0.05, 0.05, 0.1, 1.0);

        // Add lights
        const light = new BABYLON.HemisphericLight('light', new BABYLON.Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        const dirLight = new BABYLON.DirectionalLight('dirLight', new BABYLON.Vector3(-1, -2, -1), this.scene);
        dirLight.position = new BABYLON.Vector3(20, 40, 20);
        dirLight.intensity = 0.5;

        // Create grid
        this.grid = new Grid(this.scene);

        // Create camera controller
        this.cameraController = new CameraController(this.scene, this.canvas);

        // Create texture cache
        this.textureCache = new TextureCache(this.scene, 512); // 512MB limit

        // Create file city
        this.fileCity = new FileCity(this.scene, this.textureCache);

        // Create interaction systems
        this.selectionManager = new SelectionManager(this.fileCity);
        this.pickingSystem = new PickingSystem(
            this.scene,
            this.cameraController.getActiveCamera(),
            this.fileCity
        );

        // Create UI
        this.hud = new HUD();
        this.tooltip = new Tooltip();
        this.inspector = new Inspector();

        // Setup input handler
        this.inputHandler = new InputHandler(
            this.canvas,
            this.pickingSystem,
            this.selectionManager
        );

        // Handle hover for tooltip
        this.inputHandler.onBuildingHover = (building, x, y) => {
            if (building) {
                this.tooltip.show(building, x, y);
            } else {
                this.tooltip.hide();
            }
        };

        // Handle click for inspector
        this.inputHandler.onBuildingClick = (building) => {
            this.inspector.show(building);
            this.updateHUD();
        };

        // Load mock data
        await this.loadData();

        // Setup texture cache memory updates
        this.textureCache.onMemoryUpdate((usage) => {
            this.hud.updateTextureMemory(usage);
            this.updateHUD();
        });

        // Update HUD
        this.updateHUD();

        // Setup keyboard shortcuts
        this.setupKeyboard();

        // Start render loop
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.engine.resize();
        });

        console.log('FileCityApp initialized!');
        console.log('Controls:');
        console.log('- Right Mouse: Orbit camera');
        console.log('- Middle Mouse: Pan');
        console.log('- Scroll: Zoom');
        console.log('- Click: Select building');
        console.log('- Ctrl+Click: Multi-select');
        console.log('- F: Switch to fly mode (WASD to move, QE for up/down)');
        console.log('- O: Switch to orbit mode');
        console.log('- I: Toggle inspector');
    }

    async loadData() {
        // Try to connect to API server
        try {
            const health = await api.health();
            console.log('✅ Connected to API server');

            // Try to get existing files from database
            const result = await api.getFiles(100);

            if (result.count > 0) {
                console.log(`📂 Loaded ${result.count} files from database`);
                this.fileCity.loadFiles(result.files);
            } else {
                console.log('📂 No files in database, scanning...');
                // Prompt user for directory to scan
                const scanPath = prompt('Enter directory to scan:', process.env.HOME || '.');
                if (scanPath) {
                    await api.startScan(scanPath, { maxFiles: 1000, maxDepth: 3 });
                    console.log('🔍 Scan started in background...');

                    // Wait a bit and load initial results
                    setTimeout(async () => {
                        const result = await api.getFiles(100);
                        this.fileCity.loadFiles(result.files);
                        this.updateHUD();
                    }, 3000);
                }
            }
        } catch (err) {
            // Fallback to mock data if API unavailable
            console.warn('⚠️  API server not available, using mock data');
            console.log('To use real filesystem: Run `npm run dev` to start both server and client');

            const scanner = new FileScanner();
            const files = await scanner.scanMock('/home/user/projects');
            this.fileCity.loadFiles(files);
        }
    }

    updateHUD() {
        const stats = this.fileCity.getStats();
        this.hud.updateStats(stats);

        const selectionStats = this.selectionManager.getSelectionStats();
        this.hud.updateSelection(selectionStats);
    }

    setupKeyboard() {
        window.addEventListener('keydown', (evt) => {
            // F - Fly mode
            if (evt.key === 'f' || evt.key === 'F') {
                this.cameraController.setMode('fly');
                console.log('Switched to fly mode (WASD + QE)');
            }

            // O - Orbit mode
            if (evt.key === 'o' || evt.key === 'O') {
                this.cameraController.setMode('orbit');
                console.log('Switched to orbit mode');
            }

            // I - Toggle inspector
            if (evt.key === 'i' || evt.key === 'I') {
                this.inspector.toggle();
            }

            // Escape - Clear selection
            if (evt.key === 'Escape') {
                this.selectionManager.clearSelection();
                this.inspector.hide();
                this.updateHUD();
            }
        });
    }
}

// Start the app
new FileCityApp();
