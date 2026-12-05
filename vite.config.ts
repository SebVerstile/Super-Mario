import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function singleFileHtml5Plugin(): Plugin {
  return {
    name: 'singlefile-html5',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset') {
        return;
      }

      let html =
        typeof htmlAsset.source === 'string'
          ? htmlAsset.source
          : Buffer.from(htmlAsset.source).toString('utf8');

      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'asset' && fileName.endsWith('.css')) {
          const css =
            typeof item.source === 'string'
              ? item.source
              : Buffer.from(item.source).toString('utf8');
          const safeCss = css.replace(/<\/style/gi, '<\\/style');
          const linkPattern = new RegExp(
            `<link[^>]*rel=["']stylesheet["'][^>]*href=["'][^"']*${escapeRegExp(fileName)}["'][^>]*>`,
            'i',
          );
          if (linkPattern.test(html)) {
            html = html.replace(linkPattern, () => `<style>\n${safeCss}\n</style>`);
            delete bundle[fileName];
          }
        }
      }

      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'chunk' && fileName.endsWith('.js')) {
          const safeCode = item.code.replace(/<\/script/gi, '<\\/script');
          const scriptPattern = new RegExp(
            `<script[^>]*type=["']module["'][^>]*src=["'][^"']*${escapeRegExp(fileName)}["'][^>]*>\\s*</script>`,
            'i',
          );
          const preloadPattern = new RegExp(
            `<link[^>]*rel=["']modulepreload["'][^>]*href=["'][^"']*${escapeRegExp(fileName)}["'][^>]*>\\s*`,
            'gi',
          );
          html = html.replace(preloadPattern, '');
          if (scriptPattern.test(html)) {
            html = html.replace(
              scriptPattern,
              () => `<script type="module">\n${safeCode}\n</script>`,
            );
            delete bundle[fileName];
          }
        }
      }

      htmlAsset.source = html;
      this.emitFile({
        type: 'asset',
        fileName: 'super-plumber-bros.html',
        source: html,
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      singleFileHtml5Plugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
