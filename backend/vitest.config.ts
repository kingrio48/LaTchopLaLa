import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: '..',
    include: ['backend/src/**/*.test.ts', 'shared/src/**/*.test.ts'],
  },
});
