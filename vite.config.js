import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import safeParser from 'postcss-safe-parser';
import { previewMotion, siteMotionStyles } from './scripts/siteMotion.js';

import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import HeroIntro from './src/components/landingnew/Hero/HeroIntro.jsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const homeIntro = {
  name: 'home-intro',
  apply: 'build',
  transformIndexHtml(html, { filename }) {
    if (filename !== path.resolve(__dirname, 'index.html')) return html;
    const intro = renderToStaticMarkup(createElement(StaticRouter, { location: '/' }, createElement(HeroIntro)));
    return html.replace(
      '<div id="root"></div>',
      () =>
        `<div id="root"><!--rb-intro--><div class="landing-wrapper rb-intro"><div class="lh"><div class="lh-inner">${intro}</div></div></div><!--/rb-intro--></div>`
    );
  }
};

export default defineConfig({
  plugins: [previewMotion, react(), tailwindcss(), homeIntro],
  server: {
    hmr: true,
    watch: {
      ignored: ['**/public/r/**', '**/public/og/**']
    }
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': '/src',
      '@utils': path.resolve(__dirname, 'src/utils'),
      '@content': path.resolve(__dirname, 'src/content'),
      '@tailwind': path.resolve(__dirname, 'src/tailwind'),
      '@ts-default': path.resolve(__dirname, 'src/ts-default'),
      '@ts-tailwind': path.resolve(__dirname, 'src/ts-tailwind'),
      'react-virtualized': 'react-virtualized/dist/commonjs'
    }
  },
  css: {
    postcss: {
      parser: safeParser,
      plugins: [siteMotionStyles]
    }
  },
  assetsInclude: ['**/*.glb'],
  build: {
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
        'studio-frame': path.resolve(__dirname, 'studio-frame.html'),
        'shape-frame': path.resolve(__dirname, 'shape-frame.html')
      },
      onwarn(warning, warn) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return;
        warn(warning);
      }
    }
  }
});
