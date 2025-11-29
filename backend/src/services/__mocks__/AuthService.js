import { jest } from '@jest/globals';

const hashPassword = jest.fn();
const comparePassword = jest.fn();
const generateToken = jest.fn();
const verifyToken = jest.fn();
const login = jest.fn();

export default {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  login
};
