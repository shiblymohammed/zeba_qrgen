import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { pool, connectWithRetry, closePool } from './src/config/database.js';

dotenv.config();

const ADMIN = {
  username: process.env.ADMIN_USERNAME || 'admin',
  password: process.env.ADMIN_PASSWORD || 'admin123',
  email: process.env.ADMIN_EMAIL || 'admin@qrtracking.local'
};

async function seedAdmin() {
  try {
    console.log('Connecting to database...\n');
    await connectWithRetry();
    console.log('✓ Connected\n');
    
    console.log('Checking for existing admin...');
    const existing = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [ADMIN.username]
    );
    
    if (existing.rows.length > 0) {
      console.log(`⊘ Admin user '${ADMIN.username}' already exists\n`);
      return;
    }
    
    console.log(`Creating admin user '${ADMIN.username}'...`);
    console.log(`Password: ${ADMIN.password}`);
    
    const passwordHash = await bcrypt.hash(ADMIN.password, 10);
    console.log('✓ Password hashed\n');
    
    const result = await pool.query(
      `INSERT INTO users (username, password_hash, email, created_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, username, email`,
      [ADMIN.username, passwordHash, ADMIN.email]
    );
    
    const user = result.rows[0];
    console.log('✓ Admin user created:');
    console.log(`  Username: ${user.username}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  ID: ${user.id}\n`);
    
    console.log('✓ Seeding complete');
    
  } catch (error) {
    console.error('✗ Seeding failed:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await closePool();
  }
}

seedAdmin();
