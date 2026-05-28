#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const {
  BIT_ALLOWED_NETWORK_HOSTS,
  BIT_MAX_PACKAGE_BYTES,
  assertSourcePackageContract,
  canonicalPackageByteLength,
  checkPackageDirectory,
  extractBitSourceMeta,
  formatBytes,
  packageLimitError,
} = require('./lib/bit-contract');

const SUPABASE_URL = 'https://ggjhoskhfsljxzeopaax.supabase.co';
const ANON_KEY = 'sb_publishable_29LJ7kpAW28Ubp7mg22DnA_HKbbLopH';
const CONFIG_PATH = path.join(os.homedir(), '.plethora', 'config.json');

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function writeConfig(data) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2));
}

async function sbAuth(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({ email, password }),
  });
  return res.json();
}

async function sbSendEmailCode(email) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({
      email,
      create_user: true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error_description || data.msg || data.error || JSON.stringify(data);
    if (/rate limit/i.test(message)) {
      throw new Error(`${message}. Too many email-code requests were sent recently. Wait a few minutes, or enter the account password instead of leaving the password prompt blank.`);
    }
    throw new Error(message);
  }
  return data;
}

async function sbVerifyEmailCode(email, token) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({
      email,
      token,
      type: 'email',
    }),
  });
  return res.json();
}

async function sbVerifyEmailTokenHash(tokenHash, type = 'email') {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({
      token_hash: tokenHash,
      type,
    }),
  });
  return res.json();
}

async function sbRefresh(refreshToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON_KEY },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  return res.json();
}

async function sbGetUser(accessToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.error_description || data.error || JSON.stringify(data));
  return data;
}

async function sbSelect(table, filter, accessToken) {
  const params = new URLSearchParams(filter);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || JSON.stringify(data));
  return data;
}

async function getMyProfile(userId, accessToken) {
  if (!userId) return null;
  const rows = await sbSelect('profiles', {
    id: `eq.${userId}`,
    select: 'id,username,display_name',
    limit: '1',
  }, accessToken);
  return rows[0] || null;
}

function prompt(question, { hidden = false } = {}) {
  return new Promise(resolve => {
    process.stdout.write(question);
    if (hidden && process.stdin.isTTY) process.stdin.setRawMode(true);

    let input = '';
    process.stdin.resume();
    process.stdin.setEncoding('utf8');

    if (hidden && process.stdin.isTTY) {
      process.stdin.on('data', function handler(ch) {
        if (ch === '\n' || ch === '\r' || ch === '\u0003') {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.removeListener('data', handler);
          process.stdout.write('\n');
          resolve(input);
        } else if (ch === '\u007f') {
          input = input.slice(0, -1);
        } else {
          input += ch;
        }
      });
    } else {
      process.stdin.once('data', data => {
        process.stdin.pause();
        resolve(data.toString().trim());
      });
    }
  });
}

function writeSession(result) {
  writeConfig({
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    user_id: result.user.id,
    email: result.user.email,
  });
}

function requireConfig() {
  const cfg = readConfig();
  if (!cfg) {
    throw new Error('Not logged in. Run: plethora login');
  }
  return cfg;
}

async function requireFreshConfig() {
  const cfg = requireConfig();
  if (!cfg.refresh_token) return cfg;

  const refreshed = await sbRefresh(cfg.refresh_token);
  if (refreshed.error || !refreshed.access_token) {
    const account = cfg.email ? ` for ${cfg.email}` : '';
    throw new Error(`Saved login expired${account}. Run: plethora login`);
  }

  writeSession(refreshed);
  return {
    ...cfg,
    access_token: refreshed.access_token,
    refresh_token: refreshed.refresh_token,
    user_id: refreshed.user.id,
    email: refreshed.user.email,
  };
}

function parseUploadArgs(args) {
  let filePath = null;
  let title = null;
  let description = null;
  let tags = [];

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--title') title = args[++i];
    else if (args[i] === '--desc') description = args[++i];
    else if (args[i] === '--tags') tags = args[++i].split(',').map(tag => tag.trim()).filter(Boolean);
    else if (!filePath) filePath = args[i];
  }

  return { filePath, title, description, tags };
}

function assertByteLimit(label, bytes) {
  if (bytes > BIT_MAX_PACKAGE_BYTES) {
    throw new Error(`${label}: ${packageLimitError(bytes)}`);
  }
}

