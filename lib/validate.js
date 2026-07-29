/*!
 * validate.js — core validation: checks a schema against a set of
 * env values, collecting ALL problems before returning, so a developer
 * sees everything wrong at once instead of fixing one crash at a time.
 */
const { VALIDATORS, makeEnum } = require('./validators');

function resolveValidator(spec) {
  if (spec.type === 'enum') return makeEnum(spec.values || []);
  const fn = VALIDATORS[spec.type];
  if (!fn) throw new Error(`Unknown type "${spec.type}" in schema`);
  return fn;
}

/**
 * @param {object} schema  { VAR_NAME: { type, required, default, values, description } }
 * @param {object} source  raw env values, e.g. process.env or a parsed .env file
 * @returns {{ errors: string[], values: object }}
 */
function validate(schema, source) {
  const errors = [];
  const values = {};

  for (const [key, spec] of Object.entries(schema)) {
    const required = spec.required !== false; // default true
    const raw = source[key];

    if (raw === undefined || raw === '') {
      if (spec.default !== undefined) {
        values[key] = spec.default;
        continue;
      }
      if (required) {
        errors.push(`${key} is missing${spec.description ? ` — ${spec.description}` : ''}`);
      }
      continue;
    }

    const validator = resolveValidator(spec);
    const result = validator(raw);
    if (!result.valid) {
      errors.push(`${key}: ${result.error}`);
      continue;
    }
    values[key] = result.value;
  }

  return { errors, values };
}

module.exports = { validate };
