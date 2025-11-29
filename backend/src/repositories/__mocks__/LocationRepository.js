import { jest } from '@jest/globals';

const create = jest.fn();
const findById = jest.fn();
const findByUniqueId = jest.fn();
const findAll = jest.fn();
const update = jest.fn();
const incrementScanCount = jest.fn();
const deleteLocation = jest.fn();

export default {
  create,
  findById,
  findByUniqueId,
  findAll,
  update,
  incrementScanCount,
  delete: deleteLocation
};
