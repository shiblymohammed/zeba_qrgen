import express from 'express';
import QRService from '../services/QRService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/qr/generate
 * Generate a new QR code for a location
 * Requires authentication
 */
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { locationName } = req.body;

    // Validate request body
    if (!locationName) {
      return res.status(400).json({
        error: {
          message: 'Location name is required',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name is required'
          }
        }
      });
    }

    // Validate location name format
    if (typeof locationName !== 'string' || locationName.trim().length === 0) {
      return res.status(400).json({
        error: {
          message: 'Invalid location name format',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name must be a non-empty string'
          }
        }
      });
    }

    // Validate max length (255 characters as per database schema)
    if (locationName.trim().length > 255) {
      return res.status(400).json({
        error: {
          message: 'Location name is too long',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name must not exceed 255 characters'
          }
        }
      });
    }

    // Generate QR code
    const location = await QRService.generateQRCode(
      locationName.trim(),
      req.user.id
    );

    // Return success response
    return res.status(201).json({
      message: 'QR code generated successfully',
      location: {
        id: location.id,
        locationName: location.location_name,
        uniqueUrl: location.unique_url,
        qrCodeImage: location.qrCodeImage,
        scanCount: location.scan_count,
        createdAt: location.created_at
      }
    });

  } catch (error) {
    // Handle duplicate location error
    if (error.statusCode === 409) {
      return res.status(409).json({
        error: {
          message: 'Location name already exists',
          type: 'DuplicateError',
          existingLocation: error.existingLocation ? {
            id: error.existingLocation.id,
            locationName: error.existingLocation.location_name,
            scanCount: error.existingLocation.scan_count,
            createdAt: error.existingLocation.created_at
          } : undefined
        }
      });
    }

    // Handle other errors
    console.error('QR generation error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred while generating QR code',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/qr/locations
 * Get all locations with pagination and filtering
 * Requires authentication
 */
router.get('/locations', authenticateToken, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      order = 'DESC',
      search
    } = req.query;

    // Validate pagination parameters
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        error: {
          message: 'Invalid page number',
          type: 'ValidationError'
        }
      });
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        error: {
          message: 'Invalid limit (must be between 1 and 100)',
          type: 'ValidationError'
        }
      });
    }

    // Get locations
    const result = await QRService.getAllLocations({
      page: pageNum,
      limit: limitNum,
      sortBy,
      order,
      search
    });

    // Return success response
    return res.status(200).json({
      locations: result.locations.map(loc => ({
        id: loc.id,
        locationName: loc.location_name,
        uniqueUrl: loc.unique_url,
        scanCount: loc.scan_count,
        createdAt: loc.created_at,
        lastScannedAt: loc.last_scanned_at
      })),
      pagination: result.pagination
    });

  } catch (error) {
    console.error('Get locations error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred while fetching locations',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/qr/locations/:id
 * Get a specific location by ID with QR code
 * Requires authentication
 */
router.get('/locations/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate UUID format (basic check)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({
        error: {
          message: 'Invalid location ID format',
          type: 'ValidationError'
        }
      });
    }

    // Get location
    const location = await QRService.getLocationById(id);

    if (!location) {
      return res.status(404).json({
        error: {
          message: 'Location not found',
          type: 'NotFoundError'
        }
      });
    }

    // Return success response
    return res.status(200).json({
      location: {
        id: location.id,
        locationName: location.location_name,
        uniqueUrl: location.unique_url,
        qrCodeImage: location.qrCodeImage,
        scanCount: location.scan_count,
        createdAt: location.created_at,
        lastScannedAt: location.last_scanned_at
      }
    });

  } catch (error) {
    console.error('Get location error:', error);
    return res.status(500).json({
      error: {
        message: 'An error occurred while fetching location',
        type: 'InternalServerError'
      }
    });
  }
});

export default router;
