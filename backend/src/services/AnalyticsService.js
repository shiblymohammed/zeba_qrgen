import { pool } from '../config/database.js';

/**
 * AnalyticsService - Business logic for analytics and dashboard statistics
 */
class AnalyticsService {
  /**
   * Get overview statistics for the dashboard
   * @returns {Promise<Object>} Overview statistics including total scans, locations, and most scanned location
   */
  async getOverviewStats() {
    try {
      // Query for total scans
      const totalScansQuery = `
        SELECT COUNT(*) as total_scans
        FROM scans
      `;

      // Query for total locations
      const totalLocationsQuery = `
        SELECT COUNT(*) as total_locations
        FROM locations
      `;

      // Query for most scanned location
      const mostScannedQuery = `
        SELECT id, location_name, scan_count
        FROM locations
        WHERE scan_count > 0
        ORDER BY scan_count DESC
        LIMIT 1
      `;

      // Query for scans today
      const scansTodayQuery = `
        SELECT COUNT(*) as scans_today
        FROM scans
        WHERE scanned_at >= CURRENT_DATE
      `;

      // Query for scans this week
      const scansThisWeekQuery = `
        SELECT COUNT(*) as scans_this_week
        FROM scans
        WHERE scanned_at >= DATE_TRUNC('week', CURRENT_DATE)
      `;

      // Query for scans this month
      const scansThisMonthQuery = `
        SELECT COUNT(*) as scans_this_month
        FROM scans
        WHERE scanned_at >= DATE_TRUNC('month', CURRENT_DATE)
      `;

      // Execute all queries in parallel
      const [
        totalScansResult,
        totalLocationsResult,
        mostScannedResult,
        scansTodayResult,
        scansThisWeekResult,
        scansThisMonthResult
      ] = await Promise.all([
        pool.query(totalScansQuery),
        pool.query(totalLocationsQuery),
        pool.query(mostScannedQuery),
        pool.query(scansTodayQuery),
        pool.query(scansThisWeekQuery),
        pool.query(scansThisMonthQuery)
      ]);

      // Build response object
      const stats = {
        totalScans: parseInt(totalScansResult.rows[0].total_scans),
        totalLocations: parseInt(totalLocationsResult.rows[0].total_locations),
        mostScannedLocation: mostScannedResult.rows[0] || null,
        scansToday: parseInt(scansTodayResult.rows[0].scans_today),
        scansThisWeek: parseInt(scansThisWeekResult.rows[0].scans_this_week),
        scansThisMonth: parseInt(scansThisMonthResult.rows[0].scans_this_month)
      };

      return stats;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get trend data for scans over time
   * @param {Object} options - Query options
   * @param {string} [options.period='7d'] - Time period (7d, 30d, 90d, 1y)
   * @param {string} [options.locationId] - Optional location ID filter
   * @param {string} [options.groupBy='daily'] - Grouping interval (daily, weekly, monthly)
   * @returns {Promise<Array>} Array of trend data points
   */
  async getTrendData(options = {}) {
    const { period = '7d', locationId, groupBy = 'daily' } = options;

    try {
      // Determine date range based on period
      let startDate;
      const endDate = new Date();

      switch (period) {
        case '7d':
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);
          break;
        case '30d':
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 30);
          break;
        case '90d':
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 90);
          break;
        case '1y':
          startDate = new Date();
          startDate.setFullYear(startDate.getFullYear() - 1);
          break;
        default:
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);
      }

      // Determine date truncation based on groupBy
      let dateTrunc;
      let dateFormat;
      
      switch (groupBy) {
        case 'daily':
          dateTrunc = 'day';
          dateFormat = 'YYYY-MM-DD';
          break;
        case 'weekly':
          dateTrunc = 'week';
          dateFormat = 'YYYY-MM-DD';
          break;
        case 'monthly':
          dateTrunc = 'month';
          dateFormat = 'YYYY-MM';
          break;
        default:
          dateTrunc = 'day';
          dateFormat = 'YYYY-MM-DD';
      }

      // Build query with optional location filter
      const whereClauses = ['scanned_at >= $1', 'scanned_at <= $2'];
      const values = [startDate, endDate];
      let paramCount = 3;

      if (locationId) {
        whereClauses.push(`location_id = $${paramCount}`);
        values.push(locationId);
        paramCount++;
      }

      const query = `
        SELECT 
          DATE_TRUNC('${dateTrunc}', scanned_at) as date,
          COUNT(*) as scan_count
        FROM scans
        WHERE ${whereClauses.join(' AND ')}
        GROUP BY DATE_TRUNC('${dateTrunc}', scanned_at)
        ORDER BY date ASC
      `;

      const result = await pool.query(query, values);

      // Format the results
      const trendData = result.rows.map(row => ({
        date: this.formatDate(row.date, dateFormat),
        scanCount: parseInt(row.scan_count)
      }));

      return trendData;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get location rankings by scan count
   * @param {Object} options - Query options
   * @param {number} [options.limit=10] - Number of top locations to return
   * @param {string} [options.orderBy='scan_count'] - Field to order by
   * @returns {Promise<Array>} Array of locations with rankings
   */
  async getLocationRankings(options = {}) {
    const { limit = 10, orderBy = 'scan_count' } = options;

    try {
      // Validate orderBy to prevent SQL injection
      const allowedOrderFields = ['scan_count', 'created_at', 'last_scanned_at'];
      const orderField = allowedOrderFields.includes(orderBy) ? orderBy : 'scan_count';

      const query = `
        SELECT 
          id,
          location_name,
          scan_count,
          created_at,
          last_scanned_at
        FROM locations
        ORDER BY ${orderField} DESC
        LIMIT $1
      `;

      const values = [limit];
      const result = await pool.query(query, values);

      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Format date based on format string
   * @param {Date} date - Date to format
   * @param {string} format - Format string (YYYY-MM-DD or YYYY-MM)
   * @returns {string} Formatted date string
   */
  formatDate(date, format) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    if (format === 'YYYY-MM-DD') {
      return `${year}-${month}-${day}`;
    } else if (format === 'YYYY-MM') {
      return `${year}-${month}`;
    }

    return d.toISOString().split('T')[0];
  }
}

export default new AnalyticsService();
