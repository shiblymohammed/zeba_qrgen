import { jest } from '@jest/globals';

const findByUsername = jest.fn();
const update = jest.fn();
const create = jest.fn();
const findById = jest.fn();

export default {
  findByUsername,
  update,
  create,
  findById
};
