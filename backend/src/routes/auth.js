import express from 'express';
import AuthService from '../services/AuthService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate request body
    if (!username || !password) {
      return res.status(400).json({
        error: {
          message: 'Username and password are required',
          type: 'ValidationError',
          fields: {
            username: !username ? 'Username is required' : undefined,
            password: !password ? 'Password is required' : undefined
          }
        }
      });
    }

    // Validate username format (basic validation)
    if (typeof username !== 'string' || username.trim().length === 0) {
      return res.status(400).json({
        error: {
          message: 'Invalid username format',
          type: 'ValidationError'
        }
      });
    }

    // Validate password format
    if (typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        error: {
          message: 'Invalid password format',
          type: 'ValidationError'
        }
      });
    }

    // Attempt login
    const result = await AuthService.login(username.trim(), password);

    // Return success response with token and user data
    return res.status(200).json({
      message: 'Login successful',
      token: result.token,
      user: result.user
    });

  } catch (error) {
    // Handle authentication errors
    if (error.message === 'Invalid credentials') {
      return res.status(401).json({
        error: {
          message: 'Invalid username or password',
          type: 'AuthenticationError'
        }
      });
    }

    // Handle other errors
    console.error('Login error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred during login',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout user (client-side token removal)
 * Note: With JWT, logout is primarily handled client-side by removing the token
 * This endpoint can be used for logging or token blacklisting in the future
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // In a stateless JWT system, logout is handled client-side
    // This endpoint confirms the logout action and can be used for:
    // - Logging logout events
    // - Token blacklisting (if implemented)
    // - Session cleanup (if using session table)

    return res.status(200).json({
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred during logout',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/auth/verify
 * Verify if the current token is valid
 * Useful for checking authentication status on app load
 */
router.get('/verify', authenticateToken, async (req, res) => {
  try {
    // If middleware passes, token is valid
    return res.status(200).json({
      valid: true,
      user: req.user
    });
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred during token verification',
        type: 'InternalServerError'
      }
    });
  }
});

export default router;
