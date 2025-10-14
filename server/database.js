import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class FileDatabase {
    constructor(dbPath = path.join(__dirname, '../data/filecity.db')) {
        this.db = new Database(dbPath);
        this.init();
    }

    init() {
        // Create tables
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS files (
                path TEXT PRIMARY KEY,
                parent TEXT NOT NULL,
                name TEXT NOT NULL,
                size INTEGER NOT NULL,
                mtime INTEGER NOT NULL,
                ctime INTEGER NOT NULL,
                type TEXT NOT NULL,
                ext TEXT,
                is_dir BOOLEAN NOT NULL DEFAULT 0,
                hash TEXT,
                thumb_path TEXT,
                tags TEXT
            );

            CREATE INDEX IF NOT EXISTS idx_parent ON files(parent);
            CREATE INDEX IF NOT EXISTS idx_type ON files(type);
            CREATE INDEX IF NOT EXISTS idx_size ON files(size);
            CREATE INDEX IF NOT EXISTS idx_mtime ON files(mtime);

            CREATE TABLE IF NOT EXISTS duplicates (
                hash TEXT NOT NULL,
                path TEXT NOT NULL,
                size INTEGER NOT NULL,
                PRIMARY KEY (hash, path)
            );

            CREATE TABLE IF NOT EXISTS actions_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp INTEGER NOT NULL,
                action TEXT NOT NULL,
                paths TEXT NOT NULL,
                params TEXT,
                space_delta INTEGER,
                undoable BOOLEAN DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS scan_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                root_path TEXT NOT NULL,
                start_time INTEGER NOT NULL,
                end_time INTEGER,
                files_scanned INTEGER DEFAULT 0,
                status TEXT DEFAULT 'running'
            );
        `);
    }

    // Insert or update file
    upsertFile(fileRecord) {
        const stmt = this.db.prepare(`
            INSERT OR REPLACE INTO files
            (path, parent, name, size, mtime, ctime, type, ext, is_dir, hash, thumb_path, tags)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            fileRecord.path,
            fileRecord.parent,
            fileRecord.name,
            fileRecord.size,
            fileRecord.mtime,
            fileRecord.ctime,
            fileRecord.type,
            fileRecord.ext,
            fileRecord.isDir ? 1 : 0,
            fileRecord.hash || null,
            fileRecord.thumbPath || null,
            fileRecord.tags ? JSON.stringify(fileRecord.tags) : null
        );
    }

    // Batch insert files (transaction)
    upsertFiles(files) {
        const insert = this.db.transaction((files) => {
            for (const file of files) {
                this.upsertFile(file);
            }
        });

        insert(files);
    }

    // Get files by parent directory
    getFilesByParent(parentPath, limit = 10000) {
        const stmt = this.db.prepare(`
            SELECT * FROM files
            WHERE parent = ?
            LIMIT ?
        `);

        return stmt.all(parentPath, limit).map(this.deserializeFile);
    }

    // Get all files
    getAllFiles(limit = 10000) {
        const stmt = this.db.prepare(`
            SELECT * FROM files
            WHERE is_dir = 0
            LIMIT ?
        `);

        return stmt.all(limit).map(this.deserializeFile);
    }

    // Get stats
    getStats() {
        const result = this.db.prepare(`
            SELECT
                COUNT(*) as totalFiles,
                SUM(size) as totalSize,
                COUNT(DISTINCT type) as fileTypes
            FROM files
            WHERE is_dir = 0
        `).get();

        return result;
    }

    // Search files
    searchFiles(query, limit = 1000) {
        const stmt = this.db.prepare(`
            SELECT * FROM files
            WHERE name LIKE ? OR path LIKE ?
            LIMIT ?
        `);

        const pattern = `%${query}%`;
        return stmt.all(pattern, pattern, limit).map(this.deserializeFile);
    }

    // Query with filters
    queryFiles(filters = {}, limit = 10000) {
        let query = 'SELECT * FROM files WHERE is_dir = 0';
        const params = [];

        if (filters.type) {
            query += ' AND type = ?';
            params.push(filters.type);
        }

        if (filters.minSize) {
            query += ' AND size >= ?';
            params.push(filters.minSize);
        }

        if (filters.maxSize) {
            query += ' AND size <= ?';
            params.push(filters.maxSize);
        }

        if (filters.ext) {
            query += ' AND ext = ?';
            params.push(filters.ext);
        }

        if (filters.parent) {
            query += ' AND parent = ?';
            params.push(filters.parent);
        }

        query += ' LIMIT ?';
        params.push(limit);

        const stmt = this.db.prepare(query);
        return stmt.all(...params).map(this.deserializeFile);
    }

    // Delete file record
    deleteFile(filePath) {
        const stmt = this.db.prepare('DELETE FROM files WHERE path = ?');
        stmt.run(filePath);
    }

    // Clear all files
    clearFiles() {
        this.db.exec('DELETE FROM files');
    }

    // Deserialize file from DB format to app format
    deserializeFile(row) {
        return {
            path: row.path,
            parent: row.parent,
            name: row.name,
            size: row.size,
            mtime: row.mtime,
            ctime: row.ctime,
            type: row.type,
            ext: row.ext,
            isDir: row.is_dir === 1,
            hash: row.hash,
            thumbPath: row.thumb_path,
            tags: row.tags ? JSON.parse(row.tags) : null
        };
    }

    // Create scan session
    createScanSession(rootPath) {
        const stmt = this.db.prepare(`
            INSERT INTO scan_sessions (root_path, start_time)
            VALUES (?, ?)
        `);

        const result = stmt.run(rootPath, Date.now());
        return result.lastInsertRowid;
    }

    // Update scan session
    updateScanSession(sessionId, updates) {
        const { endTime, filesScanned, status } = updates;
        const stmt = this.db.prepare(`
            UPDATE scan_sessions
            SET end_time = ?, files_scanned = ?, status = ?
            WHERE id = ?
        `);

        stmt.run(endTime || null, filesScanned || null, status || 'running', sessionId);
    }

    close() {
        this.db.close();
    }
}
