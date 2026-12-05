// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Static-first: every route is prerendered; interactivity lives in React islands.
export default defineConfig({
  site: 'https://laboratori-i-kriptografise.vercel.app',
  trailingSlash: 'ignore',
  integrations: [react()],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, { strict: false }]],
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
  vite: {
    plugins: [tailwindcss()],
    worker: { format: 'es' },
  },
});
