import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{ts,js}'],
    reporters: process.env['CI'] ? ['default', 'junit'] : ['default'],
    outputFile: { junit: 'reports/junit.xml' },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'scripts/lib/**/*.js'],
      exclude: ['src/server.ts'],
      reporter: ['text', 'cobertura', 'lcov'],
      thresholds: { lines: 80, functions: 80 },
    },
  },
});
