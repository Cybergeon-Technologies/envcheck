/*!
 * index.js — library entry point. Call this at the very top of your
 * app's boot sequence, before anything else reads process.env.
 *
 *   const { validateOrExit } = require('envcheck');
 *   const env = validateOrExit();
 *   // env.DATABASE_URL, env.PORT, etc. — validated and type-coerced
 */
const fs = require('fs');
const path = require('path');
const { validate } = require('./validate');
const { loadEnvFile } = require('./loadEnvFile');

function loadSchema(schemaPath) {
  const resolved = path.resolve(schemaPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`envcheck: schema file not found at ${resolved}`);
  }
  return JSON.parse(fs.readFileSync(resolved, 'utf8'));
}

/**
 * Validates process.env (optionally merged with a .env file) against
 * a schema. On success returns the validated + type-coerced values.
 * On failure, prints every problem found and exits the process —
 * this is meant to be called at boot, where failing fast beats a
 * confusing crash three files deep.
 */
function validateOrExit(options = {}) {
  const schemaPath = options.schema || 'envcheck.config.json';
  const envFilePath = options.envFile || '.env';

  const schema = loadSchema(schemaPath);
  const fileVars = fs.existsSync(envFilePath) ? loadEnvFile(envFilePath) : {};
  const source = { ...fileVars, ...process.env }; // real env wins over .env file

  const { errors, values } = validate(schema, source);

  if (errors.length > 0) {
    console.error('\n✗ envcheck: environment validation failed\n');
    errors.forEach((e) => console.error(`  - ${e}`));
    console.error(`\n${errors.length} problem(s) found. Fix these before starting the app.\n`);
    process.exit(1);
  }

  return values;
}

module.exports = { validateOrExit, validate, loadSchema, loadEnvFile };
