import * as BABYLON from '@babylonjs/core';

export class CameraController {
    constructor(scene, canvas) {
        this.scene = scene;
        this.canvas = canvas;
        this.currentMode = 'orbit';

        this.setupOrbitCamera();
        this.setupFlyCamera();

        // Start with orbit mode
        this.setMode('orbit');
    }

    setupOrbitCamera() {
        this.orbitCamera = new BABYLON.ArcRotateCamera(
            'orbitCamera',
            -Math.PI / 2,
            Math.PI / 3,
            30,
            new BABYLON.Vector3(0, 0, 0),
            this.scene
        );

        this.orbitCamera.lowerRadiusLimit = 5;
        this.orbitCamera.upperRadiusLimit = 100;
        this.orbitCamera.wheelPrecision = 50;
        this.orbitCamera.panningSensibility = 50;
    }

    setupFlyCamera() {
        this.flyCamera = new BABYLON.UniversalCamera(
            'flyCamera',
            new BABYLON.Vector3(0, 10, -20),
            this.scene
        );

        this.flyCamera.speed = 0.5;
        this.flyCamera.keysUp = [87]; // W
        this.flyCamera.keysDown = [83]; // S
        this.flyCamera.keysLeft = [65]; // A
        this.flyCamera.keysRight = [68]; // D
        this.flyCamera.keysUpward = [69]; // E
        this.flyCamera.keysDownward = [81]; // Q

        this.flyCamera.angularSensibility = 2000;
    }

    setMode(mode) {
        this.currentMode = mode;

        if (mode === 'orbit') {
            this.scene.activeCamera = this.orbitCamera;
            this.orbitCamera.attachControl(this.canvas, true);
            this.flyCamera.detachControl();
        } else if (mode === 'fly') {
            this.scene.activeCamera = this.flyCamera;
            this.flyCamera.attachControl(this.canvas, true);
            this.orbitCamera.detachControl();
        }
    }

    getActiveCamera() {
        return this.scene.activeCamera;
    }

    // Focus on a position
    focusOn(target, distance = 15) {
        if (this.currentMode === 'orbit') {
            BABYLON.Animation.CreateAndStartAnimation(
                'focusAnim',
                this.orbitCamera,
                'target',
                60,
                60,
                this.orbitCamera.target,
                target,
                BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
            );

            BABYLON.Animation.CreateAndStartAnimation(
                'radiusAnim',
                this.orbitCamera,
                'radius',
                60,
                60,
                this.orbitCamera.radius,
                distance,
                BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
            );
        }
    }
}
