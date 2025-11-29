import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import authRouter from '../../routes/auth.js';
import AuthService from '../../services/AuthService.js';

// Mock AuthService
jest.mock('../../services/AuthService.js');

describe('Auth Routes - Integration Tests', () => {
  let app;

  beforeEach(() => {
    // Create a fresh Express app for each test
    app = express();
    app.use(express.json());
    app.use('/api/auth', authRouter);
    
    jest.clearAllMocks();
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with valid credentials', async () => {
      const loginData = {
        username: 'testuser',
        password: 'testPassword123'
      };

      const mockResult = {
        token: 'valid.jwt.token',
        user: {
          id: '123',
          username: 'testuser',
          email: 'test@example.com',
          created_at: new Date('2024-01-01'),
          last_login: new Date()
        }
      };

      AuthService.login.mockResolvedValue(mockResult);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toEqual({
        message: 'Login successful',
        token: mockResult.token,
        user: expect.objectContaining({
          id: mockResult.user.id,
          username: mockResult.user.username,
          email: mockResult.user.email
        })
      });
      expect(AuthService.login).toHaveBeenCalledWith(loginData.username, loginData.password);
    });

    it('should return 400 if username is missing', async () => {
      const loginData = {
        password: 'testPassword123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Username and password are required',
          type: 'ValidationError',
          fields: {
            username: 'Username is required',
            password: undefined
          }
        }
      });
      expect(AuthService.login).not.toHaveBeenCalled();
    });

    it('should return 400 if password is missing', async () => {
      const loginData = {
        username: 'testuser'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Username and password are required',
          type: 'ValidationError',
          fields: {
            username: undefined,
            password: 'Password is required'
          }
        }
      });
      expect(AuthService.login).not.toHaveBeenCalled();
    });

    it('should return 400 if username is empty string', async () => {
      const loginData = {
        username: '   ',
        password: 'testPassword123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid username format',
          type: 'ValidationError'
        }
      });
      expect(AuthService.login).not.toHaveBeenCalled();
    });

    it('should return 400 if password is empty string', async () => {
      const loginData = {
        username: 'testuser',
        password: ''
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid password format',
          type: 'ValidationError'
        }
      });
      expect(AuthService.login).not.toHaveBeenCalled();
    });

    it('should return 401 with invalid credentials', async () => {
      const loginData = {
        username: 'testuser',
        password: 'wrongPassword'
      };

      AuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid username or password',
          type: 'AuthenticationError'
        }
      });
      expect(AuthService.login).toHaveBeenCalledWith(loginData.username, loginData.password);
    });

    it('should return 500 on internal server error', async () => {
      const loginData = {
        username: 'testuser',
        password: 'testPassword123'
      };

      AuthService.login.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(500);

      expect(response.body).toEqual({
        error: {
          message: 'An error occurred during login',
          type: 'InternalServerError'
        }
      });
    });

    it('should trim whitespace from username', async () => {
      const loginData = {
        username: '  testuser  ',
        password: 'testPassword123'
      };

      const mockResult = {
        token: 'valid.jwt.token',
        user: {
          id: '123',
          username: 'testuser',
          email: 'test@example.com'
        }
      };

      AuthService.login.mockResolvedValue(mockResult);

      await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(AuthService.login).toHaveBeenCalledWith('testuser', loginData.password);
    });
  });
});
