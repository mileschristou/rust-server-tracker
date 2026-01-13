require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'rusttracker.db');
const db = new Database(dbPath);

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS servers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      ip TEXT,
      port INTEGER,
      players INTEGER DEFAULT 0,
      max_players INTEGER DEFAULT 0,
      map TEXT,
      map_seed INTEGER,
      map_size INTEGER,
      country TEXT,
      last_wipe TEXT,
      rank INTEGER,
      details TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wipe_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      server_id TEXT REFERENCES servers(id),
      wipe_time TEXT NOT NULL,
      previous_seed INTEGER,
      new_seed INTEGER,
      detected_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_servers_last_wipe ON servers(last_wipe);
    CREATE INDEX IF NOT EXISTS idx_servers_players ON servers(players);
    CREATE INDEX IF NOT EXISTS idx_wipe_history_server ON wipe_history(server_id);
  `);

  console.log('Migration completed successfully');
  console.log('Database created at:', dbPath);
} catch (err) {
  console.error('Migration failed:', err);
  throw err;
} finally {
  db.close();
}