function parseEmailLoginInput(value) {
  const input = String(value || '').trim();
  if (!/^https?:\/\//i.test(input)) return { token: input };

  try {
    const url = new URL(input);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
    const searchParams = url.searchParams;
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
    if (accessToken && refreshToken) {
      return {
        session: {
          access_token: accessToken,
          refresh_token: refreshToken,
          user: {
            id: hashParams.get('user_id') || searchParams.get('user_id') || null,
            email: null,
          },
        },
      };
    }

    const tokenHash = searchParams.get('token_hash') || searchParams.get('token');
    const type = searchParams.get('type') || 'email';
    if (tokenHash) return { tokenHash, type };
  } catch {}

  return { token: input };
}

async function cmdLogin() {
  const email = await prompt('Email: ');
  const password = await prompt('Password (leave blank for email code): ', { hidden: true });

  const trimmedEmail = email.trim();
  let result;

  if (password) {
    process.stdout.write('Signing in...\n');
    result = await sbAuth(trimmedEmail, password);
  } else {
    process.stdout.write('Sending email code...\n');
    await sbSendEmailCode(trimmedEmail);
    const input = await prompt('Email code or magic link: ');
    const parsed = parseEmailLoginInput(input);
    process.stdout.write('Verifying email login...\n');
    if (parsed.session) {
      result = parsed.session;
    } else if (parsed.tokenHash) {
      result = await sbVerifyEmailTokenHash(parsed.tokenHash, parsed.type);
    } else {
      result = await sbVerifyEmailCode(trimmedEmail, parsed.token);
    }
  }

  if (result.error || !result.access_token) {
    throw new Error(`Login failed: ${result.error_description || result.error || 'unknown error'}`);
  }

  if (!result.user.email || !result.user.id) {
    try {
      result.user = await sbGetUser(result.access_token);
    } catch {}
  }

  writeSession(result);

  console.log(`OK logged in as ${result.user.email}`);
}

async function cmdLogout() {
  try {
    fs.unlinkSync(CONFIG_PATH);
  } catch {}
  console.log('OK logged out');
}

async function cmdWhoami() {
  const cfg = await requireFreshConfig();
  const user = await sbGetUser(cfg.access_token);
  const userId = user.id || cfg.user_id;
  const email = user.email || cfg.email || '(email unavailable)';

  let profile = null;
  let profileError = null;
  try {
    profile = await getMyProfile(userId, cfg.access_token);
  } catch (error) {
    profileError = error;
  }

  console.log('OK logged in');
  console.log(`  email: ${email}`);
  console.log(`  user id: ${userId || '(unknown)'}`);
  if (profile?.username) console.log(`  profile: @${profile.username}`);
  else if (profile) console.log('  profile: found, username not set');
  else if (profileError) console.log(`  profile: unavailable (${profileError.message || String(profileError)})`);
  else console.log('  profile: not found');
}

async function readJsonResponse(res) {
  const text = await res.text();
  if (!text) return { data: null, text: '' };
  try {
    return { data: JSON.parse(text), text };
  } catch {
    return { data: null, text };
  }
}

function truncate(value, max = 900) {
  const text = String(value || '');
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

function duplicateTitleGuidance(title) {
  const suffix = title ? ` Current title: "${title}".` : '';
  return `A draft/live bit with this title may already exist, possibly under another account. Try a unique title, or run \`plethora whoami\` and upload from the account that owns the existing bit.${suffix}`;
}

function looksLikeDuplicateTitle(data, message) {
  const fields = [
    data?.code,
    data?.details,
    data?.hint,
    message,
  ].filter(Boolean).join(' ').toLowerCase();
  return fields.includes('duplicate_title') ||
    fields.includes('bits_title_unique') ||
    fields.includes('bits_active_author_title_unique') ||
    (fields.includes('duplicate key') && fields.includes('title'));
}

function formatUploadHttpError({ res, data, text, context }) {
  const serverMessage = data?.error || data?.message || text || `Request failed with ${res.status}`;
  const action = data?.action || context.action || 'upload';
  const title = data?.title || context.title;
  const id = data?.id || context.id;
  const duplicateTitle = looksLikeDuplicateTitle(data, serverMessage);
  const hint = data?.hint || (duplicateTitle ? duplicateTitleGuidance(title) : '');
  const lines = [
    `Upload request failed (HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''})`,
    `  endpoint: ${context.endpoint || 'upload-bit'}`,
    `  action: ${action}`,
  ];
  if (title) lines.push(`  title: "${title}"`);
  if (id) lines.push(`  bit id: ${id}`);
  if (context.filePath) lines.push(`  file: ${context.filePath}`);
  if (data?.code) lines.push(`  code: ${data.code}`);
  lines.push(`  server error: ${truncate(serverMessage)}`);
  if (data?.details) lines.push(`  details: ${truncate(data.details)}`);
  if (hint) lines.push(`  hint: ${truncate(hint)}`);
  if (!data && text && text !== serverMessage) lines.push(`  raw response: ${truncate(text)}`);
  return lines.join('\n');
}

async function expectUploadResponseOk(res, context) {
  const { data, text } = await readJsonResponse(res);
  if (!res.ok || data?.error) {
    throw new Error(formatUploadHttpError({ res, data, text, context }));
  }
  return data;
}

async function cmdUpload(args) {
  const cfg = await requireFreshConfig();

  const { filePath, title, description, tags } = parseUploadArgs(args);
  if (!filePath) {
    throw new Error('Usage: plethora upload <file.js|file.zip> [--title "..."] [--desc "..."] [--tags game,design]');
  }

  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${absPath}`);
  }

  if (absPath.endsWith('.zip')) {
    if (!title) {
      throw new Error('ZIP uploads require --title "My Bit"');
    }

    const zipBytes = fs.readFileSync(absPath);
    assertByteLimit('ZIP file', zipBytes.length);
    console.log(`Uploading ZIP "${title}" as draft... (${formatBytes(zipBytes.length)})`);

    const boundary = `----PlethoraBoundary${Date.now()}`;
    const parts = [];
    const addField = (name, value) => {
      parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}`);
    };
    addField('title', title);
    if (description) addField('description', description);
    if (tags.length) addField('tags', tags.join(','));

    const header = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${path.basename(absPath)}"\r\nContent-Type: application/zip\r\n\r\n`;
    const footer = `\r\n--${boundary}--`;
    const body = Buffer.concat([
      Buffer.from(`${parts.join('\r\n')}\r\n${header}`),
      zipBytes,
      Buffer.from(footer),
    ]);

    const res = await fetch(`${SUPABASE_URL}/functions/v1/upload-bit`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Authorization: `Bearer ${cfg.access_token}`,
      },
      body,
    });
    const data = await expectUploadResponseOk(res, {
      endpoint: 'upload-bit',
      action: 'upload_zip',
      title,
      filePath: absPath,
    });
    console.log(`OK ZIP uploaded. bit id: ${data.bit.id}`);
    console.log('Open Plethora -> Profile -> Uploads to preview it.');
    return;
  }

  const source = fs.readFileSync(absPath, 'utf8');
  const sourceMeta = extractBitSourceMeta(source);
  const manifestInput = {
    title: title || sourceMeta.title || path.basename(filePath, '.js'),
    description: description ?? sourceMeta.description ?? '',
    tags: tags.length ? tags : sourceMeta.tags,
  };
  const manifest = assertSourcePackageContract(source, {
    manifestInput,
    requireTitle: true,
  });
  const packageBytes = canonicalPackageByteLength(source, manifest);

  console.log(`Uploading "${manifest.title}" as draft... (${formatBytes(packageBytes)})`);

  const res = await fetch(`${SUPABASE_URL}/functions/v1/upload-bit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.access_token}`,
    },
    body: JSON.stringify({
      title: manifest.title,
      description: manifest.description,
      tags: manifest.tags,
      source,
      manifest,
    }),
  });
  const data = await expectUploadResponseOk(res, {
    endpoint: 'upload-bit',
    action: 'upload',
    title: manifest.title,
    filePath: absPath,
  });
  const verb = data.action === 'updated' ? 'Draft updated' : 'Draft uploaded';
  console.log(`OK ${verb}. bit id: ${data.bit.id}`);
  console.log('Open Plethora -> Profile -> Uploads to preview it.');
}

