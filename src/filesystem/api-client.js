// API client for communicating with Node.js backend

const API_BASE = 'http://localhost:3001/api';

export class FilecityAPI {
    constructor(baseURL = API_BASE) {
        this.baseURL = baseURL;
    }

    // Helper for fetch requests
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: response.statusText }));
            throw new Error(error.error || 'API request failed');
        }

        return response.json();
    }

    // Health check
    async health() {
        return this.request('/health');
    }

    // Get stats
    async getStats() {
        return this.request('/stats');
    }

    // Get all files
    async getFiles(limit = 10000) {
        return this.request(`/files?limit=${limit}`);
    }

    // Query files with filters
    async queryFiles(filters, limit = 10000) {
        return this.request('/files/query', {
            method: 'POST',
            body: JSON.stringify({ filters, limit })
        });
    }

    // Search files
    async searchFiles(query, limit = 1000) {
        return this.request(`/files/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    }

    // Start full scan
    async startScan(rootPath, options = {}) {
        return this.request('/scan', {
            method: 'POST',
            body: JSON.stringify({ rootPath, options })
        });
    }

    // Quick scan (shallow)
    async quickScan(rootPath) {
        return this.request('/scan/quick', {
            method: 'POST',
            body: JSON.stringify({ rootPath })
        });
    }

    // Cancel scan
    async cancelScan() {
        return this.request('/scan/cancel', {
            method: 'POST'
        });
    }

    // Start watching
    async startWatching(rootPath) {
        return this.request('/watch', {
            method: 'POST',
            body: JSON.stringify({ rootPath })
        });
    }

    // Stop watching
    async stopWatching(rootPath = null) {
        return this.request('/watch/stop', {
            method: 'POST',
            body: JSON.stringify({ rootPath })
        });
    }

    // Get local image URL
    getImageURL(filePath) {
        return `${this.baseURL}/image/${encodeURIComponent(filePath)}`;
    }

    // Get preview URL
    getPreviewURL(filePath) {
        return `${this.baseURL}/preview/${encodeURIComponent(filePath)}`;
    }

    // Clear database
    async clearDatabase() {
        return this.request('/database/clear', {
            method: 'POST'
        });
    }
}

// Default instance
export const api = new FilecityAPI();
