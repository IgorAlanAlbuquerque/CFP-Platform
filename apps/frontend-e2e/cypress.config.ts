import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset';
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, {
      // serve-static does not start the API or proxy /api
      webServerCommands: { default: 'npx nx run frontend:serve' },
    }),
    baseUrl: 'http://localhost:4200',
    // Playwright owns the `.spec.ts` files of this project
    specPattern: 'src/e2e/**/*.cy.ts',
    supportFile: false,
  },
});
