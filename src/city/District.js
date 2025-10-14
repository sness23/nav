import * as BABYLON from '@babylonjs/core';

export class District {
    constructor(scene, folderPath, metadata, position) {
        this.scene = scene;
        this.path = folderPath;
        this.metadata = metadata;
        this.position = position;
        this.buildings = [];
        this.platform = null;

        this.createPlatform();
    }

    createPlatform() {
        // Create platform for the district
        const size = 10;
        const platform = BABYLON.MeshBuilder.CreateCylinder(`district_${this.path}`, {
            diameter: size,
            height: 0.2,
            tessellation: 24
        }, this.scene);

        platform.position = new BABYLON.Vector3(
            this.position.x,
            0.1,
            this.position.z
        );

        // Platform material
        const material = new BABYLON.StandardMaterial(`districtMat_${this.path}`, this.scene);
        material.diffuseColor = new BABYLON.Color3(0.3, 0.4, 0.3);
        material.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        material.alpha = 0.7;

        platform.material = material;
        this.platform = platform;
    }

    addBuilding(building) {
        this.buildings.push(building);
    }

    dispose() {
        if (this.platform) {
            this.platform.dispose();
        }
        this.buildings.forEach(b => b.dispose());
        this.buildings = [];
    }
}
