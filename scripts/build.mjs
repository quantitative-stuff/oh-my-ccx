import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

const result = await build({
  entryPoints: ['src/server.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'cjs',
  outfile: 'bridge/codex-server.cjs',
  minify: true,
  sourcemap: false,
  external: ['@modelcontextprotocol/sdk', '@modelcontextprotocol/sdk/*', 'zod'],
  banner: {
    js: `// ${pkg.name} v${pkg.version} - MCP server for Codex CLI`,
  },
  metafile: true,
});

const bytes = Object.values(result.metafile.outputs)[0].bytes;
const kb = (bytes / 1024).toFixed(1);
console.log(`Built bridge/codex-server.cjs (${kb} KB)`);

if (bytes > 200 * 1024) {
  console.warn(`Warning: Bundle exceeds 200KB target (${kb} KB)`);
}
