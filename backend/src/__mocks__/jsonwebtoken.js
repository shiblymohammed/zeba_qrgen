import { jest } from '@jest/globals';

const sign = jest.fn();
const verify = jest.fn();

export default {
  sign,
  verify
};

export { sign, verify };
