export class InputHandler {
    constructor(canvas, pickingSystem, selectionManager) {
        this.canvas = canvas;
        this.pickingSystem = pickingSystem;
        this.selectionManager = selectionManager;
        this.onBuildingClick = null;
        this.onBuildingHover = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Click event
        this.canvas.addEventListener('click', (evt) => {
            const building = this.pickingSystem.pick(evt.clientX, evt.clientY);

            if (building) {
                const multi = evt.ctrlKey || evt.metaKey || evt.shiftKey;
                this.selectionManager.select(building, multi);

                if (this.onBuildingClick) {
                    this.onBuildingClick(building);
                }
            } else {
                this.selectionManager.clearSelection();
            }
        });

        // Hover event
        this.canvas.addEventListener('pointermove', (evt) => {
            const building = this.pickingSystem.updateHover(evt.clientX, evt.clientY);
            this.selectionManager.setHovered(building);

            if (this.onBuildingHover) {
                this.onBuildingHover(building, evt.clientX, evt.clientY);
            }
        });
    }
}
