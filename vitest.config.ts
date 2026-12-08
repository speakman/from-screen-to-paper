import { defineConfig } from 'vitest/config'

const domFiles = 'src/{ui,demos,i18n}/**/*.test.ts'

export default defineConfig({
  test: {
    env: { BASE_URL: '/from-screen-to-paper/' },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tools/**/*.test.ts'],
          exclude: [domFiles],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'happy-dom',
          include: [domFiles],
        },
      },
    ],
  },
})
