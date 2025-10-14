import { District } from './District.js';
import { Building } from './Building.js';
import { gridLayout } from './layout.js';

export class FileCity {
    constructor(scene, textureCache = null) {
        this.scene = scene;
        this.districts = new Map();
        this.buildings = new Map();
        this.textureCache = textureCache;
    }

    // Load files and create buildings
    loadFiles(files) {
        // Clear existing
        this.clear();

        // Create buildings for all files
        const positions = gridLayout(files, 0, 0, 1.5);

        files.forEach((fileRecord, index) => {
            const building = new Building(
                this.scene,
                fileRecord,
                positions[index],
                this.textureCache
            );

            this.buildings.set(fileRecord.path, building);
        });
    }

    // Get building by mesh
    getBuildingFromMesh(mesh) {
        if (mesh && mesh.metadata && mesh.metadata.building) {
            return mesh.metadata.building;
        }
        return null;
    }

    // Get all buildings
    getAllBuildings() {
        return Array.from(this.buildings.values());
    }

    // Clear all
    clear() {
        this.districts.forEach(d => d.dispose());
        this.buildings.forEach(b => b.dispose());
        this.districts.clear();
        this.buildings.clear();
    }

    // Get stats
    getStats() {
        const buildings = this.getAllBuildings();
        const totalSize = buildings.reduce((sum, b) => sum + b.metadata.size, 0);
        const totalFiles = buildings.length;

        return {
            totalFiles,
            totalSize
        };
    }
}
