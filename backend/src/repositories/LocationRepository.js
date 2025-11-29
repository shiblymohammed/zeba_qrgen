import { pool } from '../config/database.js';

/**
 * LocationRepository - Data access layer for locations table
 * Implements parameterized queries to prevent SQL injection
 */
class LocationRepository {
  /**
   * Create a new location
   * @param {Object} locationData - Location data
   * @param {string} locationData.location_name - Location name
   * @param {string} locationData.unique_id - Unique identifier
   * @param {string} locationData.unique_url - Unique URL for scanning
   * @param {string} [locationData.qr_code_path] - Path to QR code image
   * @param {string} [locationData.created_by] - User ID who created the location
   * @returns {Promise<Object>} Created location object
   */
  async create(locationData) {
    const { location_name, unique_id, unique_url, qr_code_path, created_by } = locationData;
    
    const query = `
      INSERT INTO locations (location_name, unique_id, unique_url, qr_code_path, created_by, created_at, scan_count)
      VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, 0)
      RETURNING id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
    `;
    
    const values = [location_name, unique_id, unique_url, qr_code_path || null, created_by || null];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      // Handle unique constraint violations
      if (error.code === '23505') {
        if (error.constraint === 'locations_unique_id_key') {
          throw new Error('Unique ID already exists');
        }
        throw new Error('Location name already exists');
      }
      throw error;
    }
  }

  /**
   * Find location by ID
   * @param {string} id - Location UUID
   * @returns {Promise<Object|null>} Location object or null if not found
   */
  async findById(id) {
    const query = `
      SELECT id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
      FROM locations
      WHERE id = $1
    `;
    
    const values = [id];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find location by unique ID
   * @param {string} uniqueId - Unique identifier
   * @returns {Promise<Object|null>} Location object or null if not found
   */
  async findByUniqueId(uniqueId) {
    const query = `
      SELECT id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
      FROM locations
      WHERE unique_id = $1
    `;
    
    const values = [uniqueId];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find all locations with pagination, filtering, and sorting
   * @param {Object} options - Query options
   * @param {number} [options.page=1] - Page number
   * @param {number} [options.limit=20] - Items per page
   * @param {string} [options.sortBy='created_at'] - Field to sort by
   * @param {string} [options.order='DESC'] - Sort order (ASC or DESC)
   * @param {string} [options.search] - Search term for location name
   * @returns {Promise<Object>} Object containing locations array and pagination info
   */
  async findAll(options = {}) {
    const {
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      order = 'DESC',
      search
    } = options;

    // Validate sortBy to prevent SQL injection
    const allowedSortFields = ['location_name', 'scan_count', 'created_at', 'last_scanned_at'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    
    // Validate order
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // Calculate offset
    const offset = (page - 1) * limit;
    
    // Build WHERE clause for search
    let whereClause = '';
    const values = [];
    let paramCount = 1;
    
    if (search) {
      whereClause = `WHERE location_name ILIKE $${paramCount}`;
      values.push(`%${search}%`);
      paramCount++;
    }
    
    // Query for locations
    const query = `
      SELECT id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
      FROM locations
      ${whereClause}
      ORDER BY ${sortField} ${sortOrder}
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    
    values.push(limit, offset);
    
    // Query for total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM locations
      ${whereClause}
    `;
    
    const countValues = search ? [search] : [];
    
    try {
      const [locationsResult, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, countValues)
      ]);
      
      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      
      return {
        locations: locationsResult.rows,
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
   * Update location data
   * @param {string} id - Location UUID
   * @param {Object} updateData - Data to update
   * @param {string} [updateData.location_name] - New location name
   * @param {string} [updateData.qr_code_path] - New QR code path
   * @returns {Promise<Object|null>} Updated location object or null if not found
   */
  async update(id, updateData) {
    const allowedFields = ['location_name', 'qr_code_path'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic UPDATE query with only provided fields
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key) && updateData[key] !== undefined) {
        updates.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    // If no valid fields to update, return null
    if (updates.length === 0) {
      return null;
    }

    // Add location ID as the last parameter
    values.push(id);

    const query = `
      UPDATE locations
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
    `;

    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Increment scan count for a location atomically
   * @param {string} id - Location UUID
   * @returns {Promise<Object|null>} Updated location object or null if not found
   */
  async incrementScanCount(id) {
    const query = `
      UPDATE locations
      SET scan_count = scan_count + 1,
          last_scanned_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, location_name, unique_id, unique_url, qr_code_path, scan_count, created_at, created_by, last_scanned_at
    `;
    
    const values = [id];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete a location
   * @param {string} id - Location UUID
   * @returns {Promise<boolean>} True if deleted, false if not found
   */
  async delete(id) {
    const query = `
      DELETE FROM locations
      WHERE id = $1
      RETURNING id
    `;
    
    const values = [id];
    
    try {
      const result = await pool.query(query, values);
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }
}

export default new LocationRepository();
