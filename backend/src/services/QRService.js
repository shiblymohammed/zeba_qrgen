import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import LocationRepository from '../repositories/LocationRepository.js';

/**
 * QRService - Business logic for QR code generation and location management
 */
class QRService {
  /**
   * Generate a QR code for a location
   * @param {string} locationName - Name of the location
   * @param {string} [createdBy] - User ID who created the location
   * @returns {Promise<Object>} Location object with QR code image (base64)
   */
  async generateQRCode(locationName, createdBy = null) {
    // Check for duplicate location name
    const existingLocation = await this.checkDuplicateLocation(locationName);
    if (existingLocation) {
      const error = new Error('Location name already exists');
      error.statusCode = 409;
      error.existingLocation = existingLocation;
      throw error;
    }

    // Generate unique ID
    const uniqueId = uuidv4();
    
    // Create unique URL
    const baseUrl = process.env.QR_CODE_BASE_URL || 'http://localhost:5000';
    const uniqueUrl = `${baseUrl}/api/scan/${uniqueId}`;
    
    // Generate QR code as base64 string
    let qrCodeImage;
    try {
      qrCodeImage = await QRCode.toDataURL(uniqueUrl, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 300,
        margin: 2
      });
    } catch (error) {
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
    
    // Create location in database
    const locationData = {
      location_name: locationName,
      unique_id: uniqueId,
      unique_url: uniqueUrl,
      qr_code_path: null, // We're returning base64, not storing files
      created_by: createdBy
    };
    
    const location = await LocationRepository.create(locationData);
    
    // Return location with QR code image
    return {
      ...location,
      qrCodeImage
    };
  }

  /**
   * Get location by ID
   * @param {string} id - Location UUID
   * @returns {Promise<Object|null>} Location object with QR code regenerated
   */
  async getLocationById(id) {
    const location = await LocationRepository.findById(id);
    
    if (!location) {
      return null;
    }
    
    // Regenerate QR code from unique URL
    try {
      const qrCodeImage = await QRCode.toDataURL(location.unique_url, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 300,
        margin: 2
      });
      
      return {
        ...location,
        qrCodeImage
      };
    } catch (error) {
      // Return location without QR code if generation fails
      return location;
    }
  }

  /**
   * Get all locations with pagination and filtering
   * @param {Object} options - Query options
   * @param {number} [options.page] - Page number
   * @param {number} [options.limit] - Items per page
   * @param {string} [options.sortBy] - Field to sort by
   * @param {string} [options.order] - Sort order
   * @param {string} [options.search] - Search term
   * @returns {Promise<Object>} Object containing locations array and pagination info
   */
  async getAllLocations(options = {}) {
    return await LocationRepository.findAll(options);
  }

  /**
   * Check if a location name already exists
   * @param {string} locationName - Location name to check
   * @returns {Promise<Object|null>} Existing location or null
   */
  async checkDuplicateLocation(locationName) {
    // Use findAll with search to check for exact match
    const result = await LocationRepository.findAll({
      search: locationName,
      limit: 1
    });
    
    // Check if any location matches exactly (case-insensitive)
    const exactMatch = result.locations.find(
      loc => loc.location_name.toLowerCase() === locationName.toLowerCase()
    );
    
    return exactMatch || null;
  }
}

export default new QRService();
