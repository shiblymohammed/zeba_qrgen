import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import qrRouter from '../../routes/qr.js';
import QRService from '../../services/QRService.js';
import { authenticateToken } from '../../middleware/auth.js';

// Mock dependencies
jest.mock('../../services/QRService.js');
jest.mock('../../middleware/auth.js');

describe('QR Routes - Integration Tests', () => {
  let app;

  beforeEach(() => {
    // Create a fresh Express app for each test
    app = express();
    app.use(express.json());
    
    // Mock authentication middleware to always pass
    authenticateToken.mockImplementation((req, res, next) => {
      req.user = { id: 'test-user-id', username: 'testuser' };
      next();
    });
    
    app.use('/api/qr', qrRouter);
    
    jest.clearAllMocks();
  });

  describe('POST /api/qr/generate', () => {
    it('should generate QR code successfully with valid location name', async () => {
      const locationName = 'Test Location';
      const mockLocation = {
        id: 'location-id-123',
        location_name: locationName,
        unique_id: 'unique-id-123',
        unique_url: 'http://localhost:5000/api/scan/unique-id-123',
        qrCodeImage: 'data:image/png;base64,mockBase64String',
        scan_count: 0,
        created_at: new Date('2024-01-01T00:00:00.000Z')
      };

      QRService.generateQRCode.mockResolvedValue(mockLocation);

      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName })
        .expect(201);

      expect(response.body).toEqual({
        message: 'QR code generated successfully',
        location: {
          id: mockLocation.id,
          locationName: mockLocation.location_name,
          uniqueUrl: mockLocation.unique_url,
          qrCodeImage: mockLocation.qrCodeImage,
          scanCount: mockLocation.scan_count,
          createdAt: mockLocation.created_at.toISOString()
        }
      });

      expect(QRService.generateQRCode).toHaveBeenCalledWith(locationName, 'test-user-id');
    });

    it('should trim whitespace from location name', async () => {
      const locationName = '  Test Location  ';
      const mockLocation = {
        id: 'location-id-123',
        location_name: 'Test Location',
        unique_id: 'unique-id-123',
        unique_url: 'http://localhost:5000/api/scan/unique-id-123',
        qrCodeImage: 'data:image/png;base64,mockBase64String',
        scan_count: 0,
        created_at: new Date('2024-01-01')
      };

      QRService.generateQRCode.mockResolvedValue(mockLocation);

      await request(app)
        .post('/api/qr/generate')
        .send({ locationName })
        .expect(201);

      expect(QRService.generateQRCode).toHaveBeenCalledWith('Test Location', 'test-user-id');
    });

    it('should return 400 if location name is missing', async () => {
      const response = await request(app)
        .post('/api/qr/generate')
        .send({})
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Location name is required',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name is required'
          }
        }
      });

      expect(QRService.generateQRCode).not.toHaveBeenCalled();
    });

    it('should return 400 if location name is empty string', async () => {
      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName: '   ' })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid location name format',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name must be a non-empty string'
          }
        }
      });

      expect(QRService.generateQRCode).not.toHaveBeenCalled();
    });

    it('should return 400 if location name is not a string', async () => {
      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName: 123 })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid location name format',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name must be a non-empty string'
          }
        }
      });

      expect(QRService.generateQRCode).not.toHaveBeenCalled();
    });

    it('should return 400 if location name exceeds 255 characters', async () => {
      const longLocationName = 'a'.repeat(256);

      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName: longLocationName })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Location name is too long',
          type: 'ValidationError',
          fields: {
            locationName: 'Location name must not exceed 255 characters'
          }
        }
      });

      expect(QRService.generateQRCode).not.toHaveBeenCalled();
    });

    it('should return 409 if duplicate location name exists', async () => {
      const locationName = 'Duplicate Location';
      const existingLocation = {
        id: 'existing-id',
        location_name: locationName,
        scan_count: 5,
        created_at: new Date('2024-01-01')
      };

      const error = new Error('Location name already exists');
      error.statusCode = 409;
      error.existingLocation = existingLocation;

      QRService.generateQRCode.mockRejectedValue(error);

      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName })
        .expect(409);

      expect(response.body).toEqual({
        error: {
          message: 'Location name already exists',
          type: 'DuplicateError',
          existingLocation: {
            id: existingLocation.id,
            locationName: existingLocation.location_name,
            scanCount: existingLocation.scan_count,
            createdAt: existingLocation.created_at.toISOString()
          }
        }
      });
    });

    it('should return 500 on internal server error', async () => {
      const locationName = 'Test Location';

      QRService.generateQRCode.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName })
        .expect(500);

      expect(response.body).toEqual({
        error: {
          message: 'An error occurred while generating QR code',
          type: 'InternalServerError'
        }
      });
    });

    it('should verify QR code image is valid base64 string', async () => {
      const locationName = 'Test Location';
      const base64Pattern = /^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/;
      const mockLocation = {
        id: 'location-id-123',
        location_name: locationName,
        unique_id: 'unique-id-123',
        unique_url: 'http://localhost:5000/api/scan/unique-id-123',
        qrCodeImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        scan_count: 0,
        created_at: new Date('2024-01-01')
      };

      QRService.generateQRCode.mockResolvedValue(mockLocation);

      const response = await request(app)
        .post('/api/qr/generate')
        .send({ locationName })
        .expect(201);

      // Verify the QR code image is a valid base64 data URL
      expect(response.body.location.qrCodeImage).toMatch(base64Pattern);
    });
  });

  describe('GET /api/qr/locations', () => {
    it('should return all locations with default pagination', async () => {
      const mockResult = {
        locations: [
          {
            id: 'loc-1',
            location_name: 'Location 1',
            unique_url: 'http://localhost:5000/api/scan/unique-1',
            scan_count: 10,
            created_at: new Date('2024-01-01'),
            last_scanned_at: new Date('2024-01-02')
          },
          {
            id: 'loc-2',
            location_name: 'Location 2',
            unique_url: 'http://localhost:5000/api/scan/unique-2',
            scan_count: 5,
            created_at: new Date('2024-01-03'),
            last_scanned_at: null
          }
        ],
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1
        }
      };

      QRService.getAllLocations.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/api/qr/locations')
        .expect(200);

      expect(response.body.locations).toHaveLength(2);
      expect(response.body.locations[0]).toEqual({
        id: 'loc-1',
        locationName: 'Location 1',
        uniqueUrl: 'http://localhost:5000/api/scan/unique-1',
        scanCount: 10,
        createdAt: mockResult.locations[0].created_at.toISOString(),
        lastScannedAt: mockResult.locations[0].last_scanned_at.toISOString()
      });
      expect(response.body.pagination).toEqual(mockResult.pagination);

      expect(QRService.getAllLocations).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'created_at',
        order: 'DESC',
        search: undefined
      });
    });

    it('should support custom pagination parameters', async () => {
      const mockResult = {
        locations: [],
        pagination: {
          page: 2,
          limit: 10,
          total: 25,
          totalPages: 3
        }
      };

      QRService.getAllLocations.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/api/qr/locations')
        .query({ page: 2, limit: 10 })
        .expect(200);

      expect(QRService.getAllLocations).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        sortBy: 'created_at',
        order: 'DESC',
        search: undefined
      });
    });

    it('should support sorting and filtering', async () => {
      const mockResult = {
        locations: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0
        }
      };

      QRService.getAllLocations.mockResolvedValue(mockResult);

      await request(app)
        .get('/api/qr/locations')
        .query({ sortBy: 'scan_count', order: 'ASC', search: 'test' })
        .expect(200);

      expect(QRService.getAllLocations).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'scan_count',
        order: 'ASC',
        search: 'test'
      });
    });

    it('should return 400 for invalid page number', async () => {
      const response = await request(app)
        .get('/api/qr/locations')
        .query({ page: 0 })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid page number',
          type: 'ValidationError'
        }
      });

      expect(QRService.getAllLocations).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid limit', async () => {
      const response = await request(app)
        .get('/api/qr/locations')
        .query({ limit: 101 })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid limit (must be between 1 and 100)',
          type: 'ValidationError'
        }
      });

      expect(QRService.getAllLocations).not.toHaveBeenCalled();
    });

    it('should return 500 on internal server error', async () => {
      QRService.getAllLocations.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/qr/locations')
        .expect(500);

      expect(response.body).toEqual({
        error: {
          message: 'An error occurred while fetching locations',
          type: 'InternalServerError'
        }
      });
    });
  });

  describe('GET /api/qr/locations/:id', () => {
    it('should return location by ID with QR code', async () => {
      const locationId = '123e4567-e89b-12d3-a456-426614174000';
      const mockLocation = {
        id: locationId,
        location_name: 'Test Location',
        unique_url: 'http://localhost:5000/api/scan/unique-123',
        qrCodeImage: 'data:image/png;base64,mockBase64String',
        scan_count: 15,
        created_at: new Date('2024-01-01'),
        last_scanned_at: new Date('2024-01-05')
      };

      QRService.getLocationById.mockResolvedValue(mockLocation);

      const response = await request(app)
        .get(`/api/qr/locations/${locationId}`)
        .expect(200);

      expect(response.body.location).toEqual({
        id: mockLocation.id,
        locationName: mockLocation.location_name,
        uniqueUrl: mockLocation.unique_url,
        qrCodeImage: mockLocation.qrCodeImage,
        scanCount: mockLocation.scan_count,
        createdAt: mockLocation.created_at.toISOString(),
        lastScannedAt: mockLocation.last_scanned_at.toISOString()
      });

      expect(QRService.getLocationById).toHaveBeenCalledWith(locationId);
    });

    it('should return 404 if location not found', async () => {
      const locationId = '123e4567-e89b-12d3-a456-426614174000';

      QRService.getLocationById.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/qr/locations/${locationId}`)
        .expect(404);

      expect(response.body).toEqual({
        error: {
          message: 'Location not found',
          type: 'NotFoundError'
        }
      });
    });

    it('should return 400 for invalid UUID format', async () => {
      const invalidId = 'not-a-valid-uuid';

      const response = await request(app)
        .get(`/api/qr/locations/${invalidId}`)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          message: 'Invalid location ID format',
          type: 'ValidationError'
        }
      });

      expect(QRService.getLocationById).not.toHaveBeenCalled();
    });

    it('should return 500 on internal server error', async () => {
      const locationId = '123e4567-e89b-12d3-a456-426614174000';

      QRService.getLocationById.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get(`/api/qr/locations/${locationId}`)
        .expect(500);

      expect(response.body).toEqual({
        error: {
          message: 'An error occurred while fetching location',
          type: 'InternalServerError'
        }
      });
    });
  });
});
