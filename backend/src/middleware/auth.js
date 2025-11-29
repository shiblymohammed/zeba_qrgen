import AuthService from '../services/AuthService.js';

/**
 * Authentication middleware
 * Verifies JWT tokens on protected routes and attaches user info to request
 */
const authenticateToken = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({
        error: {
          message: 'Access token is required',
          type: 'UnauthorizedError'
        }
      });
    }

    // Verify token
    try {
      const decoded = AuthService.verifyToken(token);
      
      // Attach user information to request object
      req.user = {
        id: decoded.id,
        username: decoded.username
      };

      // Continue to next middleware/route handler
      next();
    } catch (error) {
      // Handle token verification errors
      if (error.message === 'Token has expired') {
        return res.status(401).json({
          error: {
            message: 'Token has expired',
            type: 'TokenExpiredError'
          }
        });
      } else if (error.message === 'Invalid token') {
        return res.status(401).json({
          error: {
            message: 'Invalid token',
            type: 'JsonWebTokenError'
          }
        });
      } else {
        return res.status(401).json({
          error: {
            message: 'Token verification failed',
            type: 'AuthenticationError'
          }
        });
      }
    }
  } catch (error) {
    return res.status(500).json({
      error: {
        message: 'Internal server error during authentication',
        type: 'InternalServerError'
      }
    });
  }
};

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't require it
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      try {
        const decoded = AuthService.verifyToken(token);
        req.user = {
          id: decoded.id,
          username: decoded.username
        };
      } catch (error) {
        // Token is invalid but we don't fail the request
        req.user = null;
      }
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    // Continue even if there's an error
    req.user = null;
    next();
  }
};

export { authenticateToken, optionalAuth };
