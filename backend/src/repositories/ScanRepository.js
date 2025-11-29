import { pool } from '../config/database.js';

/**
 * ScanRepository - Data access layer for scans table
 * Implements parameterized queries to prevent SQL injection
 */
class ScanRepository {
  /**
   * Create a new scan record
   * @param {Object} scanData - Scan data
   * @param {string} scanData.location_id - Location UUID
   * @param {string} [scanData.user_agent] - User agent string
   * @param {string} [scanData.ip_address] - IP address
   * @param {string} [scanData.referrer] - Referrer URL
   * @param {string} [scanData.geo_country] - Country code
   * @param {string} [scanData.geo_city] - City name
   * @returns {Promise<Object>} Created scan object
   */
  async create(scanData) {
    const { location_id, user_agent, ip_address, referrer, geo_country, geo_city } = scanData;
    
    const query = `
      INSERT INTO scans (location_id, scanned_at, user_agent, ip_address, referrer, geo_country, geo_city)
      VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6)
      RETURNING id, location_id, scanned_at, user_agent, ip_address, referrer, geo_country, geo_city
    `;
    
    const values = [
      location_id,
      user_agent || null,
      ip_address || null,
      referrer || null,
      geo_country || null,
      geo_city || null
    ];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find scans by location ID with pagination
   * @param {string} locationId - Location UUID
   * @param {Object} options - Query options
   * @param {number} [options.page=1] - Page number
   * @param {number} [options.limit=50] - Items per page
   * @returns {Promise<Object>} Object containing scans array and pagination info
   */
  async findByLocationId(locationId, options = {}) {
    const { page = 1, limit = 50 } = options;
    
    // Calculate offset
    const offset = (page - 1) * limit;
    
    // Query for scans
    const query = `
      SELECT s.id, s.location_id, s.scanned_at, s.user_agent, s.ip_address, s.referrer, s.geo_country, s.geo_city,
             l.location_name
      FROM scans s
      JOIN locations l ON s.location_id = l.id
      WHERE s.location_id = $1
      ORDER BY s.scanned_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const values = [locationId, limit, offset];
    
    // Query for total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM scans
      WHERE location_id = $1
    `;
    
    const countValues = [locationId];
    
    try {
      const [scansResult, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, countValues)
      ]);
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        scans: scansResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find all scans with pagination and filtering
   * @param {Object} options - Query options
   * @param {number} [options.page=1] - Page number
   * @param {number} [options.limit=50] - Items per page
   * @param {string} [options.locationId] - Filter by location ID
   * @param {Date} [options.startDate] - Filter by start date
   * @param {Date} [options.endDate] - Filter by end date
   * @returns {Promise<Object>} Object containing scans array and pagination info
   */
  async findAll(options = {}) {
    const {
      page = 1,
      limit = 50,
      locationId,
      startDate,
      endDate
    } = options;

    // Calculate offset
    const offset = (page - 1) * limit;
    
    // Build WHERE clause
    const whereClauses = [];
    const values = [];
    let paramCount = 1;
    
    if (locationId) {
      whereClauses.push(`s.location_id = $${paramCount}`);
      values.push(locationId);
      paramCount++;
    }
    
    if (startDate) {
      whereClauses.push(`s.scanned_at >= $${paramCount}`);
      values.push(startDate);
      paramCount++;
    }
    
    if (endDate) {
      whereClauses.push(`s.scanned_at <= $${paramCount}`);
      values.push(endDate);
      paramCount++;
    }
    
    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    
    // Add pagination parameters
    values.push(limit, offset);
    
    // Query for scans
    const query = `
      SELECT s.id, s.location_id, s.scanned_at, s.user_agent, s.ip_address, s.referrer, s.geo_country, s.geo_city,
             l.location_name
      FROM scans s
      JOIN locations l ON s.location_id = l.id
      ${whereClause}
      ORDER BY s.scanned_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    
    // Query for total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM scans s
      ${whereClause}
    `;
    
    const countValues = values.slice(0, paramCount - 1);
    
    try {
      const [scansResult, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, countValues)
      ]);
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        scans: scansResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Count scans by location
   * @param {string} locationId - Location UUID
   * @returns {Promise<number>} Total scan count for the location
   */
  async countByLocation(locationId) {
    const query = `
      SELECT COUNT(*) as total
      FROM scans
      WHERE location_id = $1
    `;
    
    const values = [locationId];
    
    try {
      const result = await pool.query(query, values);
      return parseInt(result.rows[0].total);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Count scans within a date range
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @param {string} [locationId] - Optional location ID filter
   * @returns {Promise<number>} Total scan count in the date range
   */
  async countByDateRange(startDate, endDate, locationId = null) {
    const whereClauses = ['scanned_at >= $1', 'scanned_at <= $2'];
    const values = [startDate, endDate];
    
    if (locationId) {
      whereClauses.push('location_id = $3');
      values.push(locationId);
    }
    
    const query = `
      SELECT COUNT(*) as total
      FROM scans
      WHERE ${whereClauses.join(' AND ')}
    `;
    
    try {
      const result = await pool.query(query, values);
      return parseInt(result.rows[0].total);
    } catch (error) {
      throw error;
    }
  }
}

export default new ScanRepository();
