import { jest } from '@jest/globals';

const hash = jest.fn();
const compare = jest.fn();

export default {
  hash,
  compare
};

export { hash, compare };
