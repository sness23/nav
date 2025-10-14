import * as BABYLON from '@babylonjs/core';

export class Grid {
    constructor(scene, size = 100) {
        this.scene = scene;
        this.size = size;
        this.createGrid();
    }

    createGrid() {
        // Create ground with grid material
        const ground = BABYLON.MeshBuilder.CreateGround('ground', {
            width: this.size,
            height: this.size,
            subdivisions: 20
        }, this.scene);

        // Create material
        const material = new BABYLON.StandardMaterial('groundMat', this.scene);
        material.diffuseColor = new BABYLON.Color3(0.15, 0.15, 0.15);
        material.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);

        ground.material = material;
        ground.receiveShadows = true;

        this.ground = ground;
    }

    dispose() {
        if (this.ground) {
            this.ground.dispose();
        }
    }
}
