import express from 'express';
import ScanService from '../services/ScanService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/scans/logs
 * Get scan logs with pagination and filtering
 * Requires authentication
 * Query parameters:
 *   - page: Page number (default: 1)
 *   - limit: Items per page (default: 50)
 *   - locationId: Filter by location ID
 *   - startDate: Filter by start date (ISO 8601 format)
 *   - endDate: Filter by end date (ISO 8601 format)
 */
router.get('/logs', authenticateToken, async (req, res) => {
  try {
    const { page, limit, locationId, startDate, endDate } = req.query;

    // Validate and parse page parameter
    let parsedPage = 1;
    if (page) {
      parsedPage = parseInt(page);
      if (isNaN(parsedPage) || parsedPage < 1) {
        return res.status(400).json({
          error: {
            message: 'Invalid page parameter. Must be a positive integer',
            type: 'ValidationError'
          }
        });
      }
    }

    // Validate and parse limit parameter
    let parsedLimit = 50;
    if (limit) {
      parsedLimit = parseInt(limit);
      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
        return res.status(400).json({
          error: {
            message: 'Invalid limit parameter. Must be between 1 and 1000',
            type: 'ValidationError'
          }
        });
      }
    }

    // Validate locationId if provided (basic UUID format check)
    if (locationId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(locationId)) {
      return res.status(400).json({
        error: {
          message: 'Invalid locationId format',
          type: 'ValidationError'
        }
      });
    }

    // Validate date parameters
    let parsedStartDate;
    let parsedEndDate;

    if (startDate) {
      parsedStartDate = new Date(startDate);
      if (isNaN(parsedStartDate.getTime())) {
        return res.status(400).json({
          error: {
            message: 'Invalid startDate format. Use ISO 8601 format (e.g., 2024-01-01)',
            type: 'ValidationError'
          }
        });
      }
    }

    if (endDate) {
      parsedEndDate = new Date(endDate);
      if (isNaN(parsedEndDate.getTime())) {
        return res.status(400).json({
          error: {
            message: 'Invalid endDate format. Use ISO 8601 format (e.g., 2024-01-31)',
            type: 'ValidationError'
          }
        });
      }
    }

    // Validate date range
    if (parsedStartDate && parsedEndDate && parsedStartDate > parsedEndDate) {
      return res.status(400).json({
        error: {
          message: 'startDate must be before or equal to endDate',
          type: 'ValidationError'
        }
      });
    }

    // Build options object
    const options = {
      page: parsedPage,
      limit: parsedLimit,
      locationId: locationId || undefined,
      startDate: parsedStartDate || undefined,
      endDate: parsedEndDate || undefined
    };

    const result = await ScanService.getScanLogs(options);
    
    res.status(200).json({
      logs: result.scans,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching scan logs:', error);
    res.status(500).json({
      error: {
        message: 'Failed to fetch scan logs',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/scans/export
 * Export scan logs to CSV file
 * Requires authentication
 * Query parameters:
 *   - locationId: Filter by location ID
 *   - startDate: Filter by start date (ISO 8601 format)
 *   - endDate: Filter by end date (ISO 8601 format)
 */
router.get('/export', authenticateToken, async (req, res) => {
  try {
    const { locationId, startDate, endDate } = req.query;

    // Validate locationId if provided
    if (locationId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(locationId)) {
      return res.status(400).json({
        error: {
          message: 'Invalid locationId format',
          type: 'ValidationError'
        }
      });
    }

    // Validate date parameters
    let parsedStartDate;
    let parsedEndDate;

    if (startDate) {
      parsedStartDate = new Date(startDate);
      if (isNaN(parsedStartDate.getTime())) {
        return res.status(400).json({
          error: {
            message: 'Invalid startDate format. Use ISO 8601 format (e.g., 2024-01-01)',
            type: 'ValidationError'
          }
        });
      }
    }

    if (endDate) {
      parsedEndDate = new Date(endDate);
      if (isNaN(parsedEndDate.getTime())) {
        return res.status(400).json({
          error: {
            message: 'Invalid endDate format. Use ISO 8601 format (e.g., 2024-01-31)',
            type: 'ValidationError'
          }
        });
      }
    }

    // Validate date range
    if (parsedStartDate && parsedEndDate && parsedStartDate > parsedEndDate) {
      return res.status(400).json({
        error: {
          message: 'startDate must be before or equal to endDate',
          type: 'ValidationError'
        }
      });
    }

    // Build options object
    const options = {
      locationId: locationId || undefined,
      startDate: parsedStartDate || undefined,
      endDate: parsedEndDate || undefined
    };

    const csvContent = await ScanService.exportScansToCSV(options);
    
    // Generate filename with current date
    const currentDate = new Date().toISOString().split('T')[0];
    const filename = `scan-logs-export-${currentDate}.csv`;

    // Set response headers for CSV download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Pragma', 'no-cache');

    res.status(200).send(csvContent);
  } catch (error) {
    console.error('Error exporting scan logs:', error);
    res.status(500).json({
      error: {
        message: 'Failed to export scan logs',
        type: 'InternalServerError'
      }
    });
  }
});

export default router;
