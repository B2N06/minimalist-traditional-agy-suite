import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const PLUGIN_MANIFEST_PATH = path.join(PKG_ROOT, 'plugin.json');
const PACKAGE_JSON_PATH = path.join(PKG_ROOT, 'package.json');
const README_PATH = path.join(PKG_ROOT, 'README.md');

test('plugin.json exists and conforms to Antigravity plugin manifest contract', () => {
  assert.equal(fs.existsSync(PLUGIN_MANIFEST_PATH), true, 'plugin.json must exist');
  const raw = fs.readFileSync(PLUGIN_MANIFEST_PATH, 'utf8');
  assert.equal(raw.startsWith('\uFEFF'), false, 'plugin.json must not contain UTF-8 BOM');

  const manifest = JSON.parse(raw);
  assert.equal(manifest.name, 'personal-studio');
  assert.equal(manifest.displayName, '极简传统色 Studio');
  assert.match(manifest.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'version must be valid semver');
  assert.equal(typeof manifest.description, 'string');
  assert.ok(manifest.description.trim().length > 0, 'description must be non-empty');
});

test('package.json aligns with plugin.json and keeps zero external dependencies', () => {
  assert.equal(fs.existsSync(PACKAGE_JSON_PATH), true, 'package.json must exist');
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(PLUGIN_MANIFEST_PATH, 'utf8'));

  assert.equal(pkg.name, manifest.name);
  assert.equal(pkg.version, manifest.version);
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.license, 'UNLICENSED');
  assert.equal(pkg.dependencies, undefined, 'personal-studio skeleton should have zero runtime npm dependencies');
});

test('README.md documents isolation boundary and exists', () => {
  assert.equal(fs.existsSync(README_PATH), true, 'README.md must exist');
  const readme = fs.readFileSync(README_PATH, 'utf8');
  assert.match(readme, /personal-studio/);
  assert.match(readme, /prism-swiss/);
});
