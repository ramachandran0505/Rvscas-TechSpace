import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.RVSCAS_SUBPATH === '1' ? '/rvscasmcafsd2k25/' : '/',
  plugins: [react(), {
    name: 'rvscas-public-links',
    apply: 'build',
    async writeBundle({dir}) {
      if (process.env.RVSCAS_SUBPATH !== '1') return;
      const {readFile, writeFile} = await import('node:fs/promises');
      const {join} = await import('node:path');
      for (const name of ['index.html', 'robots.txt', 'llms.txt', 'sitemap.xml']) {
        const file = join(dir, name);
        const text = await readFile(file, 'utf8');
        await writeFile(file, text.replaceAll('https://www.rvscasmcafsd2k25.in/', 'https://mcatechspace.in/rvscasmcafsd2k25/').replace('Disallow: /admin','Disallow: /rvscasmcafsd2k25/admin'));
      }
    }
  }],
  envPrefix: ['VITE_', 'API_URL'],
});
