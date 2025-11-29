import bcrypt from 'bcrypt';
import { pool, connectWithRetry, closePool } from '../config/database.js';

// Default admin credentials
const DEFAULT_ADMIN = {
  username: process.env.ADMIN_USERNAME || 'admin',
  password: process.env.ADMIN_PASSWORD || 'admin123',
  email: process.env.ADMIN_EMAIL || 'admin@qrtracking.local'
};

// Salt rounds for bcrypt hashing
const SALT_ROUNDS = 10;

// Check if admin user already exists
const adminExists = async (username) => {
  try {
    const result = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );
    return result.rows.length > 0;
  } catch (err) {
    console.error('Error checking for existing admin:', err.message);
    throw err;
  }
};

// Create admin user
const createAdminUser = async () => {
  try {
    // Check if admin already exists
    const exists = await adminExists(DEFAULT_ADMIN.username);
    
    if (exists) {
      console.log(`⊘ Admin user '${DEFAULT_ADMIN.username}' already exists. Skipping.`);
      return false;
    }
    
    console.log(`Creating admin user '${DEFAULT_ADMIN.username}'...`);
    
    // Hash the password
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, SALT_ROUNDS);
    
    // Insert admin user
    const result = await pool.query(
      `INSERT INTO users (username, password_hash, email, created_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, username, email, created_at`,
      [DEFAULT_ADMIN.username, passwordHash, DEFAULT_ADMIN.email]
    );
    
    const user = result.rows[0];
    console.log('✓ Admin user created successfully');
    console.log(`  ID: ${user.id}`);
    console.log(`  Username: ${user.username}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Created: ${user.created_at}`);
    
    return true;
  } catch (err) {
    console.error('Error creating admin user:', err.message);
    throw err;
  }
};

// Main seed function
const seedData = async () => {
  console.log('Starting database seeding...\n');
  
  try {
    // Connect to database with retry logic
    await connectWithRetry();
    
    // Create admin user
    const created = await createAdminUser();
    
    console.log('\n' + '='.repeat(50));
    console.log('Seed Summary:');
    console.log(`  Admin user: ${created ? 'Created' : 'Already exists'}`);
    console.log('='.repeat(50));
    
    if (created) {
      console.log('\n⚠️  IMPORTANT: Change the default admin password!');
      console.log(`   Username: ${DEFAULT_ADMIN.username}`);
      console.log(`   Password: ${DEFAULT_ADMIN.password}`);
    }
    
    console.log('\n✓ Database seeding completed successfully');
    
  } catch (err) {
    console.error('\n✗ Seeding failed:', err.message);
    process.exit(1);
  } finally {
    await closePool();
  }
};

// Run seeding if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedData();
}

export { seedData, createAdminUser };
