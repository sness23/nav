import chokidar from 'chokidar';
import path from 'path';
import fs from 'fs/promises';
import { getFileType } from '../src/filesystem/types.js';

export class FileWatcher {
    constructor(database) {
        this.db = database;
        this.watchers = new Map();
        this.listeners = new Set();
    }

    // Watch a directory for changes
    watch(rootPath, options = {}) {
        const {
            ignored = [/node_modules/, /\.git/, /\.cache/],
            persistent = true,
            ignoreInitial = true
        } = options;

        if (this.watchers.has(rootPath)) {
            console.log(`Already watching ${rootPath}`);
            return;
        }

        const watcher = chokidar.watch(rootPath, {
            ignored,
            persistent,
            ignoreInitial,
            depth: 5,
            awaitWriteFinish: {
                stabilityThreshold: 500,
                pollInterval: 100
            }
        });

        // File added
        watcher.on('add', async (filePath) => {
            try {
                const stats = await fs.stat(filePath);
                const fileRecord = {
                    path: filePath,
                    parent: path.dirname(filePath),
                    name: path.basename(filePath),
                    size: stats.size,
                    mtime: stats.mtimeMs,
                    ctime: stats.ctimeMs,
                    type: getFileType(filePath),
                    ext: path.extname(filePath).slice(1),
                    isDir: false
                };

                this.db.upsertFile(fileRecord);
                this.notify({ type: 'add', file: fileRecord });
            } catch (err) {
                console.warn(`Cannot stat ${filePath}:`, err.message);
            }
        });

        // File changed
        watcher.on('change', async (filePath) => {
            try {
                const stats = await fs.stat(filePath);
                const fileRecord = {
                    path: filePath,
                    parent: path.dirname(filePath),
                    name: path.basename(filePath),
                    size: stats.size,
                    mtime: stats.mtimeMs,
                    ctime: stats.ctimeMs,
                    type: getFileType(filePath),
                    ext: path.extname(filePath).slice(1),
                    isDir: false
                };

                this.db.upsertFile(fileRecord);
                this.notify({ type: 'change', file: fileRecord });
            } catch (err) {
                console.warn(`Cannot stat ${filePath}:`, err.message);
            }
        });

        // File deleted
        watcher.on('unlink', (filePath) => {
            this.db.deleteFile(filePath);
            this.notify({ type: 'delete', path: filePath });
        });

        // Directory added
        watcher.on('addDir', async (dirPath) => {
            try {
                const stats = await fs.stat(dirPath);
                const fileRecord = {
                    path: dirPath,
                    parent: path.dirname(dirPath),
                    name: path.basename(dirPath),
                    size: 0,
                    mtime: stats.mtimeMs,
                    ctime: stats.ctimeMs,
                    type: 'folder',
                    ext: null,
                    isDir: true
                };

                this.db.upsertFile(fileRecord);
                this.notify({ type: 'addDir', file: fileRecord });
            } catch (err) {
                console.warn(`Cannot stat ${dirPath}:`, err.message);
            }
        });

        // Directory deleted
        watcher.on('unlinkDir', (dirPath) => {
            this.db.deleteFile(dirPath);
            this.notify({ type: 'deleteDir', path: dirPath });
        });

        // Ready
        watcher.on('ready', () => {
            console.log(`Watcher ready for ${rootPath}`);
        });

        // Error
        watcher.on('error', (err) => {
            console.error(`Watcher error for ${rootPath}:`, err);
        });

        this.watchers.set(rootPath, watcher);
    }

    // Stop watching a directory
    unwatch(rootPath) {
        const watcher = this.watchers.get(rootPath);
        if (watcher) {
            watcher.close();
            this.watchers.delete(rootPath);
            console.log(`Stopped watching ${rootPath}`);
        }
    }

    // Stop all watchers
    unwatchAll() {
        for (const [rootPath, watcher] of this.watchers) {
            watcher.close();
        }
        this.watchers.clear();
    }

    // Subscribe to file system events
    subscribe(callback) {
        this.listeners.add(callback);
        return () => this.listeners.delete(callback);
    }

    // Notify all listeners
    notify(event) {
        this.listeners.forEach(callback => callback(event));
    }
}