async function cmdCheck(args) {
  const writeManifest = args.includes('--write-plethora-json') || args.includes('--write-manifest');
  const targetArg = args.find(arg => !arg.startsWith('--')) || (fs.existsSync('dist/bit.js') ? 'dist/bit.js' : 'src/index.js');
  const absPath = path.resolve(targetArg);
  if (!fs.existsSync(absPath)) throw new Error(`Not found: ${absPath}`);

  const stat = fs.statSync(absPath);
  if (stat.isDirectory()) {
    const result = checkPackageDirectory(absPath, { writeManifest });
    console.log(`OK package directory: ${absPath}`);
    console.log(`  extracted size: ${formatBytes(result.extractedBytes)} / ${formatBytes(BIT_MAX_PACKAGE_BYTES)}`);
    console.log(`  canonical package: ${formatBytes(result.packageBytes)} / ${formatBytes(BIT_MAX_PACKAGE_BYTES)}`);
    if (writeManifest) console.log(`  wrote ${result.manifestPath}`);
    return;
  }

  if (absPath.endsWith('.zip')) {
    assertByteLimit('ZIP file', stat.size);
    console.log(`OK zip: ${formatBytes(stat.size)} / ${formatBytes(BIT_MAX_PACKAGE_BYTES)}`);
    console.log('The upload function will also validate extracted size, metadata descriptors, and package hash.');
    return;
  }

  if (!absPath.endsWith('.js')) throw new Error('Check target must be a .js file, .zip file, or package directory.');
  const source = fs.readFileSync(absPath, 'utf8');
  const meta = extractBitSourceMeta(source);
  const manifest = assertSourcePackageContract(source, {
    manifestInput: {
      title: meta.title || path.basename(absPath, '.js'),
      description: meta.description,
      tags: meta.tags,
    },
    requireTitle: true,
  });
  const packageBytes = canonicalPackageByteLength(source, manifest);
  console.log(`OK source: ${absPath}`);
  console.log(`  permissions: ${manifest.permissions.length ? manifest.permissions.join(', ') : '(none)'}`);
  console.log(`  canonical package: ${formatBytes(packageBytes)} / ${formatBytes(BIT_MAX_PACKAGE_BYTES)}`);
  console.log(`  Plethora library registry hosts: ${BIT_ALLOWED_NETWORK_HOSTS.join(', ')}`);
}

