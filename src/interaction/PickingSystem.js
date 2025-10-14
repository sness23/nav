export class PickingSystem {
    constructor(scene, camera, fileCity) {
        this.scene = scene;
        this.camera = camera;
        this.fileCity = fileCity;
        this.currentPick = null;
    }

    // Pick at screen coordinates
    pick(x, y) {
        const pickResult = this.scene.pick(x, y);

        if (pickResult.hit && pickResult.pickedMesh) {
            const building = this.fileCity.getBuildingFromMesh(pickResult.pickedMesh);
            return building;
        }

        return null;
    }

    // Update hover state
    updateHover(x, y) {
        const building = this.pick(x, y);
        return building;
    }
}
