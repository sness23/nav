import * as fs from 'fs';
import * as path from 'path';
import { getFileType } from './types.js';

// Simple filesystem scanner (browser-compatible mock for now)
export class FileScanner {
    constructor() {
        this.files = [];
    }

    // Generate mock filesystem data for testing
    async scanMock(rootPath) {
        const mockFiles = [
            { name: 'README.md', size: 1024, type: 'docs', isDir: false },
            { name: 'package.json', size: 512, type: 'code', isDir: false },
            { name: 'main.js', size: 2048, type: 'code', isDir: false },
            { name: 'style.css', size: 768, type: 'code', isDir: false },
            { name: 'image.png', size: 45000, type: 'media', isDir: false },
            { name: 'video.mp4', size: 5000000, type: 'media', isDir: false },
            { name: 'archive.zip', size: 1000000, type: 'archive', isDir: false },
            { name: 'data.db', size: 50000, type: 'binary', isDir: false },
        ];

        // Create more varied sizes
        const files = [];
        for (let i = 0; i < 50; i++) {
            const templates = mockFiles;
            const template = templates[i % templates.length];
            const sizeMult = Math.random() * 10 + 0.1;

            files.push({
                path: `${rootPath}/${template.name}_${i}`,
                parent: rootPath,
                name: `${template.name}_${i}`,
                size: Math.floor(template.size * sizeMult),
                mtime: Date.now() - Math.random() * 86400000 * 30, // random within 30 days
                ctime: Date.now() - Math.random() * 86400000 * 60,
                type: template.type,
                ext: template.name.split('.').pop(),
                isDir: false
            });
        }

        return files;
    }

    // Scan actual directory (Node.js only)
    async scan(rootPath, options = {}) {
        const { maxDepth = 5, maxFiles = 10000 } = options;
        const files = [];

        const scanDir = async (dirPath, depth = 0) => {
            if (depth > maxDepth || files.length >= maxFiles) return;

            try {
                const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

                for (const entry of entries) {
                    const fullPath = path.join(dirPath, entry.name);

                    try {
                        const stats = await fs.promises.stat(fullPath);

                        const fileRecord = {
                            path: fullPath,
                            parent: dirPath,
                            name: entry.name,
                            size: stats.size,
                            mtime: stats.mtimeMs,
                            ctime: stats.ctimeMs,
                            type: entry.isDirectory() ? 'folder' : getFileType(entry.name),
                            ext: entry.name.split('.').pop(),
                            isDir: entry.isDirectory()
                        };

                        files.push(fileRecord);

                        if (entry.isDirectory()) {
                            await scanDir(fullPath, depth + 1);
                        }
                    } catch (err) {
                        // Skip files we can't access
                        console.warn(`Cannot access ${fullPath}:`, err.message);
                    }

                    if (files.length >= maxFiles) break;
                }
            } catch (err) {
                console.warn(`Cannot read directory ${dirPath}:`, err.message);
            }
        };

        await scanDir(rootPath);
        return files;
    }
}
