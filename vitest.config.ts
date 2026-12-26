import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import Icons from 'unplugin-icons/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), Icons({ compiler: 'jsx', jsx: 'react' })],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    dedupe: ['three', 'react', 'react-dom'],
  },
  test: {
    environment: 'jsdom',
    testTimeout: process.env.CI ? 15000 : 5000,
    server: {
      deps: {
        inline: ['three'],
      },
    },
    environmentMatchGlobs: [
      ['src/utils/__tests__/colorUtils.test.ts', 'node'],
      ['src/utils/__tests__/gestureUtils.test.ts', 'node'],
      ['src/utils/__tests__/glyphUtils.test.ts', 'node'],
      ['src/features/topologies/__tests__/geometryMath.test.ts', 'node'],
      ['src/features/topologies/__tests__/geometryConfig.test.ts', 'node'],
      ['src/features/topologies/__tests__/badgeTelemetry.test.ts', 'node'],
      ['src/features/topologies/__tests__/swapImageHelpers.test.ts', 'node'],
      ['src/features/gallery/__tests__/galleryData.test.ts', 'node'],
      ['src/features/gallery/__tests__/panelGeometry.test.ts', 'node'],
      ['src/features/gallery/__tests__/panelLayoutMath.test.ts', 'node'],
      ['src/features/gallery/__tests__/chamberInputMath.test.ts', 'node'],
      ['src/features/gallery/__tests__/theaterNavigationMath.test.ts', 'node'],
      ['src/features/effects/__tests__/glitchGenerators.test.ts', 'node'],
      ['src/features/scene/__tests__/cameraMath.test.ts', 'node'],
      ['src/features/scene/__tests__/particleFieldMath.test.ts', 'node'],
      ['src/features/tuner/__tests__/terminalCommands.test.ts', 'node'],
      ['src/features/tuner/__tests__/tunerBindings.test.ts', 'node'],
      ['src/pages/home/__tests__/homeCameraMath.test.ts', 'node'],
      ['src/pages/home/__tests__/homeConsoleCommands.test.ts', 'node'],
      ['src/pages/home/__tests__/homeInteractionMath.test.ts', 'node'],
      ['src/pages/home/__tests__/homeQueryParams.test.ts', 'node'],
      ['src/pages/marbles/__tests__/marblesPageMath.test.ts', 'node'],
      ['src/features/about/__tests__/aboutData.test.ts', 'node'],
      ['src/features/about/__tests__/bioBoundsMath.test.ts', 'node'],
      ['src/features/about/__tests__/bioTextLayout.test.ts', 'node'],
      ['src/features/angel/__tests__/angelCatalog.test.ts', 'node'],
      ['src/features/marbles/__tests__/marblePhysics.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleFloorLensing.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleSkateparkPhysics.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleFloorSurface.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleSkatepark.test.ts', 'node'],
      ['src/features/marbles/__tests__/marblePovMath.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleRaycast.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleTiltMath.test.ts', 'node'],
      ['src/features/marbles/__tests__/marblesData.test.ts', 'node'],
      ['src/features/marbles/__tests__/marbleTextureLoader.test.ts', 'node'],
    ],
    pool: 'vmThreads',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/vite-env.d.ts',
        '**/*.test.{ts,tsx}',
        'src/testUtils/**',
      ],
      thresholds: {
        lines: 85,
        statements: 85,
        branches: 70,
        functions: 75,
      },
    },
  },
})
