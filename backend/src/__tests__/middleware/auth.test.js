import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { authenticateToken, optionalAuth } from '../../middleware/auth.js';
import AuthService from '../../services/AuthService.js';

// Mock AuthService
jest.mock('../../services/AuthService.js');

describe('Authentication Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {}
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticateToken', () => {
    it('should authenticate with valid token', () => {
      const token = 'valid.jwt.token';
      const decoded = {
        id: '123',
        username: 'testuser'
      };

      req.headers['authorization'] = `Bearer ${token}`;
      AuthService.verifyToken.mockReturnValue(decoded);

      authenticateToken(req, res, next);

      expect(AuthService.verifyToken).toHaveBeenCalledWith(token);
      expect(req.user).toEqual({
        id: decoded.id,
        username: decoded.username
      });
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 401 if no token is provided', () => {
      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          message: 'Access token is required',
          type: 'UnauthorizedError'
        }
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if authorization header is malformed', () => {
      req.headers['authorization'] = 'InvalidFormat';

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          message: 'Access token is required',
          type: 'UnauthorizedError'
        }
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 for expired token', () => {
      const token = 'expired.jwt.token';
      req.headers['authorization'] = `Bearer ${token}`;

      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Token has expired');
      });

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          message: 'Token has expired',
          type: 'TokenExpiredError'
        }
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 for invalid token', () => {
      const token = 'invalid.jwt.token';
      req.headers['authorization'] = `Bearer ${token}`;

      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          message: 'Invalid token',
          type: 'JsonWebTokenError'
        }
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 for other token verification errors', () => {
      const token = 'malformed.jwt.token';
      req.headers['authorization'] = `Bearer ${token}`;

      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Unknown error');
      });

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: {
          message: 'Token verification failed',
          type: 'AuthenticationError'
        }
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should handle unexpected errors gracefully', () => {
      // Simulate an unexpected error in the middleware itself
      req.headers['authorization'] = `Bearer valid.token`;
      
      AuthService.verifyToken.mockImplementation(() => {
        // Simulate a catastrophic error
        throw { unexpected: 'error object' };
      });

      authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('optionalAuth', () => {
    it('should attach user info if valid token is provided', () => {
      const token = 'valid.jwt.token';
      const decoded = {
        id: '123',
        username: 'testuser'
      };

      req.headers['authorization'] = `Bearer ${token}`;
      AuthService.verifyToken.mockReturnValue(decoded);

      optionalAuth(req, res, next);

      expect(AuthService.verifyToken).toHaveBeenCalledWith(token);
      expect(req.user).toEqual({
        id: decoded.id,
        username: decoded.username
      });
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should set user to null if no token is provided', () => {
      optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should set user to null if token is invalid', () => {
      const token = 'invalid.jwt.token';
      req.headers['authorization'] = `Bearer ${token}`;

      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should set user to null if token is expired', () => {
      const token = 'expired.jwt.token';
      req.headers['authorization'] = `Bearer ${token}`;

      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Token has expired');
      });

      optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should continue even if there is an unexpected error', () => {
      req.headers['authorization'] = `Bearer valid.token`;
      
      AuthService.verifyToken.mockImplementation(() => {
        throw new Error('Unexpected error');
      });

      optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });
  });
});
