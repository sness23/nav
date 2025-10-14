import fs from 'fs/promises';
import path from 'path';
import { getFileType } from '../src/filesystem/types.js';

export class RealFileScanner {
    constructor(database) {
        this.db = database;
        this.scanning = false;
        this.cancelled = false;
    }

    // Scan directory recursively
    async scan(rootPath, options = {}) {
        const {
            maxDepth = 5,
            maxFiles = 100000,
            onProgress = null,
            skipHidden = true,
            skipNodeModules = true
        } = options;

        this.scanning = true;
        this.cancelled = false;

        // Create scan session
        const sessionId = this.db.createScanSession(rootPath);

        const files = [];
        let scannedCount = 0;

        const scanDir = async (dirPath, depth = 0) => {
            if (this.cancelled || depth > maxDepth || scannedCount >= maxFiles) {
                return;
            }

            try {
                const entries = await fs.readdir(dirPath, { withFileTypes: true });

                for (const entry of entries) {
                    if (this.cancelled || scannedCount >= maxFiles) break;

                    // Skip hidden files if requested
                    if (skipHidden && entry.name.startsWith('.')) continue;

                    // Skip node_modules if requested
                    if (skipNodeModules && entry.name === 'node_modules') continue;

                    const fullPath = path.join(dirPath, entry.name);

                    try {
                        const stats = await fs.stat(fullPath);

                        const fileRecord = {
                            path: fullPath,
                            parent: dirPath,
                            name: entry.name,
                            size: stats.size,
                            mtime: stats.mtimeMs,
                            ctime: stats.ctimeMs,
                            type: entry.isDirectory() ? 'folder' : getFileType(entry.name),
                            ext: entry.isDirectory() ? null : path.extname(entry.name).slice(1),
                            isDir: entry.isDirectory()
                        };

                        files.push(fileRecord);
                        scannedCount++;

                        // Batch insert every 1000 files
                        if (files.length >= 1000) {
                            this.db.upsertFiles(files);
                            files.length = 0;

                            // Progress callback
                            if (onProgress) {
                                onProgress({
                                    scanned: scannedCount,
                                    current: fullPath
                                });
                            }
                        }

                        // Recurse into directories
                        if (entry.isDirectory()) {
                            await scanDir(fullPath, depth + 1);
                        }
                    } catch (err) {
                        // Skip files we can't access
                        console.warn(`Cannot access ${fullPath}:`, err.message);
                    }
                }
            } catch (err) {
                console.warn(`Cannot read directory ${dirPath}:`, err.message);
            }
        };

        // Start scanning
        await scanDir(rootPath);

        // Insert remaining files
        if (files.length > 0) {
            this.db.upsertFiles(files);
        }

        // Update scan session
        this.db.updateScanSession(sessionId, {
            endTime: Date.now(),
            filesScanned: scannedCount,
            status: this.cancelled ? 'cancelled' : 'completed'
        });

        this.scanning = false;

        return {
            sessionId,
            scanned: scannedCount,
            cancelled: this.cancelled
        };
    }

    // Cancel ongoing scan
    cancel() {
        this.cancelled = true;
    }

    // Quick scan (shallow, fast)
    async quickScan(rootPath) {
        const files = [];

        try {
            const entries = await fs.readdir(rootPath, { withFileTypes: true });

            for (const entry of entries) {
                if (entry.name.startsWith('.')) continue;

                const fullPath = path.join(rootPath, entry.name);

                try {
                    const stats = await fs.stat(fullPath);

                    files.push({
                        path: fullPath,
                        parent: rootPath,
                        name: entry.name,
                        size: stats.size,
                        mtime: stats.mtimeMs,
                        ctime: stats.ctimeMs,
                        type: entry.isDirectory() ? 'folder' : getFileType(entry.name),
                        ext: entry.isDirectory() ? null : path.extname(entry.name).slice(1),
                        isDir: entry.isDirectory()
                    });
                } catch (err) {
                    console.warn(`Cannot access ${fullPath}:`, err.message);
                }
            }
        } catch (err) {
            console.error(`Cannot read directory ${rootPath}:`, err.message);
        }

        return files;
    }
}
