#!/usr/bin/env node
/*!
 * envcheck — validate your .env against a schema, fail fast with a
 * clear message instead of a cryptic crash three files deep.
 *
 * Usage:
 *   envcheck init                  Scaffold envcheck.config.json from your current .env
 *   envcheck validate [--env-file .env] [--schema envcheck.config.json]
 *   envcheck example               Generate .env.example from your schema
 *   envcheck --help
 */
const fs = require('fs');
const path = require('path');
const { validate } = require('../lib/validate');
const { loadEnvFile } = require('../lib/loadEnvFile');

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

function getFlag(args, name, fallback) {
  const idx = args.indexOf(`--${name}`);
  if (idx === -1 || !args[idx + 1]) return fallback;
  return args[idx + 1];
}

function printHelp() {
  console.log(`
envcheck — validate your .env against a schema before your app starts

Usage:
  envcheck init                   Scaffold envcheck.config.json from your current .env
  envcheck validate                Validate .env against envcheck.config.json
    --env-file <path>              (default: .env)
    --schema <path>                (default: envcheck.config.json)
  envcheck example                 Generate .env.example from your schema
  envcheck --help
`);
}

// Guess a reasonable type from an example value, for `init`.
function inferType(value) {
  if (/^(true|false)$/i.test(value)) return 'boolean';
  if (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 65535 && value.length <= 5) return 'port';
  if (/^-?\d+$/.test(value)) return 'integer';
  if (/^-?\d+\.\d+$/.test(value)) return 'number';
  if (/^https?:\/\//.test(value)) return 'url';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'email';
  return 'string';
}

function cmdInit(args) {
  const envFilePath = getFlag(args, 'env-file', '.env');
  const schemaPath = getFlag(args, 'schema', 'envcheck.config.json');

  if (!fs.existsSync(envFilePath)) {
    console.error(`${RED}envcheck: no ${envFilePath} found to scaffold from.${RESET}`);
    process.exit(1);
  }
  if (fs.existsSync(schemaPath)) {
    console.error(`${RED}envcheck: ${schemaPath} already exists — not overwriting.${RESET}`);
    process.exit(1);
  }

  const vars = loadEnvFile(envFilePath);
  const schema = {};
  for (const [key, value] of Object.entries(vars)) {
    schema[key] = { type: inferType(value), required: true };
  }

  fs.writeFileSync(schemaPath, JSON.stringify(schema, null, 2) + '\n');
  console.log(`${GREEN}✓ Wrote ${schemaPath}${RESET} with ${Object.keys(schema).length} variable(s) inferred from ${envFilePath}.`);
  console.log(`${DIM}Review it — types are a best guess, and you'll likely want to add "description" fields.${RESET}`);
}

function cmdValidate(args) {
  const envFilePath = getFlag(args, 'env-file', '.env');
  const schemaPath = getFlag(args, 'schema', 'envcheck.config.json');

  if (!fs.existsSync(schemaPath)) {
    console.error(`${RED}envcheck: schema file not found: ${schemaPath}${RESET}`);
    console.error(`Run ${YELLOW}envcheck init${RESET} to generate one from your current .env.`);
    process.exit(2);
  }

  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const fileVars = fs.existsSync(envFilePath) ? loadEnvFile(envFilePath) : {};
  const source = { ...fileVars, ...process.env };

  const { errors } = validate(schema, source);

  if (errors.length === 0) {
    console.log(`${GREEN}✓ Environment is valid.${RESET} (${Object.keys(schema).length} variable(s) checked)`);
    process.exit(0);
  }

  console.log(`${RED}✗ ${errors.length} problem(s) found:${RESET}\n`);
  errors.forEach((e) => console.log(`  ${RED}-${RESET} ${e}`));
  console.log('');
  process.exit(1);
}

function cmdExample(args) {
  const schemaPath = getFlag(args, 'schema', 'envcheck.config.json');
  const outPath = getFlag(args, 'out', '.env.example');

  if (!fs.existsSync(schemaPath)) {
    console.error(`${RED}envcheck: schema file not found: ${schemaPath}${RESET}`);
    process.exit(2);
  }

  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const lines = [];
  for (const [key, spec] of Object.entries(schema)) {
    if (spec.description) lines.push(`# ${spec.description}`);
    if (spec.type === 'enum' && spec.values) lines.push(`# one of: ${spec.values.join(', ')}`);
    const placeholder = spec.default !== undefined ? spec.default : '';
    lines.push(`${key}=${placeholder}`);
    lines.push('');
  }

  fs.writeFileSync(outPath, lines.join('\n').trim() + '\n');
  console.log(`${GREEN}✓ Wrote ${outPath}${RESET} from ${schemaPath}.`);
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h') return printHelp();
  if (command === 'init') return cmdInit(args.slice(1));
  if (command === 'validate') return cmdValidate(args.slice(1));
  if (command === 'example') return cmdExample(args.slice(1));

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exit(2);
}

main();
