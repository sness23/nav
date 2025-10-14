import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import mime from 'mime-types';
import { FileDatabase } from './database.js';
import { RealFileScanner } from './scanner.js';
import { FileWatcher } from './watcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
const database = new FileDatabase();
const scanner = new RealFileScanner(database);
const watcher = new FileWatcher(database);

// Default scan directory (user's home or project root)
const DEFAULT_SCAN_PATH = process.env.HOME || process.cwd();

console.log(`Filecity API Server`);
console.log(`Default scan path: ${DEFAULT_SCAN_PATH}`);

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
});

// Get stats
app.get('/api/stats', (req, res) => {
    try {
        const stats = database.getStats();
        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all files
app.get('/api/files', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10000;
        const files = database.getAllFiles(limit);
        res.json({ files, count: files.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Query files with filters
app.post('/api/files/query', (req, res) => {
    try {
        const { filters, limit } = req.body;
        const files = database.queryFiles(filters, limit);
        res.json({ files, count: files.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Search files
app.get('/api/files/search', (req, res) => {
    try {
        const query = req.query.q || '';
        const limit = parseInt(req.query.limit) || 1000;
        const files = database.searchFiles(query, limit);
        res.json({ files, count: files.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start scan
app.post('/api/scan', async (req, res) => {
    try {
        const { rootPath = DEFAULT_SCAN_PATH, options = {} } = req.body;

        if (scanner.scanning) {
            return res.status(409).json({ error: 'Scan already in progress' });
        }

        // Start scan in background
        scanner.scan(rootPath, {
            ...options,
            onProgress: (progress) => {
                // Could use WebSocket here for real-time updates
                console.log(`Scanning: ${progress.scanned} files, current: ${progress.current}`);
            }
        }).then(result => {
            console.log(`Scan completed: ${result.scanned} files`);
        }).catch(err => {
            console.error(`Scan error:`, err);
        });

        res.json({ message: 'Scan started', rootPath });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Quick scan (shallow)
app.post('/api/scan/quick', async (req, res) => {
    try {
        const { rootPath = DEFAULT_SCAN_PATH } = req.body;
        const files = await scanner.quickScan(rootPath);
        res.json({ files, count: files.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Cancel scan
app.post('/api/scan/cancel', (req, res) => {
    scanner.cancel();
    res.json({ message: 'Scan cancelled' });
});

// Start watching
app.post('/api/watch', (req, res) => {
    try {
        const { rootPath = DEFAULT_SCAN_PATH } = req.body;
        watcher.watch(rootPath);
        res.json({ message: 'Watching started', rootPath });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Stop watching
app.post('/api/watch/stop', (req, res) => {
    try {
        const { rootPath } = req.body;
        if (rootPath) {
            watcher.unwatch(rootPath);
        } else {
            watcher.unwatchAll();
        }
        res.json({ message: 'Watching stopped' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Serve local images
app.get('/api/image/*', (req, res) => {
    try {
        // Get file path from URL (everything after /api/image/)
        const filePath = decodeURIComponent(req.params[0]);

        // Security check - prevent directory traversal
        const realPath = path.resolve(filePath);
        if (!fs.existsSync(realPath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Check if it's an image
        const mimeType = mime.lookup(realPath);
        if (!mimeType || !mimeType.startsWith('image/')) {
            return res.status(400).json({ error: 'Not an image file' });
        }

        // Read and send file
        const fileStream = fs.createReadStream(realPath);
        res.setHeader('Content-Type', mimeType);
        res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
        fileStream.pipe(res);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get file preview/thumbnail
app.get('/api/preview/*', (req, res) => {
    try {
        const filePath = decodeURIComponent(req.params[0]);
        const realPath = path.resolve(filePath);

        if (!fs.existsSync(realPath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // For now, just serve the file directly
        // TODO: Generate thumbnails for images, video posters, etc.
        const mimeType = mime.lookup(realPath);
        res.setHeader('Content-Type', mimeType || 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=86400');

        const fileStream = fs.createReadStream(realPath);
        fileStream.pipe(res);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Clear database
app.post('/api/database/clear', (req, res) => {
    try {
        database.clearFiles();
        res.json({ message: 'Database cleared' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`✨ Filecity API server running on http://localhost:${PORT}`);
    console.log(`📁 Database: data/filecity.db`);
    console.log(`🔍 Ready to scan filesystem`);
    console.log('');
    console.log('Endpoints:');
    console.log(`  GET  /api/health`);
    console.log(`  GET  /api/stats`);
    console.log(`  GET  /api/files`);
    console.log(`  POST /api/scan`);
    console.log(`  POST /api/watch`);
    console.log(`  GET  /api/image/*`);
    console.log('');
});

// Cleanup on exit
process.on('SIGINT', () => {
    console.log('\nShutting down...');
    watcher.unwatchAll();
    database.close();
    process.exit(0);
});
