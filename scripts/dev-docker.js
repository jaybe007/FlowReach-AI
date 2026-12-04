#!/usr/bin/env node
// ==============================================================================
// FLOWREACH AI — ONE-COMMAND LOCAL DOCKER + DEV LAUNCHER
// Usage:
//   npm run dev:docker    (start Docker infra + migrate + API + Web in one terminal)
//   npm run docker:up     (start Postgres 16 + Redis 7.2 + MailHog containers)
//   npm run docker:down   (stop dev containers cleanly; preserves volumes)
//   npm run docker:ps     (inspect container status)
// ==============================================================================

const { spawn, spawnSync } = require('child_process');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const COMPOSE_FILE = 'infrastructure/docker/docker-compose.yml';
const WSL_DISTRO = process.env.WSL_DISTRO || 'Ubuntu';
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';
const NPX_CMD = IS_WIN ? 'npx.cmd' : 'npx';

const args = process.argv.slice(2);
const command = args[0] || 'dev';
const skipMigrate = args.includes('--skip-migrate');

function toWslPath(winPath) {
  const normalized = winPath.replace(/\\/g, '/');
  const match = normalized.match(/^([A-Za-z]):\/(.*)$/);
  if (!match) return normalized;
  return `/mnt/${match[1].toLowerCase()}/${match[2]}`;
}

function hasNativeDocker() {
  const res = spawnSync('docker', ['info'], { stdio: 'ignore', shell: false });
  return res.status === 0;
}

function resolveDockerMode() {
  if (hasNativeDocker()) {
    return 'native';
  }
  if (IS_WIN) {
    const wslCheck = spawnSync('wsl', ['-d', WSL_DISTRO, '--', 'which', 'docker'], {
      stdio: 'ignore',
      shell: false,
    });
    if (wslCheck.status === 0) {
      return 'wsl';
    }
  }
  console.error(
    '\n[ERROR] Docker was not found natively or inside WSL 2 (' +
      WSL_DISTRO +
      ').\n' +
      'Please ensure Docker Desktop is running OR WSL 2 Ubuntu has Docker Engine installed.\n',
  );
  process.exit(1);
}

