import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import AuthService from '../../services/AuthService.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserRepository from '../../repositories/UserRepository.js';

// Mock dependencies
jest.mock('bcrypt');
jest.mock('jsonwebtoken');
jest.mock('../../repositories/UserRepository.js');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('hashPassword', () => {
    it('should hash a password successfully', async () => {
      const password = 'testPassword123';
      const hashedPassword = '$2b$10$hashedPasswordExample';
      
      bcrypt.hash.mockResolvedValue(hashedPassword);

      const result = await AuthService.hashPassword(password);

      expect(bcrypt.hash).toHaveBeenCalledWith(password, AuthService.saltRounds);
      expect(result).toBe(hashedPassword);
    });

    it('should throw an error if hashing fails', async () => {
      const password = 'testPassword123';
      const error = new Error('Hashing failed');
      
      bcrypt.hash.mockRejectedValue(error);

      await expect(AuthService.hashPassword(password)).rejects.toThrow('Error hashing password: Hashing failed');
    });
  });

  describe('comparePassword', () => {
    it('should return true when passwords match', async () => {
      const password = 'testPassword123';
      const hash = '$2b$10$hashedPasswordExample';
      
      bcrypt.compare.mockResolvedValue(true);

      const result = await AuthService.comparePassword(password, hash);

      expect(bcrypt.compare).toHaveBeenCalledWith(password, hash);
      expect(result).toBe(true);
    });

    it('should return false when passwords do not match', async () => {
      const password = 'wrongPassword';
      const hash = '$2b$10$hashedPasswordExample';
      
      bcrypt.compare.mockResolvedValue(false);

      const result = await AuthService.comparePassword(password, hash);

      expect(bcrypt.compare).toHaveBeenCalledWith(password, hash);
      expect(result).toBe(false);
    });

    it('should throw an error if comparison fails', async () => {
      const password = 'testPassword123';
      const hash = '$2b$10$hashedPasswordExample';
      const error = new Error('Comparison failed');
      
      bcrypt.compare.mockRejectedValue(error);

      await expect(AuthService.comparePassword(password, hash)).rejects.toThrow('Error comparing passwords: Comparison failed');
    });
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const user = {
        id: '123',
        username: 'testuser'
      };
      const token = 'generated.jwt.token';
      
      jwt.sign.mockReturnValue(token);

      const result = AuthService.generateToken(user);

      expect(jwt.sign).toHaveBeenCalledWith(
        { id: user.id, username: user.username },
        AuthService.jwtSecret,
        { expiresIn: AuthService.jwtExpiration }
      );
      expect(result).toBe(token);
    });

    it('should throw an error if token generation fails', () => {
      const user = {
        id: '123',
        username: 'testuser'
      };
      const error = new Error('Token generation failed');
      
      jwt.sign.mockImplementation(() => {
        throw error;
      });

      expect(() => AuthService.generateToken(user)).toThrow('Error generating token: Token generation failed');
    });
  });

  describe('verifyToken', () => {
    it('should verify and decode a valid token', () => {
      const token = 'valid.jwt.token';
      const decoded = {
        id: '123',
        username: 'testuser',
        iat: 1234567890,
        exp: 1234567890
      };
      
      jwt.verify.mockReturnValue(decoded);

      const result = AuthService.verifyToken(token);

      expect(jwt.verify).toHaveBeenCalledWith(token, AuthService.jwtSecret);
      expect(result).toEqual(decoded);
    });

    it('should throw an error for expired token', () => {
      const token = 'expired.jwt.token';
      const error = new Error('jwt expired');
      error.name = 'TokenExpiredError';
      
      jwt.verify.mockImplementation(() => {
        throw error;
      });

      expect(() => AuthService.verifyToken(token)).toThrow('Token has expired');
    });

    it('should throw an error for invalid token', () => {
      const token = 'invalid.jwt.token';
      const error = new Error('invalid token');
      error.name = 'JsonWebTokenError';
      
      jwt.verify.mockImplementation(() => {
        throw error;
      });

      expect(() => AuthService.verifyToken(token)).toThrow('Invalid token');
    });

    it('should throw a generic error for other verification failures', () => {
      const token = 'malformed.jwt.token';
      const error = new Error('Something went wrong');
      error.name = 'UnknownError';
      
      jwt.verify.mockImplementation(() => {
        throw error;
      });

      expect(() => AuthService.verifyToken(token)).toThrow('Token verification failed: Something went wrong');
    });
  });

  describe('login', () => {
    it('should successfully login with valid credentials', async () => {
      const username = 'testuser';
      const password = 'testPassword123';
      const user = {
        id: '123',
        username: 'testuser',
        email: 'test@example.com',
        password_hash: '$2b$10$hashedPasswordExample',
        created_at: new Date('2024-01-01'),
        last_login: null
      };
      const token = 'generated.jwt.token';

      UserRepository.findByUsername.mockResolvedValue(user);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue(token);
      UserRepository.update.mockResolvedValue(true);

      const result = await AuthService.login(username, password);

      expect(UserRepository.findByUsername).toHaveBeenCalledWith(username);
      expect(bcrypt.compare).toHaveBeenCalledWith(password, user.password_hash);
      expect(UserRepository.update).toHaveBeenCalledWith(user.id, {
        last_login: expect.any(Date)
      });
      expect(jwt.sign).toHaveBeenCalled();
      expect(result).toEqual({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          created_at: user.created_at,
          last_login: expect.any(Date)
        }
      });
    });

    it('should throw an error if username is missing', async () => {
      await expect(AuthService.login('', 'password')).rejects.toThrow('Username and password are required');
      await expect(AuthService.login(null, 'password')).rejects.toThrow('Username and password are required');
    });

    it('should throw an error if password is missing', async () => {
      await expect(AuthService.login('username', '')).rejects.toThrow('Username and password are required');
      await expect(AuthService.login('username', null)).rejects.toThrow('Username and password are required');
    });

    it('should throw an error if user is not found', async () => {
      const username = 'nonexistent';
      const password = 'testPassword123';

      UserRepository.findByUsername.mockResolvedValue(null);

      await expect(AuthService.login(username, password)).rejects.toThrow('Invalid credentials');
    });

    it('should throw an error if password is incorrect', async () => {
      const username = 'testuser';
      const password = 'wrongPassword';
      const user = {
        id: '123',
        username: 'testuser',
        password_hash: '$2b$10$hashedPasswordExample'
      };

      UserRepository.findByUsername.mockResolvedValue(user);
      bcrypt.compare.mockResolvedValue(false);

      await expect(AuthService.login(username, password)).rejects.toThrow('Invalid credentials');
    });
  });
});
