const { spawn } = require('child_process');
const path = require('path');

const server = spawn('node', [
  path.join(__dirname, 'node_modules/.bin/next'),
  'start', '-p', '3000', '-H', '0.0.0.0'
], {
  cwd: __dirname,
  env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=512' },
  stdio: 'inherit',
  detached: false
});

server.on('exit', (code, signal) => {
  console.log(`Server exited with code ${code}, signal ${signal}`);
  // Auto-restart after 3 seconds
  setTimeout(() => {
    console.log('Restarting server...');
    process.exit(1); // Let supervisor restart us
  }, 3000);
});

process.on('SIGTERM', () => { server.kill('SIGTERM'); });
process.on('SIGINT', () => { server.kill('SIGINT'); });