async function cmdList() {
  const cfg = await requireFreshConfig();

  const bits = await sbSelect('bits', {
    author_id: `eq.${cfg.user_id}`,
    select: 'id,title,published,created_at',
    order: 'created_at.desc',
  }, cfg.access_token);

  if (!bits.length) {
    console.log('No bits yet.');
    return;
  }

  const pad = n => String(n).padStart(2);
  bits.forEach((bit, index) => {
    const status = bit.published ? 'live ' : 'draft';
    console.log(`${pad(index + 1)}. [${status}] ${bit.title} (${bit.id.slice(0, 8)}...)`);
  });
}

async function cmdPublish(args) {
  const cfg = await requireFreshConfig();

  const id = args[0];
  if (!id) {
    throw new Error('Usage: plethora publish <bit-id>');
  }

  const res = await fetch(`${SUPABASE_URL}/functions/v1/upload-bit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.access_token}`,
    },
    body: JSON.stringify({ action: 'publish', id }),
  });
  await expectUploadResponseOk(res, {
    endpoint: 'upload-bit',
    action: 'publish',
    id,
  });
  console.log(`OK published bit ${id}`);
}

const [, , cmd, ...rest] = process.argv;

const HELP = `
Plethora CLI - upload bits from the command line

Commands:
  plethora login                              Sign in with email + password or email code
  plethora whoami                             Show the saved Plethora account and profile
  plethora logout                             Clear saved credentials
  plethora check [file.js|file.zip|dir]        Validate contract, size, permissions, registry URLs
    --write-plethora-json                     For package dirs, normalize plethora.json
  plethora upload <file.js|file.zip> [flags]  Upload a bit as a draft
    --title "My Bit"                          Required for .zip uploads
    --desc  "A short description"
    --tags  game,design
  plethora list                               List your bits
  plethora publish <bit-id>                   Publish a draft

Contract:
  - package limit: ${formatBytes(BIT_MAX_PACKAGE_BYTES)}
  - permissions are enforced: backgroundMusic, audio, haptics, motion, networkFetch, storage
  - public bits cannot use packaged assets, camera input, microphone/audio input, or getUserMedia
  - public bits have no general internet access
  - public bits may load external libraries only from the Plethora Library Registry:
    ${BIT_ALLOWED_NETWORK_HOSTS.join(', ')}
  - declare library dependencies as exact pins, e.g. dependencies: ["three@0.164.1"]
  - published packages are immutable by source + plethora.json metadata + resolved registry dependencies + runtime hash

Workflow - single JS file:
  1. npm run build
  2. plethora check dist/bit.js
  3. plethora login        (press Enter at password prompt to use an email code)
  4. plethora whoami       (confirm the account before uploading)
  5. plethora upload dist/bit.js --title "My Bit" --tags game
  6. Open Plethora app -> profile -> Uploads -> tap draft to preview
  7. plethora publish <id>    (or tap Publish in the app)

Workflow - ZIP package:
  1. Create: main.js + plethora.json
  2. plethora check ./my-package
  3. cd my-package && zip ../my-bit.zip main.js plethora.json
  4. plethora upload my-bit.zip --title "My Bit"
`;

(async () => {
  try {
    if (!cmd || cmd === 'help' || cmd === '--help') console.log(HELP);
    else if (cmd === 'login') await cmdLogin();
    else if (cmd === 'whoami') await cmdWhoami();
    else if (cmd === 'logout') await cmdLogout();
    else if (cmd === 'check') await cmdCheck(rest);
    else if (cmd === 'upload') await cmdUpload(rest);
    else if (cmd === 'list') await cmdList();
    else if (cmd === 'publish') await cmdPublish(rest);
    else {
      console.error(`Unknown command: ${cmd}\n`);
      console.log(HELP);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Error:', error.message || String(error));
    process.exitCode = 1;
  }
})();
