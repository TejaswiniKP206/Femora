import { defineConfig } from 'vitest/config';

// Tests use a dedicated database and synthetic data only. Requires a reachable MongoDB.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/pcos_care_test',
      JWT_SECRET: 'test-secret-test-secret-test-secret-123456',
      JWT_REFRESH_SECRET: 'test-refresh-test-refresh-test-refresh-123',
      CLIENT_URL: 'http://localhost:5173',
    },
  },
});
