import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = 'https://brandon-randle-portfolio.pages.dev';
const playPages = ['/', '/play/racing/', '/play/racing/dash/', '/play/tactics/', '/play/chess/'];

export default defineConfig({
  site,
  output: 'static',
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  integrations: [sitemap({ customPages: playPages.map((p) => site + p) })],
});
