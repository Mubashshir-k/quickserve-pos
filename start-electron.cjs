const { spawn } = require('child_process');
const path = require('path');

// VS Code and some environments inject this, forcing Electron to act as pure Node.js
// We must explicitly completely delete it
delete process.env.ELECTRON_RUN_AS_NODE;

if (process.argv.includes('--build')) {
    const builderPath = path.join(__dirname, 'node_modules', '.bin', process.platform === 'win32' ? 'electron-builder.cmd' : 'electron-builder');
    console.log('Starting compilation via build proxy...');
    const p = spawn(builderPath, [], { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' });
    p.on('close', (code) => {
        process.exit(code);
    });
} else {
    // Dynamically retrieve the electron binary path so it runs from node_modules automatically
    const electronPath = require('electron');
    console.log('Starting Electron from:', electronPath);
    const p = spawn(electronPath, ['.'], { stdio: 'inherit', env: process.env });
    p.on('close', (code) => {
        process.exit(code);
    });
}
