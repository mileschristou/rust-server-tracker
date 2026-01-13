require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/rusttracker.db');
const db = new Database(dbPath);

try {
  db.exec(`
    -- Add new columns for advanced filtering
    ALTER TABLE servers ADD COLUMN max_team_size INTEGER;
    ALTER TABLE servers ADD COLUMN is_modded INTEGER DEFAULT 0;
    ALTER TABLE servers ADD COLUMN server_type TEXT;
    ALTER TABLE servers ADD COLUMN region TEXT;
    ALTER TABLE servers ADD COLUMN next_wipe TEXT;
    ALTER TABLE servers ADD COLUMN wipe_schedule TEXT;
  `);

  console.log('Migration completed successfully');
  console.log('Added columns: max_team_size, is_modded, server_type, region, next_wipe, wipe_schedule');
} catch (err) {
  if (err.message.includes('duplicate column name')) {
    console.log('Columns already exist, skipping migration');
  } else {
    console.error('Migration failed:', err);
    throw err;
  }
} finally {
  db.close();
}
