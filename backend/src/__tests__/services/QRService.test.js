import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import QRService from '../../services/QRService.js';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import LocationRepository from '../../repositories/LocationRepository.js';

// Mock dependencies
jest.mock('qrcode');
jest.mock('uuid');
jest.mock('../../repositories/LocationRepository.js');

describe('QRService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Set default environment variable
    process.env.QR_CODE_BASE_URL = 'http://localhost:5000';
  });

  describe('generateQRCode', () => {
    it('should generate a QR code successfully with unique ID', async () => {
      const locationName = 'Test Location';
      const createdBy = 'user-123';
      const mockUniqueId = 'unique-id-123';
      const mockQRCodeImage = 'data:image/png;base64,mockBase64String';
      const mockLocation = {
        id: 'location-id-123',
        location_name: locationName,
        unique_id: mockUniqueId,
        unique_url: `http://localhost:5000/api/scan/${mockUniqueId}`,
        qr_code_path: null,
        scan_count: 0,
        created_at: new Date('2024-01-01'),
        created_by: createdBy,
        last_scanned_at: null
      };

      // Mock no duplicate location
      LocationRepository.findAll.mockResolvedValue({
        locations: [],
        pagination: { page: 1, limit: 1, total: 0, totalPages: 0 }
      });

      // Mock UUID generation
      uuidv4.mockReturnValue(mockUniqueId);

      // Mock QR code generation
      QRCode.toDataURL.mockResolvedValue(mockQRCodeImage);

      // Mock location creation
      LocationRepository.create.mockResolvedValue(mockLocation);

      const result = await QRService.generateQRCode(locationName, createdBy);

      // Verify unique ID was generated
      expect(uuidv4).toHaveBeenCalled();

      // Verify QR code was generated with correct URL
      expect(QRCode.toDataURL).toHaveBeenCalledWith(
        `http://localhost:5000/api/scan/${mockUniqueId}`,
        {
          errorCorrectionLevel: 'M',
          type: 'image/png',
          width: 300,
          margin: 2
        }
      );

      // Verify location was created in database
      expect(LocationRepository.create).toHaveBeenCalledWith({
        location_name: locationName,
        unique_id: mockUniqueId,
        unique_url: `http://localhost:5000/api/scan/${mockUniqueId}`,
        qr_code_path: null,
        created_by: createdBy
      });

      // Verify result includes QR code image
      expect(result).toEqual({
        ...mockLocation,
        qrCodeImage: mockQRCodeImage
      });
    });

    it('should generate QR code without createdBy parameter', async () => {
      const locationName = 'Test Location';
      const mockUniqueId = 'unique-id-456';
      const mockQRCodeImage = 'data:image/png;base64,mockBase64String';

      LocationRepository.findAll.mockResolvedValue({
        locations: [],
        pagination: { page: 1, limit: 1, total: 0, totalPages: 0 }
      });

      uuidv4.mockReturnValue(mockUniqueId);
      QRCode.toDataURL.mockResolvedValue(mockQRCodeImage);
      LocationRepository.create.mockResolvedValue({
        id: 'location-id-456',
        location_name: locationName,
        unique_id: mockUniqueId,
        unique_url: `http://localhost:5000/api/scan/${mockUniqueId}`,
        qr_code_path: null,
        scan_count: 0,
        created_at: new Date(),
        created_by: null,
        last_scanned_at: null
      });

      await QRService.generateQRCode(locationName);

      expect(LocationRepository.create).toHaveBeenCalledWith({
        location_name: locationName,
        unique_id: mockUniqueId,
        unique_url: `http://localhost:5000/api/scan/${mockUniqueId}`,
        qr_code_path: null,
        created_by: null
      });
    });

    it('should throw error if duplicate location name exists', async () => {
      const locationName = 'Duplicate Location';
      const existingLocation = {
        id: 'existing-id',
        location_name: 'Duplicate Location',
        scan_count: 5,
        created_at: new Date('2024-01-01')
      };

      // Mock duplicate location found
      LocationRepository.findAll.mockResolvedValue({
        locations: [existingLocation],
        pagination: { page: 1, limit: 1, total: 1, totalPages: 1 }
      });

      await expect(QRService.generateQRCode(locationName)).rejects.toThrow('Location name already exists');

      // Verify QR code was not generated
      expect(QRCode.toDataURL).not.toHaveBeenCalled();
      expect(LocationRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error with 409 status code for duplicate location', async () => {
      const locationName = 'Duplicate Location';
      const existingLocation = {
        id: 'existing-id',
        location_name: 'Duplicate Location',
        scan_count: 5,
        created_at: new Date('2024-01-01')
      };

      LocationRepository.findAll.mockResolvedValue({
        locations: [existingLocation],
        pagination: { page: 1, limit: 1, total: 1, totalPages: 1 }
      });

      try {
        await QRService.generateQRCode(locationName);
        // If we reach here, the test should fail
        expect(true).toBe(false);
      } catch (error) {
        expect(error.statusCode).toBe(409);
        expect(error.existingLocation).toEqual(existingLocation);
      }
    });

    it('should throw error if QR code generation fails', async () => {
      const locationName = 'Test Location';
      const mockUniqueId = 'unique-id-789';

      LocationRepository.findAll.mockResolvedValue({
        locations: [],
        pagination: { page: 1, limit: 1, total: 0, totalPages: 0 }
      });

      uuidv4.mockReturnValue(mockUniqueId);
      QRCode.toDataURL.mockRejectedValue(new Error('QR generation failed'));

      await expect(QRService.generateQRCode(locationName)).rejects.toThrow('Failed to generate QR code: QR generation failed');

      // Verify location was not created
      expect(LocationRepository.create).not.toHaveBeenCalled();
    });

    it('should use custom QR_CODE_BASE_URL from environment', async () => {
      process.env.QR_CODE_BASE_URL = 'https://example.com';
      const locationName = 'Test Location';
      const mockUniqueId = 'unique-id-custom';

      LocationRepository.findAll.mockResolvedValue({
        locations: [],
        pagination: { page: 1, limit: 1, total: 0, totalPages: 0 }
      });

      uuidv4.mockReturnValue(mockUniqueId);
      QRCode.toDataURL.mockResolvedValue('data:image/png;base64,test');
      LocationRepository.create.mockResolvedValue({
        id: 'location-id',
        location_name: locationName,
        unique_id: mockUniqueId,
        unique_url: `https://example.com/api/scan/${mockUniqueId}`,
        qr_code_path: null,
        scan_count: 0,
        created_at: new Date(),
        created_by: null,
        last_scanned_at: null
      });

      await QRService.generateQRCode(locationName);

      expect(QRCode.toDataURL).toHaveBeenCalledWith(
        `https://example.com/api/scan/${mockUniqueId}`,
        expect.any(Object)
      );
    });
  });

  describe('checkDuplicateLocation', () => {
    it('should return null if no duplicate location exists', async () => {
      const locationName = 'Unique Location';

      LocationRepository.findAll.mockResolvedValue({
        locations: [],
        pagination: { page: 1, limit: 1, total: 0, totalPages: 0 }
      });

      const result = await QRService.checkDuplicateLocation(locationName);

      expect(result).toBeNull();
      expect(LocationRepository.findAll).toHaveBeenCalledWith({
        search: locationName,
        limit: 1
      });
    });

    it('should return existing location if exact match found (case-insensitive)', async () => {
      const locationName = 'Test Location';
      const existingLocation = {
        id: 'existing-id',
        location_name: 'Test Location',
        scan_count: 10,
        created_at: new Date('2024-01-01')
      };

      LocationRepository.findAll.mockResolvedValue({
        locations: [existingLocation],
        pagination: { page: 1, limit: 1, total: 1, totalPages: 1 }
      });

      const result = await QRService.checkDuplicateLocation(locationName);

      expect(result).toEqual(existingLocation);
    });

    it('should match location names case-insensitively', async () => {
      const locationName = 'test location';
      const existingLocation = {
        id: 'existing-id',
        location_name: 'Test Location',
        scan_count: 10,
        created_at: new Date('2024-01-01')
      };

      LocationRepository.findAll.mockResolvedValue({
        locations: [existingLocation],
        pagination: { page: 1, limit: 1, total: 1, totalPages: 1 }
      });

      const result = await QRService.checkDuplicateLocation(locationName);

      expect(result).toEqual(existingLocation);
    });

    it('should return null if search returns partial match but not exact', async () => {
      const locationName = 'Test';
      const partialMatch = {
        id: 'partial-id',
        location_name: 'Test Location 123',
        scan_count: 5,
        created_at: new Date('2024-01-01')
      };

      LocationRepository.findAll.mockResolvedValue({
        locations: [partialMatch],
        pagination: { page: 1, limit: 1, total: 1, totalPages: 1 }
      });

      const result = await QRService.checkDuplicateLocation(locationName);

      expect(result).toBeNull();
    });
  });

  describe('getLocationById', () => {
    it('should return location with regenerated QR code', async () => {
      const locationId = 'location-id-123';
      const mockLocation = {
        id: locationId,
        location_name: 'Test Location',
        unique_id: 'unique-id-123',
        unique_url: 'http://localhost:5000/api/scan/unique-id-123',
        qr_code_path: null,
        scan_count: 5,
        created_at: new Date('2024-01-01'),
        created_by: 'user-123',
        last_scanned_at: new Date('2024-01-02')
      };
      const mockQRCodeImage = 'data:image/png;base64,regeneratedQR';

      LocationRepository.findById.mockResolvedValue(mockLocation);
      QRCode.toDataURL.mockResolvedValue(mockQRCodeImage);

      const result = await QRService.getLocationById(locationId);

      expect(LocationRepository.findById).toHaveBeenCalledWith(locationId);
      expect(QRCode.toDataURL).toHaveBeenCalledWith(
        mockLocation.unique_url,
        {
          errorCorrectionLevel: 'M',
          type: 'image/png',
          width: 300,
          margin: 2
        }
      );
      expect(result).toEqual({
        ...mockLocation,
        qrCodeImage: mockQRCodeImage
      });
    });

    it('should return null if location not found', async () => {
      const locationId = 'non-existent-id';

      LocationRepository.findById.mockResolvedValue(null);

      const result = await QRService.getLocationById(locationId);

      expect(result).toBeNull();
      expect(QRCode.toDataURL).not.toHaveBeenCalled();
    });

    it('should return location without QR code if regeneration fails', async () => {
      const locationId = 'location-id-456';
      const mockLocation = {
        id: locationId,
        location_name: 'Test Location',
        unique_id: 'unique-id-456',
        unique_url: 'http://localhost:5000/api/scan/unique-id-456',
        qr_code_path: null,
        scan_count: 3,
        created_at: new Date('2024-01-01'),
        created_by: 'user-123',
        last_scanned_at: null
      };

      LocationRepository.findById.mockResolvedValue(mockLocation);
      QRCode.toDataURL.mockRejectedValue(new Error('QR generation failed'));

      const result = await QRService.getLocationById(locationId);

      expect(result).toEqual(mockLocation);
      expect(result.qrCodeImage).toBeUndefined();
    });
  });

  describe('getAllLocations', () => {
    it('should return all locations with default options', async () => {
      const mockResult = {
        locations: [
          {
            id: 'loc-1',
            location_name: 'Location 1',
            scan_count: 10,
            created_at: new Date('2024-01-01')
          },
          {
            id: 'loc-2',
            location_name: 'Location 2',
            scan_count: 5,
            created_at: new Date('2024-01-02')
          }
        ],
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1
        }
      };

      LocationRepository.findAll.mockResolvedValue(mockResult);

      const result = await QRService.getAllLocations();

      expect(LocationRepository.findAll).toHaveBeenCalledWith({});
      expect(result).toEqual(mockResult);
    });

    it('should pass options to LocationRepository', async () => {
      const options = {
        page: 2,
        limit: 10,
        sortBy: 'scan_count',
        order: 'DESC',
        search: 'test'
      };

      const mockResult = {
        locations: [],
        pagination: {
          page: 2,
          limit: 10,
          total: 0,
          totalPages: 0
        }
      };

      LocationRepository.findAll.mockResolvedValue(mockResult);

      const result = await QRService.getAllLocations(options);

      expect(LocationRepository.findAll).toHaveBeenCalledWith(options);
      expect(result).toEqual(mockResult);
    });
  });
});
