import dotenv from 'dotenv';
import { pool, connectWithRetry, closePool } from './src/config/database.js';

dotenv.config();

async function testDatabase() {
  try {
    console.log('Testing database connection...\n');
    
    await connectWithRetry();
    console.log('✓ Connected to database\n');
    
    // Check if tables exist
    console.log('Checking tables...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    
    console.log('Tables found:', tablesResult.rows.map(r => r.table_name).join(', '));
    console.log('');
    
    // Check if users table exists and has data
    if (tablesResult.rows.some(r => r.table_name === 'users')) {
      const usersResult = await pool.query('SELECT id, username, email FROM users');
      console.log(`Users table has ${usersResult.rows.length} user(s):`);
      usersResult.rows.forEach(user => {
        console.log(`  - ${user.username} (${user.email})`);
      });
    } else {
      console.log('⚠️  Users table does not exist!');
    }
    
    console.log('\n✓ Database test complete');
    
  } catch (error) {
    console.error('✗ Database test failed:', error.message);
  } finally {
    await closePool();
  }
}

testDatabase();
