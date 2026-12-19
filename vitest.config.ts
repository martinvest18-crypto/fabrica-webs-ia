import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const browserTests = '**/tests/**/*.browser.test.ts';

export default defineConfig({
  test: {
    reporters: ['dot'],
    projects: [
      {
        test: {
          name: 'node',
          include: [
            'packages/**/tests/**/*.test.ts',
            'apps/**/tests/**/*.test.ts',
            'scripts/tests/**/*.test.ts',
          ],
          exclude: ['**/node_modules/**', browserTests],
        },
      },
      {
        test: {
          name: 'chromium',
          include: [browserTests],
          exclude: ['**/node_modules/**'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
