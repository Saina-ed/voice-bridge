import { defineConfig } from 'vitest/config';

// App unit tests cover the pure logic (grammar, vocabulary, layout data).
// The backend has its own tests: cd backend && npm test
export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
});
