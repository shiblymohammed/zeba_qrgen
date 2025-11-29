import express from 'express';
import AnalyticsService from '../services/AnalyticsService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/analytics/overview
 * Get overview statistics for the dashboard
 * Requires authentication
 */
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const stats = await AnalyticsService.getOverviewStats();
    
    res.status(200).json(stats);
  } catch (error) {
    console.error('Error fetching overview stats:', error);
    res.status(500).json({
      error: {
        message: 'Failed to fetch overview statistics',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/analytics/trends
 * Get trend data for scans over time
 * Requires authentication
 * Query parameters:
 *   - period: Time period (7d, 30d, 90d, 1y) - default: 7d
 *   - locationId: Optional location ID filter
 *   - groupBy: Grouping interval (daily, weekly, monthly) - default: daily
 */
router.get('/trends', authenticateToken, async (req, res) => {
  try {
    const { period, locationId, groupBy } = req.query;

    // Validate period parameter
    const validPeriods = ['7d', '30d', '90d', '1y'];
    if (period && !validPeriods.includes(period)) {
      return res.status(400).json({
        error: {
          message: 'Invalid period parameter. Must be one of: 7d, 30d, 90d, 1y',
          type: 'ValidationError'
        }
      });
    }

    // Validate groupBy parameter
    const validGroupBy = ['daily', 'weekly', 'monthly'];
    if (groupBy && !validGroupBy.includes(groupBy)) {
      return res.status(400).json({
        error: {
          message: 'Invalid groupBy parameter. Must be one of: daily, weekly, monthly',
          type: 'ValidationError'
        }
      });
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

    const options = {
      period: period || '7d',
      locationId: locationId || undefined,
      groupBy: groupBy || 'daily'
    };

    const trendData = await AnalyticsService.getTrendData(options);
    
    res.status(200).json({
      data: trendData
    });
  } catch (error) {
    console.error('Error fetching trend data:', error);
    res.status(500).json({
      error: {
        message: 'Failed to fetch trend data',
        type: 'InternalServerError'
      }
    });
  }
});

/**
 * GET /api/analytics/rankings
 * Get location rankings by scan count
 * Requires authentication
 * Query parameters:
 *   - limit: Number of top locations to return - default: 10
 *   - orderBy: Field to order by (scan_count, created_at, last_scanned_at) - default: scan_count
 */
router.get('/rankings', authenticateToken, async (req, res) => {
  try {
    const { limit, orderBy } = req.query;

    // Validate limit parameter
    let parsedLimit = 10;
    if (limit) {
      parsedLimit = parseInt(limit);
      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        return res.status(400).json({
          error: {
            message: 'Invalid limit parameter. Must be a number between 1 and 100',
            type: 'ValidationError'
          }
        });
      }
    }

    // Validate orderBy parameter
    const validOrderBy = ['scan_count', 'created_at', 'last_scanned_at'];
    if (orderBy && !validOrderBy.includes(orderBy)) {
      return res.status(400).json({
        error: {
          message: 'Invalid orderBy parameter. Must be one of: scan_count, created_at, last_scanned_at',
          type: 'ValidationError'
        }
      });
    }

    const options = {
      limit: parsedLimit,
      orderBy: orderBy || 'scan_count'
    };

    const rankings = await AnalyticsService.getLocationRankings(options);
    
    res.status(200).json({
      locations: rankings
    });
  } catch (error) {
    console.error('Error fetching location rankings:', error);
    res.status(500).json({
      error: {
        message: 'Failed to fetch location rankings',
        type: 'InternalServerError'
      }
    });
  }
});

export default router;
