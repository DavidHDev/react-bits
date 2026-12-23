import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { standaloneSkill } from './scripts/standaloneSkill.js';
import { SKILL_PATH } from './src/constants/skill.js';
import safeParser from 'postcss-safe-parser';
import { previewMotion, siteMotionStyles } from './scripts/siteMotion.js';

import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { createElement, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import LandingShell from './src/components/landingnew/LandingShell.jsx';
import previewData from './src/components/landingnew/previewData.js';
import { Provider } from './src/components/setup/provider.jsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const homePage = {
  name: 'home-page',
  apply: 'build',
  load(id) {
    // Send only the previews used by the homepage, without the docs catalog and changelogs.
    if (id === path.resolve(__dirname, 'src/components/landingnew/previewData.js')) {
      return `export default ${JSON.stringify(previewData)}`;
    }
  },
  transformIndexHtml(html, { filename }) {
    if (filename !== path.resolve(__dirname, 'index.html')) return html;
    const shell = createElement(Suspense, null, createElement(LandingShell));
    const router = createElement(StaticRouter, { location: '/' }, shell);
    const intro = renderToString(createElement(Provider, null, router));
    return html.replace('<div id="root"></div>', () => `<div id="root"><!--rb-intro-->${intro}<!--/rb-intro--></div>`);
  }
};

const skillFile = {
  name: 'react-bits-skill',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url !== SKILL_PATH) return next();
      response.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      response.end(standaloneSkill(__dirname));
    });
  },
  load(id) {
    if (!id.endsWith(`${SKILL_PATH}?standalone`)) return;
    const skill = standaloneSkill(__dirname, file => this.addWatchFile(file));
    return `export default ${JSON.stringify(skill)}`;
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: SKILL_PATH.slice(1), source: standaloneSkill(__dirname) });
  }
};

export default defineConfig({
  plugins: [
    previewMotion,
    // The landing worker shares this standalone renderer. React Refresh requires a window.
    react({ exclude: /\/src\/tailwind\/Backgrounds\/GradientWaves\/GradientWaves\.jsx$/ }),
    tailwindcss(),
    homePage,
    skillFile
  ],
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
