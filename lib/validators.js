/*!
 * validators.js — one validator function per supported type.
 * Each returns { valid: boolean, error?: string, value?: any } where
 * `value` is the parsed/coerced form (e.g. "true" -> true, "8080" -> 8080).
 */

function string(raw) {
  if (raw.length === 0) return { valid: false, error: 'must not be empty' };
  return { valid: true, value: raw };
}

function number(raw) {
  const n = Number(raw);
  if (Number.isNaN(n)) return { valid: false, error: `"${raw}" is not a valid number` };
  return { valid: true, value: n };
}

function integer(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n)) return { valid: false, error: `"${raw}" is not a valid integer` };
  return { valid: true, value: n };
}

function port(raw) {
  const res = integer(raw);
  if (!res.valid) return res;
  if (res.value < 1 || res.value > 65535) {
    return { valid: false, error: `${res.value} is outside the valid port range (1-65535)` };
  }
  return res;
}

function boolean(raw) {
  const v = raw.toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(v)) return { valid: true, value: true };
  if (['false', '0', 'no', 'off'].includes(v)) return { valid: true, value: false };
  return { valid: false, error: `"${raw}" is not a valid boolean (use true/false)` };
}

function url(raw) {
  try {
    return { valid: true, value: new URL(raw).toString() };
  } catch {
    return { valid: false, error: `"${raw}" is not a valid URL` };
  }
}

function email(raw) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    return { valid: false, error: `"${raw}" is not a valid email address` };
  }
  return { valid: true, value: raw };
}

function json(raw) {
  try {
    return { valid: true, value: JSON.parse(raw) };
  } catch (e) {
    return { valid: false, error: `is not valid JSON (${e.message})` };
  }
}

function makeEnum(values) {
  return function (raw) {
    if (!values.includes(raw)) {
      return { valid: false, error: `"${raw}" must be one of: ${values.join(', ')}` };
    }
    return { valid: true, value: raw };
  };
}

const VALIDATORS = { string, number, integer, port, boolean, url, email, json };

module.exports = { VALIDATORS, makeEnum };
