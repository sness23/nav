import { formatBytes, formatDate } from '../utils/formatters.js';

export class Tooltip {
    constructor() {
        this.createTooltip();
    }

    createTooltip() {
        this.element = document.createElement('div');
        this.element.id = 'tooltip';
        this.element.style.display = 'none';
        document.body.appendChild(this.element);
    }

    show(building, x, y) {
        if (!building) {
            this.hide();
            return;
        }

        const meta = building.metadata;
        const info = `
            <div class="tooltip-content">
                <div class="tooltip-name">${meta.name}</div>
                <div class="tooltip-info">
                    <div>Type: ${meta.type}</div>
                    <div>Size: ${formatBytes(meta.size)}</div>
                    <div>Modified: ${formatDate(meta.mtime)}</div>
                </div>
            </div>
        `;

        this.element.innerHTML = info;
        this.element.style.left = (x + 15) + 'px';
        this.element.style.top = (y + 15) + 'px';
        this.element.style.display = 'block';
    }

    hide() {
        this.element.style.display = 'none';
    }
}
