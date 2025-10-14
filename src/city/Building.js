import * as BABYLON from '@babylonjs/core';
import { calculateHeight } from '../utils/math.js';
import { getColorForType } from '../utils/colors.js';
import { isImage } from '../filesystem/types.js';

export class Building {
    constructor(scene, fileRecord, position, textureCache = null) {
        this.scene = scene;
        this.metadata = fileRecord;
        this.position = position;
        this.mesh = null;
        this.selected = false;
        this.textureCache = textureCache;
        this.imageTexture = null;
        this.hasImageTexture = false;

        this.createMesh();
    }

    createMesh() {
        const height = calculateHeight(this.metadata.size);
        const width = 0.8;
        const depth = 0.8;

        // Create box mesh
        this.mesh = BABYLON.MeshBuilder.CreateBox(`building_${this.metadata.name}`, {
            width: width,
            height: height,
            depth: depth
        }, this.scene);

        // Position
        this.mesh.position = new BABYLON.Vector3(
            this.position.x,
            height / 2, // raise so bottom is at y=0
            this.position.z
        );

        // Store reference to this Building in the mesh
        this.mesh.metadata = { building: this };

        // Setup material
        this.setupMaterial();
    }

    setupMaterial() {
        const material = new BABYLON.StandardMaterial(`mat_${this.metadata.name}`, this.scene);

        // Base color from file type
        const baseColor = getColorForType(this.metadata.type);
        material.diffuseColor = baseColor;
        material.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);

        // Add slight emissive for better visibility
        material.emissiveColor = baseColor.scale(0.1);

        this.mesh.material = material;
        this.baseMaterial = material;

        // If this is an image file, load texture
        if (isImage(this.metadata.name) && this.textureCache) {
            this.loadImageTexture();
        }
    }

    // Load image texture asynchronously
    async loadImageTexture() {
        try {
            // Check if we have an imagePath in metadata (for mock data, we'll generate it)
            const imagePath = this.metadata.imagePath || this.generateMockImagePath();

            // Load texture from cache
            const texture = await this.textureCache.load(imagePath);

            // Apply texture to material
            this.applyImageTexture(texture);
        } catch (err) {
            console.warn(`Failed to load texture for ${this.metadata.name}:`, err);
        }
    }

    // Generate mock image path for demo
    generateMockImagePath() {
        // Try to use local image if path exists, otherwise use placeholder
        if (this.metadata.path && this.metadata.path.startsWith('/')) {
            // Real filesystem path - use API endpoint
            return `http://localhost:3001/api/image/${encodeURIComponent(this.metadata.path)}`;
        } else {
            // Mock data - use placeholder service
            return `https://picsum.photos/seed/${this.hashString(this.metadata.path)}/512/512`;
        }
    }

    // Hash string for consistent random images
    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash = hash & hash;
        }
        return Math.abs(hash);
    }

    // Apply image texture to the largest face
    applyImageTexture(texture) {
        if (!texture || !this.baseMaterial) return;

        this.imageTexture = texture;
        this.hasImageTexture = true;

        // Apply texture to diffuse channel
        this.baseMaterial.diffuseTexture = texture;

        // Reduce base color when texture is present
        const baseColor = getColorForType(this.metadata.type);
        this.baseMaterial.diffuseColor = baseColor.scale(0.3);

        // Add slight emissive to make images pop
        this.baseMaterial.emissiveTexture = texture;
        this.baseMaterial.emissiveColor = new BABYLON.Color3(1, 1, 1).scale(0.2);

        // Update current material if selected/hovered
        if (this.selected || this.mesh.material !== this.baseMaterial) {
            this.refreshMaterialState();
        }
    }

    // Refresh material state (after texture load)
    refreshMaterialState() {
        if (this.selected) {
            this.setSelected(true);
        }
    }

    setSelected(selected) {
        this.selected = selected;

        if (selected) {
            // Highlight material
            const highlightMat = new BABYLON.StandardMaterial(`highlight_${this.metadata.name}`, this.scene);
            const baseColor = getColorForType(this.metadata.type);
            highlightMat.diffuseColor = baseColor.scale(1.3);
            highlightMat.emissiveColor = new BABYLON.Color3(1, 1, 0).scale(0.3);

            // Copy texture if present
            if (this.hasImageTexture && this.imageTexture) {
                highlightMat.diffuseTexture = this.imageTexture;
                highlightMat.emissiveTexture = this.imageTexture;
                highlightMat.diffuseColor = baseColor.scale(0.5);
            }

            this.mesh.material = highlightMat;
        } else {
            // Restore base material
            this.mesh.material = this.baseMaterial;
        }
    }

    setHovered(hovered) {
        if (hovered && !this.selected) {
            const hoverMat = new BABYLON.StandardMaterial(`hover_${this.metadata.name}`, this.scene);
            const baseColor = getColorForType(this.metadata.type);
            hoverMat.diffuseColor = baseColor.scale(1.2);
            hoverMat.emissiveColor = baseColor.scale(0.2);

            // Copy texture if present
            if (this.hasImageTexture && this.imageTexture) {
                hoverMat.diffuseTexture = this.imageTexture;
                hoverMat.emissiveTexture = this.imageTexture;
                hoverMat.diffuseColor = baseColor.scale(0.4);
            }

            this.mesh.material = hoverMat;
        } else if (!this.selected) {
            this.mesh.material = this.baseMaterial;
        }
    }

    dispose() {
        if (this.mesh) {
            this.mesh.dispose();
        }
    }
}
