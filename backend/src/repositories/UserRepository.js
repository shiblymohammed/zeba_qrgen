import { pool } from '../config/database.js';

/**
 * UserRepository - Data access layer for users table
 * Implements parameterized queries to prevent SQL injection
 */
class UserRepository {
  /**
   * Create a new user
   * @param {Object} userData - User data
   * @param {string} userData.username - Username
   * @param {string} userData.password_hash - Hashed password
   * @param {string} [userData.email] - Email address (optional)
   * @returns {Promise<Object>} Created user object
   */
  async create(userData) {
    const { username, password_hash, email } = userData;
    
    const query = `
      INSERT INTO users (username, password_hash, email, created_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      RETURNING id, username, email, created_at, last_login
    `;
    
    const values = [username, password_hash, email || null];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      // Handle unique constraint violation
      if (error.code === '23505') {
        throw new Error('Username already exists');
      }
      throw error;
    }
  }

  /**
   * Find user by ID
   * @param {string} id - User UUID
   * @returns {Promise<Object|null>} User object or null if not found
   */
  async findById(id) {
    const query = `
      SELECT id, username, password_hash, email, created_at, last_login
      FROM users
      WHERE id = $1
    `;
    
    const values = [id];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find user by username
   * @param {string} username - Username
   * @returns {Promise<Object|null>} User object or null if not found
   */
  async findByUsername(username) {
    const query = `
      SELECT id, username, password_hash, email, created_at, last_login
      FROM users
      WHERE username = $1
    `;
    
    const values = [username];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user data
   * @param {string} id - User UUID
   * @param {Object} updateData - Data to update
   * @param {string} [updateData.email] - New email
   * @param {string} [updateData.password_hash] - New password hash
   * @param {Date} [updateData.last_login] - Last login timestamp
   * @returns {Promise<Object|null>} Updated user object or null if not found
   */
  async update(id, updateData) {
    const allowedFields = ['email', 'password_hash', 'last_login'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic UPDATE query with only provided fields
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key) && updateData[key] !== undefined) {
        updates.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    // If no valid fields to update, return null
    if (updates.length === 0) {
      return null;
    }

    // Add user ID as the last parameter
    values.push(id);

    const query = `
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, username, email, created_at, last_login
    `;

    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      // Handle unique constraint violation
      if (error.code === '23505') {
        throw new Error('Email already exists');
      }
      throw error;
    }
  }
}

export default new UserRepository();
