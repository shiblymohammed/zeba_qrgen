import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserRepository from '../repositories/UserRepository.js';

/**
 * AuthService - Handles authentication logic
 * Implements JWT token generation and bcrypt password hashing
 */
class AuthService {
  constructor() {
    this.saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
    this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    this.jwtExpiration = process.env.JWT_EXPIRATION || '2h';
  }

  /**
   * Hash a password using bcrypt
   * @param {string} password - Plain text password
   * @returns {Promise<string>} Hashed password
   */
  async hashPassword(password) {
    try {
      const hash = await bcrypt.hash(password, this.saltRounds);
      return hash;
    } catch (error) {
      throw new Error('Error hashing password: ' + error.message);
    }
  }

  /**
   * Compare a plain text password with a hashed password
   * @param {string} password - Plain text password
   * @param {string} hash - Hashed password
   * @returns {Promise<boolean>} True if passwords match
   */
  async comparePassword(password, hash) {
    try {
      const match = await bcrypt.compare(password, hash);
      return match;
    } catch (error) {
      throw new Error('Error comparing passwords: ' + error.message);
    }
  }

  /**
   * Generate a JWT token for a user
   * @param {Object} user - User object
   * @param {string} user.id - User ID
   * @param {string} user.username - Username
   * @returns {string} JWT token
   */
  generateToken(user) {
    const payload = {
      id: user.id,
      username: user.username
    };

    try {
      const token = jwt.sign(payload, this.jwtSecret, {
        expiresIn: this.jwtExpiration
      });
      return token;
    } catch (error) {
      throw new Error('Error generating token: ' + error.message);
    }
  }

  /**
   * Verify and decode a JWT token
   * @param {string} token - JWT token
   * @returns {Object} Decoded token payload
   * @throws {Error} If token is invalid or expired
   */
  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, this.jwtSecret);
      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token has expired');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid token');
      } else {
        throw new Error('Token verification failed: ' + error.message);
      }
    }
  }

  /**
   * Authenticate a user with username and password
   * @param {string} username - Username
   * @param {string} password - Plain text password
   * @returns {Promise<Object>} Object containing token and user data
   * @throws {Error} If authentication fails
   */
  async login(username, password) {
    // Validate input
    if (!username || !password) {
      throw new Error('Username and password are required');
    }

    try {
      // Find user by username
      const user = await UserRepository.findByUsername(username);
      
      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Compare password with stored hash
      const isPasswordValid = await this.comparePassword(password, user.password_hash);
      
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      // Update last login timestamp
      await UserRepository.update(user.id, {
        last_login: new Date()
      });

      // Generate JWT token
      const token = this.generateToken(user);

      // Return token and user data (excluding password hash)
      return {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          created_at: user.created_at,
          last_login: new Date()
        }
      };
    } catch (error) {
      throw error;
    }
  }
}

export default new AuthService();
