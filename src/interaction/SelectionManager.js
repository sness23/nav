export class SelectionManager {
    constructor(fileCity) {
        this.fileCity = fileCity;
        this.selected = new Set();
        this.hovered = null;
    }

    select(building, multi = false) {
        if (!multi) {
            this.clearSelection();
        }

        if (this.selected.has(building)) {
            // Deselect if already selected
            building.setSelected(false);
            this.selected.delete(building);
        } else {
            // Select
            this.selected.add(building);
            building.setSelected(true);
        }
    }

    clearSelection() {
        this.selected.forEach(b => b.setSelected(false));
        this.selected.clear();
    }

    setHovered(building) {
        if (this.hovered === building) return;

        // Clear previous hover
        if (this.hovered) {
            this.hovered.setHovered(false);
        }

        this.hovered = building;

        if (building) {
            building.setHovered(true);
        }
    }

    getSelected() {
        return Array.from(this.selected);
    }

    getSelectionStats() {
        const selected = this.getSelected();
        const totalSize = selected.reduce((sum, b) => sum + b.metadata.size, 0);
        return {
            count: selected.length,
            totalSize
        };
    }
}
