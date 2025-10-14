import * as BABYLON from '@babylonjs/core';

export class TextureCache {
    constructor(scene, maxMemoryMB = 512) {
        this.scene = scene;
        this.cache = new Map(); // path -> { texture, sizeMB, lastUsed }
        this.lru = []; // Array of paths in LRU order
        this.currentMemoryMB = 0;
        this.maxMemoryMB = maxMemoryMB;
        this.loadingQueue = new Set();
        this.listeners = new Set(); // For memory updates
    }

    // Get current memory usage
    getMemoryUsage() {
        return {
            current: this.currentMemoryMB,
            max: this.maxMemoryMB,
            percent: (this.currentMemoryMB / this.maxMemoryMB) * 100,
            cached: this.cache.size
        };
    }

    // Subscribe to memory updates
    onMemoryUpdate(callback) {
        this.listeners.add(callback);
        return () => this.listeners.delete(callback);
    }

    // Notify listeners of memory change
    notifyMemoryUpdate() {
        const usage = this.getMemoryUsage();
        this.listeners.forEach(cb => cb(usage));
    }

    // Estimate texture size in MB
    estimateSize(texture) {
        if (!texture) return 0;
        const size = texture.getSize();
        // Rough estimate: width * height * 4 bytes (RGBA) / (1024 * 1024)
        return (size.width * size.height * 4) / (1024 * 1024);
    }

    // Load texture (async)
    async load(imagePath, maxSize = 1024) {
        // Check cache
        if (this.cache.has(imagePath)) {
            this.touch(imagePath);
            return this.cache.get(imagePath).texture;
        }

        // Avoid duplicate loads
        if (this.loadingQueue.has(imagePath)) {
            // Wait for existing load
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (this.cache.has(imagePath)) {
                        clearInterval(checkInterval);
                        resolve(this.cache.get(imagePath).texture);
                    }
                }, 100);
            });
        }

        this.loadingQueue.add(imagePath);

        try {
            // Load texture
            const texture = await this.loadTexture(imagePath, maxSize);
            const sizeMB = this.estimateSize(texture);

            // Evict if needed
            while (this.currentMemoryMB + sizeMB > this.maxMemoryMB && this.lru.length > 0) {
                this.evict();
            }

            // Add to cache
            this.cache.set(imagePath, {
                texture,
                sizeMB,
                lastUsed: Date.now()
            });
            this.lru.push(imagePath);
            this.currentMemoryMB += sizeMB;

            this.notifyMemoryUpdate();
            return texture;
        } finally {
            this.loadingQueue.delete(imagePath);
        }
    }

    // Actually load the texture
    async loadTexture(path, maxSize) {
        return new Promise((resolve, reject) => {
            // For now, create a procedural texture as placeholder
            // In real implementation, this would load from file system
            const texture = new BABYLON.Texture(path, this.scene, {
                onLoad: () => resolve(texture),
                onError: () => {
                    // Fallback to colored texture
                    const fallback = this.createFallbackTexture(path);
                    resolve(fallback);
                }
            });
        });
    }

    // Create fallback texture for missing images
    createFallbackTexture(path) {
        const dynamicTexture = new BABYLON.DynamicTexture(
            `fallback_${path}`,
            { width: 256, height: 256 },
            this.scene
        );

        const ctx = dynamicTexture.getContext();

        // Create gradient based on filename hash
        const hash = this.hashString(path);
        const hue = hash % 360;

        const gradient = ctx.createLinearGradient(0, 0, 256, 256);
        gradient.addColorStop(0, `hsl(${hue}, 70%, 60%)`);
        gradient.addColorStop(1, `hsl(${hue + 30}, 70%, 40%)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);

        // Add icon or text
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🖼️', 128, 128);

        dynamicTexture.update();
        return dynamicTexture;
    }

    // Simple string hash
    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash = hash & hash;
        }
        return Math.abs(hash);
    }

    // Touch (update LRU)
    touch(path) {
        const index = this.lru.indexOf(path);
        if (index > -1) {
            this.lru.splice(index, 1);
            this.lru.push(path);
        }

        const entry = this.cache.get(path);
        if (entry) {
            entry.lastUsed = Date.now();
        }
    }

    // Evict least recently used
    evict() {
        if (this.lru.length === 0) return;

        const path = this.lru.shift();
        const entry = this.cache.get(path);

        if (entry) {
            entry.texture.dispose();
            this.currentMemoryMB -= entry.sizeMB;
            this.cache.delete(path);
            this.notifyMemoryUpdate();
        }
    }

    // Clear all
    clear() {
        this.cache.forEach(entry => entry.texture.dispose());
        this.cache.clear();
        this.lru = [];
        this.currentMemoryMB = 0;
        this.notifyMemoryUpdate();
    }

    // Get cache stats
    getStats() {
        return {
            size: this.cache.size,
            memoryMB: this.currentMemoryMB,
            maxMemoryMB: this.maxMemoryMB,
            utilization: (this.currentMemoryMB / this.maxMemoryMB) * 100,
            loading: this.loadingQueue.size
        };
    }
}
