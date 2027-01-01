import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Adds a canonical link when VITE_SITE_ORIGIN is set. The domain is never hard-coded. */
function canonical(origin: string): Plugin {
  return {
    name: 'scamr-canonical',
    transformIndexHtml(html) {
      if (!origin) return html;
      return { html, tags: [{ tag: 'link', attrs: { rel: 'canonical', href: new URL('/', origin).href }, injectTo: 'head' }] };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [canonical((env.VITE_SITE_ORIGIN ?? '').trim())],
    build: {
      target: 'es2022',
      sourcemap: false,
      // No inline scripts: keep the CSP free of 'unsafe-inline'.
      modulePreload: { polyfill: false },
      assetsInlineLimit: 0,
    },
    test: {
      include: ['tests/unit/**/*.test.ts'],
      environment: 'node',
    },
  };
});
