const { spawnSync } = require('node:child_process');
const path = require('node:path');

// Compile with TypeScript so Nest's decorator metadata is preserved.
const result = spawnSync(process.execPath, [
  require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.json',
], { cwd: __dirname, stdio: 'inherit' });

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
require(path.join(__dirname, 'dist/main.js'));
