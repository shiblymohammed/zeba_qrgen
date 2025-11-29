import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, connectWithRetry, closePool } from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to migrations directory
const migrationsDir = path.join(__dirname, '../../migrations');

// Get all migration files sorted by name
const getMigrationFiles = () => {
  try {
    const files = fs.readdirSync(migrationsDir);
    return files
      .filter(file => file.endsWith('.sql'))
      .sort(); // Sort alphabetically to ensure correct order
  } catch (err) {
    console.error('Error reading migrations directory:', err.message);
    return [];
  }
};

// Execute a single migration file
const executeMigration = async (filename) => {
  const filePath = path.join(migrationsDir, filename);
  
  try {
    const sql = fs.readFileSync(filePath, 'utf8');
    console.log(`Running migration: ${filename}`);
    
    await pool.query(sql);
    console.log(`✓ Successfully executed: ${filename}`);
    return true;
  } catch (err) {
    console.error(`✗ Failed to execute ${filename}:`, err.message);
    throw err;
  }
};

// Create migrations tracking table
const createMigrationsTable = async () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  
  try {
    await pool.query(sql);
    console.log('✓ Migrations tracking table ready');
  } catch (err) {
    console.error('Error creating migrations table:', err.message);
    throw err;
  }
};

// Check if migration has been executed
const isMigrationExecuted = async (filename) => {
  const result = await pool.query(
    'SELECT filename FROM migrations WHERE filename = $1',
    [filename]
  );
  return result.rows.length > 0;
};

// Record migration execution
const recordMigration = async (filename) => {
  await pool.query(
    'INSERT INTO migrations (filename) VALUES ($1)',
    [filename]
  );
};

// Main migration runner
const runMigrations = async () => {
  console.log('Starting database migrations...\n');
  
  try {
    // Connect to database with retry logic
    await connectWithRetry();
    
    // Create migrations tracking table
    await createMigrationsTable();
    
    // Get all migration files
    const migrationFiles = getMigrationFiles();
    
    if (migrationFiles.length === 0) {
      console.log('No migration files found');
      return;
    }
    
    console.log(`Found ${migrationFiles.length} migration file(s)\n`);
    
    let executedCount = 0;
    let skippedCount = 0;
    
    // Execute each migration
    for (const filename of migrationFiles) {
      const alreadyExecuted = await isMigrationExecuted(filename);
      
      if (alreadyExecuted) {
        console.log(`⊘ Skipping (already executed): ${filename}`);
        skippedCount++;
        continue;
      }
      
      await executeMigration(filename);
      await recordMigration(filename);
      executedCount++;
    }
    
    console.log('\n' + '='.repeat(50));
    console.log(`Migration Summary:`);
    console.log(`  Executed: ${executedCount}`);
    console.log(`  Skipped: ${skippedCount}`);
    console.log(`  Total: ${migrationFiles.length}`);
    console.log('='.repeat(50));
    console.log('\n✓ All migrations completed successfully');
    
  } catch (err) {
    console.error('\n✗ Migration failed:', err.message);
    console.error('Rolling back is not automatic. Please check database state.');
    process.exit(1);
  } finally {
    await closePool();
  }
};

// Run migrations if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations();
}

export { runMigrations };
