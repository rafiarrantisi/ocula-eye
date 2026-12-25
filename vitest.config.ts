import { defineConfig } from 'vitest/config';

// Minimal config: pure domain tests only. Deliberately does NOT load the
// root vite.config.ts (Cloudflare/miniflare plugins break vitest startup).
export default defineConfig({
  test: {
    include: ['tests/domain/**/*.test.ts', 'tests/anatomy/**/*.test.ts', 'tests/imaging/**/*.test.ts', 'tests/integration/**/*.test.ts', 'tests/learning/**/*.test.ts', 'tests/faculty/**/*.test.ts', 'tests/pilot/**/*.test.ts', 'tests/evidence/**/*.test.ts', 'tests/neuro/**/*.test.ts', 'tests/teach/**/*.test.ts', 'tests/eye/**/*.test.ts'],
    environment: 'node',
  },
});
