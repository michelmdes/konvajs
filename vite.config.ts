import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  if (mode === 'lib') {
    return {
      build: {
        lib: {
          entry: resolve(__dirname, 'src/index.ts'),
          name: 'PupilaKonvaRenderer',
          formats: ['es'],
          fileName: 'index',
        },
        rollupOptions: {
          external: ['konva'],
        },
      },
      resolve: {
        alias: { '@': resolve(__dirname, 'src') },
      },
    };
  }

  return {
    resolve: {
      alias: { '@': resolve(__dirname, 'src') },
    },
  };
});
