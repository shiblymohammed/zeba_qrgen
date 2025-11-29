import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, connectWithRetry, closePool } from './src/config/database.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.join(__dirname, 'migrations');

async function runMigrations() {
  try {
    console.log('Connecting to database...\n');
    await connectWithRetry();
    console.log('✓ Connected\n');
    
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();
    
    console.log(`Found ${files.length} migration files\n`);
    
    for (const file of files) {
      console.log(`Running: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      
      try {
        await pool.query(sql);
        console.log(`✓ Success: ${file}\n`);
      } catch (error) {
        console.error(`✗ Failed: ${file}`);
        console.error(`Error: ${error.message}\n`);
        throw error;
      }
    }
    
    console.log('✓ All migrations completed');
    
  } catch (error) {
    console.error('\n✗ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await closePool();
  }
}

runMigrations();
