import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      // 忽略编辑器/工具产生的临时目录，避免文件监听器 EBUSY 崩溃
      ignored: ['**/.*tmpdir/**', '**/*.tmp', '**/.git/**'],
    },
  },
});