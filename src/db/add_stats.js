require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/rusttracker.db');
const db = new Database(dbPath);

try {
  db.exec(`
    -- Add new columns for server statistics
    ALTER TABLE servers ADD COLUMN wipe_day_players INTEGER;
    ALTER TABLE servers ADD COLUMN population_density REAL;
    ALTER TABLE servers ADD COLUMN half_life_days REAL;
    ALTER TABLE servers ADD COLUMN wipe_cycle_days INTEGER;
    ALTER TABLE servers ADD COLUMN is_pve INTEGER DEFAULT 0;
  `);

  console.log('Migration completed successfully');
  console.log('Added columns: wipe_day_players, population_density, half_life_days, wipe_cycle_days, is_pve');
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
