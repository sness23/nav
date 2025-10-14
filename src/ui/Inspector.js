import { formatBytes, formatDate } from '../utils/formatters.js';

export class Inspector {
    constructor() {
        this.createPanel();
    }

    createPanel() {
        this.panel = document.getElementById('inspector-panel');
        if (!this.panel) {
            this.panel = document.createElement('div');
            this.panel.id = 'inspector-panel';
            this.panel.className = 'hidden';
            document.body.appendChild(this.panel);
        }
    }

    show(building) {
        if (!building) {
            this.hide();
            return;
        }

        const meta = building.metadata;

        this.panel.innerHTML = `
            <div class="inspector-content">
                <h3>${meta.name}</h3>
                <div class="inspector-section">
                    <h4>Information</h4>
                    <table>
                        <tr><td>Type:</td><td>${meta.type}</td></tr>
                        <tr><td>Size:</td><td>${formatBytes(meta.size)}</td></tr>
                        <tr><td>Modified:</td><td>${formatDate(meta.mtime)}</td></tr>
                        <tr><td>Path:</td><td class="path">${meta.path}</td></tr>
                    </table>
                </div>
                <div class="inspector-section">
                    <h4>Actions</h4>
                    <button onclick="alert('Open: ${meta.path}')">Open</button>
                    <button onclick="alert('Reveal: ${meta.path}')">Reveal in Explorer</button>
                </div>
            </div>
        `;

        this.panel.classList.remove('hidden');
    }

    hide() {
        this.panel.classList.add('hidden');
    }

    toggle() {
        this.panel.classList.toggle('hidden');
    }
}