function runDockerCompose(mode, composeArgs) {
  if (mode === 'native') {
    const res = spawnSync('docker', ['compose', '-f', COMPOSE_FILE, ...composeArgs], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      shell: false,
    });
    if (res.status !== 0) {
      process.exit(res.status || 1);
    }
    return;
  }

  const wslRoot = toWslPath(ROOT_DIR);
  const quotedArgs = composeArgs
    .map((a) => "'" + String(a).replace(/'/g, "'\\''") + "'")
    .join(' ');
  const bashCmd = [
    `cd '${wslRoot}'`,
    `(docker info >/dev/null 2>&1 || sudo -n systemctl start docker || true)`,
    `docker compose -f '${COMPOSE_FILE}' ${quotedArgs}`,
  ].join(' && ');

  const res = spawnSync('wsl', ['-d', WSL_DISTRO, '--', 'bash', '-lc', bashCmd], {
    stdio: 'inherit',
    shell: false,
  });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}

function waitForContainerHealthy(mode, containerName, timeoutSeconds = 60) {
  const deadline = Date.now() + timeoutSeconds * 1000;
  process.stdout.write(`Waiting for ${containerName} to become healthy...`);

  while (Date.now() < deadline) {
    let status = '';
    if (mode === 'native') {
      const res = spawnSync(
        'docker',
        ['inspect', '--format={{.State.Health.Status}}', containerName],
        { encoding: 'utf8', shell: false },
      );
      status = (res.stdout || '').trim();
    } else {
      const res = spawnSync(
        'wsl',
        [
          '-d',
          WSL_DISTRO,
          '--',
          'docker',
          'inspect',
          '--format={{.State.Health.Status}}',
          containerName,
        ],
        { encoding: 'utf8', shell: false },
      );
      status = (res.stdout || '').trim();
    }

    if (status === 'healthy') {
      console.log(' healthy!');
      return;
    }

    // Synchronous short pause (1s)
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    process.stdout.write('.');
  }

  console.error(`\n[ERROR] Timed out waiting for ${containerName} to become healthy.`);
  process.exit(1);
}

function startWslKeepalive() {
  // Keeps WSL 2 Ubuntu awake while dev:docker is running so Docker ports stay bound on localhost
  const child = spawn(
    'wsl',
    ['-d', WSL_DISTRO, '--', 'sh', '-c', "trap 'exit 0' INT TERM; while true; do sleep 60; done"],
    { stdio: 'ignore', shell: false },
  );
  return child;
}

function spawnPrefixed(label, colorCode, cmd, cmdArgs) {
  const prefix = `\x1b[${colorCode}m[${label}]\x1b[0m `;
  const child = spawn(cmd, cmdArgs, {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: IS_WIN,
    env: process.env,
  });

  const forward = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        target.write(`${prefix}${line}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer.length > 0) target.write(`${prefix}${buffer}\n`);
    });
  };

  forward(child.stdout, process.stdout);
  forward(child.stderr, process.stderr);
  return child;
}

function killTree(child) {
  if (!child || child.killed || !child.pid) return;
  try {
    if (IS_WIN) {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore cleanup errors
  }
}

function main() {
  const mode = resolveDockerMode();

  if (command === 'ps') {
    runDockerCompose(mode, ['ps']);
    return;
  }

  if (command === 'down') {
    console.log(`Stopping FlowReach AI dev containers (${mode})...`);
    runDockerCompose(mode, ['down']);
    return;
  }

  if (command === 'up') {
    console.log(`Starting FlowReach AI dev containers (${mode})...`);
    runDockerCompose(mode, ['up', '-d']);
    waitForContainerHealthy(mode, 'flowreach-postgres');
    waitForContainerHealthy(mode, 'flowreach-redis');
    runDockerCompose(mode, ['ps']);
    if (mode === 'wsl') {
      console.log(
        `\n[Tip] Docker is running inside WSL 2 (${WSL_DISTRO}). Keep an Ubuntu terminal open (or run "npm run dev:docker") so WSL 2 stays awake.`,
      );
    }
    return;
  }

  if (command !== 'dev') {
    console.error(`Unknown subcommand "${command}". Supported: dev, up, down, ps`);
    process.exit(1);
  }

  console.log(`\n=== FlowReach AI Local Docker + Dev Launcher (${mode.toUpperCase()}) ===\n`);

  const children = [];

  if (mode === 'wsl') {
    children.push(startWslKeepalive());
  }

  // 1. Start Docker infra
  runDockerCompose(mode, ['up', '-d']);
  waitForContainerHealthy(mode, 'flowreach-postgres');
  waitForContainerHealthy(mode, 'flowreach-redis');

  // 2. Ensure Prisma migrations are applied (fast & idempotent)
  if (!skipMigrate) {
    console.log('\nChecking Prisma migrations against PostgreSQL 16...');
    const mig = spawnSync(
      NPX_CMD,
      ['prisma', 'migrate', 'deploy', '--schema=apps/api/prisma/schema.prisma'],
      { cwd: ROOT_DIR, stdio: 'inherit', shell: IS_WIN },
    );
    if (mig.status !== 0) {
      children.forEach(killTree);
      process.exit(mig.status || 1);
    }
  }

  // 3. Launch API and Web concurrently
  console.log('\nStarting FlowReach API (:3000) and Web (:5173)...');
  console.log('  • Web App:      http://localhost:5173');
  console.log('  • API Health:   http://localhost:3000/api/v1/health');
  console.log('  • Swagger Docs: http://localhost:3000/api/docs');
  console.log('  • MailHog UI:   http://localhost:8025');
  console.log('Press Ctrl+C to stop API & Web (Docker containers stay warm; use "npm run docker:down" to stop them).\n');

  const apiChild = spawnPrefixed('API', '36', NPM_CMD, [
    'run',
    'start:dev',
    '--workspace=@flowreach/api',
  ]);
  const webChild = spawnPrefixed('WEB', '35', NPM_CMD, [
    'run',
    'dev',
    '--workspace=@flowreach/web',
  ]);
  children.push(apiChild, webChild);

  let shuttingDown = false;
  const shutdown = (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('\nShutting down FlowReach AI dev processes...');
    children.forEach(killTree);
    process.exit(exitCode);
  };

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  apiChild.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`\n[API] Process exited with code ${code}. Stopping session.`);
      shutdown(code || 1);
    }
  });
  webChild.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`\n[WEB] Process exited with code ${code}. Stopping session.`);
      shutdown(code || 1);
    }
  });
}

main();
