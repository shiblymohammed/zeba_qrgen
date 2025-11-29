import ScanRepository from '../repositories/ScanRepository.js';
import LocationRepository from '../repositories/LocationRepository.js';

/**
 * ScanService - Business logic for scan tracking and log management
 */
class ScanService {
  /**
   * Record a scan event
   * @param {string} uniqueId - Unique location identifier
   * @param {Object} metadata - Scan metadata
   * @param {string} [metadata.userAgent] - User agent string
   * @param {string} [metadata.ipAddress] - IP address
   * @param {string} [metadata.referrer] - Referrer URL
   * @returns {Promise<Object>} Object containing location and scan data
   */
  async recordScan(uniqueId, metadata = {}) {
    // Find location by unique ID
    const location = await LocationRepository.findByUniqueId(uniqueId);
    
    if (!location) {
      const error = new Error('Location not found');
      error.statusCode = 404;
      throw error;
    }
    
    // Extract metadata
    const { userAgent, ipAddress, referrer } = metadata;
    
    // Create scan record
    const scanData = {
      location_id: location.id,
      user_agent: userAgent,
      ip_address: ipAddress,
      referrer: referrer
    };
    
    const scan = await ScanRepository.create(scanData);
    
    // Increment location scan count atomically
    const updatedLocation = await LocationRepository.incrementScanCount(location.id);
    
    return {
      location: updatedLocation,
      scan
    };
  }

  /**
   * Get scan logs with pagination and filtering
   * @param {Object} options - Query options
   * @param {number} [options.page] - Page number
   * @param {number} [options.limit] - Items per page
   * @param {string} [options.locationId] - Filter by location ID
   * @param {Date|string} [options.startDate] - Filter by start date
   * @param {Date|string} [options.endDate] - Filter by end date
   * @returns {Promise<Object>} Object containing scans array and pagination info
   */
  async getScanLogs(options = {}) {
    // Convert date strings to Date objects if needed
    const filters = { ...options };
    
    if (filters.startDate && typeof filters.startDate === 'string') {
      filters.startDate = new Date(filters.startDate);
    }
    
    if (filters.endDate && typeof filters.endDate === 'string') {
      filters.endDate = new Date(filters.endDate);
    }
    
    return await ScanRepository.findAll(filters);
  }

  /**
   * Get scans for a specific location
   * @param {string} locationId - Location UUID
   * @param {Object} options - Query options
   * @param {number} [options.page] - Page number
   * @param {number} [options.limit] - Items per page
   * @returns {Promise<Object>} Object containing scans array and pagination info
   */
  async getScansByLocation(locationId, options = {}) {
    return await ScanRepository.findByLocationId(locationId, options);
  }

  /**
   * Export scans to CSV format
   * @param {Object} options - Filter options
   * @param {string} [options.locationId] - Filter by location ID
   * @param {Date|string} [options.startDate] - Filter by start date
   * @param {Date|string} [options.endDate] - Filter by end date
   * @returns {Promise<string>} CSV formatted string
   */
  async exportScansToCSV(options = {}) {
    // Get all scans without pagination (or with a very high limit)
    const filters = { ...options, limit: 100000, page: 1 };
    
    // Convert date strings to Date objects if needed
    if (filters.startDate && typeof filters.startDate === 'string') {
      filters.startDate = new Date(filters.startDate);
    }
    
    if (filters.endDate && typeof filters.endDate === 'string') {
      filters.endDate = new Date(filters.endDate);
    }
    
    const result = await ScanRepository.findAll(filters);
    const scans = result.scans;
    
    // CSV headers
    const headers = [
      'Scan ID',
      'Location Name',
      'Location ID',
      'Scanned At',
      'User Agent',
      'IP Address',
      'Referrer',
      'Country',
      'City'
    ];
    
    // Build CSV content
    let csv = headers.join(',') + '\n';
    
    scans.forEach(scan => {
      const row = [
        this.escapeCsvField(scan.id),
        this.escapeCsvField(scan.location_name),
        this.escapeCsvField(scan.location_id),
        this.escapeCsvField(this.formatTimestamp(scan.scanned_at)),
        this.escapeCsvField(scan.user_agent || ''),
        this.escapeCsvField(scan.ip_address || ''),
        this.escapeCsvField(scan.referrer || ''),
        this.escapeCsvField(scan.geo_country || ''),
        this.escapeCsvField(scan.geo_city || '')
      ];
      
      csv += row.join(',') + '\n';
    });
    
    return csv;
  }

  /**
   * Escape CSV field to handle commas, quotes, and newlines
   * @param {string} field - Field value
   * @returns {string} Escaped field value
   */
  escapeCsvField(field) {
    if (field === null || field === undefined) {
      return '';
    }
    
    const stringField = String(field);
    
    // If field contains comma, quote, or newline, wrap in quotes and escape quotes
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }
    
    return stringField;
  }

  /**
   * Format timestamp to human-readable format
   * @param {Date|string} timestamp - Timestamp to format
   * @returns {string} Formatted timestamp
   */
  formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toISOString();
  }
}

export default new ScanService();
