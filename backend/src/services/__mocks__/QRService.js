import { jest } from '@jest/globals';

const generateQRCode = jest.fn();
const getLocationById = jest.fn();
const getAllLocations = jest.fn();
const checkDuplicateLocation = jest.fn();

export default {
  generateQRCode,
  getLocationById,
  getAllLocations,
  checkDuplicateLocation
};
