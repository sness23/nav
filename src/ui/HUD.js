import { formatBytes } from '../utils/formatters.js';

export class HUD {
    constructor() {
        this.textureMemoryUsage = null;
        this.createElements();
    }

    createElements() {
        // Top bar
        this.topBar = document.getElementById('top-bar');
        if (!this.topBar) {
            this.topBar = document.createElement('div');
            this.topBar.id = 'top-bar';
            document.body.appendChild(this.topBar);
        }

        // Stats display
        this.statsDiv = document.createElement('div');
        this.statsDiv.id = 'city-stats';
        this.topBar.appendChild(this.statsDiv);
    }

    updateStats(stats) {
        let html = `
            <span>Files: ${stats.totalFiles}</span>
            <span>Total Size: ${formatBytes(stats.totalSize)}</span>
        `;

        // Add texture memory if available
        if (this.textureMemoryUsage) {
            const percent = Math.round(this.textureMemoryUsage.percent);
            const color = percent > 80 ? '#ff6b6b' : percent > 50 ? '#ffd93d' : '#6bcf7f';
            html += `
                <span style="color: ${color}">
                    Texture Memory: ${Math.round(this.textureMemoryUsage.current)}MB / ${this.textureMemoryUsage.max}MB (${percent}%)
                </span>
            `;
        }

        this.statsDiv.innerHTML = html;
    }

    updateSelection(selectionStats) {
        if (selectionStats.count > 0) {
            this.statsDiv.innerHTML += `
                <span style="color: yellow"> | Selected: ${selectionStats.count} (${formatBytes(selectionStats.totalSize)})</span>
            `;
        }
    }

    updateTextureMemory(usage) {
        this.textureMemoryUsage = usage;
    }
}
