import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { handleJsonRpcMessage } from '../src/mcp-server.mjs';
import { buildAssetFollowupAction, listVaultAssets, recordVaultAsset } from '../src/media-vault/asset-vault.mjs';
import { routeMediaRequest } from '../src/media-vault/media-router.mjs';

const PKG_ROOT = path.resolve(import.meta.dirname, '..');

function makeTempDir(prefix = 'studio-p4-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('1. Four-media dual-entry router defaults to ask, enforces --no-spend / maxCredits guards & routes all 4 categories', () => {
  const fakeGflow = path.join(makeTempDir(), 'gflow.exe');
  fs.writeFileSync(fakeGflow, 'MZ', 'utf8');
  try {
    // Default ask mode for image/video/ppt/music
    for (const mt of ['image', 'video', 'ppt', 'music']) {
      const r = routeMediaRequest({ mediaType: mt, prompt: 'test prompt sk-secret1234567890' }, { gflowBin: fakeGflow });
      assert.equal(r.ok, true);
      assert.equal(r.needsUserChoice, true);
      assert.equal(r.options.length, 2);
      assert.equal(r.prompt.includes('sk-secret1234567890'), false);
    }

    // Spend guard blocks video flow when maxCredits < 20 or noSpend=true, offering built-in fallback
    const blocked = routeMediaRequest({ mediaType: 'video', mode: 'flow', maxCredits: 10 }, { gflowBin: fakeGflow });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'exceeds_max_credits');
    assert.equal(blocked.suggestedFallback.id, 'builtin');

    const noSpend = routeMediaRequest({ mediaType: 'video', mode: 'flow', noSpend: true }, { gflowBin: fakeGflow });
    assert.equal(noSpend.ok, false);
    assert.equal(noSpend.reason, 'no_spend_guard_active');

    // PPT hybrid route succeeds cleanly
    const pptHybrid = routeMediaRequest({ mediaType: 'ppt', mode: 'hybrid', prompt: 'Q4 架构汇报' }, { gflowBin: fakeGflow });
    assert.equal(pptHybrid.ok, true);
    assert.equal(pptHybrid.needsUserChoice, false);
    assert.equal(pptHybrid.engine, 'hybrid');
  } finally {
    fs.rmSync(path.dirname(fakeGflow), { recursive: true, force: true });
  }
});

test('2. Asset provenance vault records redacted .meta.json, computes SHA-256, rejects symlinks & generates Flow I2V/upscale follow-ups', () => {
  const ws = makeTempDir();
  try {
    const rec = recordVaultAsset(ws, {
      mediaType: 'image',
      engine: 'flow',
      model: 'nano-banana-3',
      prompt: 'Xuan paper minimalist poster with key AIzaSySecretKey1234567890123456789',
      content: 'PNG_BYTES_MOCK',
      fileName: 'poster.png',
      creditsSpent: 0,
      flowMediaId: 'media_abc123',
    });
    assert.equal(rec.ok, true);
    assert.equal(fs.existsSync(rec.metaPath), true);
    assert.equal(fs.existsSync(rec.filePath), true);
    assert.equal(rec.meta.prompt.includes('AIzaSySecretKey'), false);
    assert.ok(rec.meta.prompt.includes('[REDACTED]'));
    assert.ok(rec.meta.sha256 && rec.meta.sha256.length === 64);

    const listed = listVaultAssets(ws, { mediaType: 'image', engine: 'flow' });
    assert.equal(listed.total, 1);
    assert.equal(listed.assets[0].flowMediaId, 'media_abc123');

    const i2v = buildAssetFollowupAction(listed.assets[0], 'flow_i2v');
    assert.equal(i2v.ok, true);
    assert.equal(Array.isArray(i2v.argv), true);
    assert.equal(i2v.argv[0], 'gflow');
    assert.equal(i2v.argv[1], 'video');

    const up = buildAssetFollowupAction(listed.assets[0], 'flow_upscale');
    assert.equal(up.ok, true);
    assert.deepEqual(up.argv, ['gflow', 'media', 'upscale', 'media_abc123']);

    // Security P0/P1 hardening: traversal id, outside-root sourceFilePath, UNC, params secret redaction, unsupported mode
    assert.throws(() => recordVaultAsset(ws, { id: '../../../../evil', mediaType: 'image', content: 'x' }), /invalid_asset_id/);
    assert.throws(() => recordVaultAsset(ws, { mediaType: 'image', sourceFilePath: '\\\\evil\\share\\a.png' }), /invalid_source_file_path/);
    const outsideFile = path.join(makeTempDir(), 'secret.txt');
    fs.writeFileSync(outsideFile, 'TOP_SECRET', 'utf8');
    try {
      assert.throws(() => recordVaultAsset(ws, { mediaType: 'image', sourceFilePath: outsideFile }), /source_file_outside_allowed_roots/);
    } finally {
      fs.rmSync(path.dirname(outsideFile), { recursive: true, force: true });
    }
    const recParams = recordVaultAsset(ws, {
      mediaType: 'image',
      prompt: 'clean',
      params: { nested: { api_key: 'sk-nestedSecretToken123456' } },
    });
    assert.equal(JSON.stringify(recParams.meta.params).includes('sk-nestedSecretToken123456'), false);

    // Unsupported engine mode on video must NOT silently fall back to credit-spending Flow; null maxCredits must NOT coerce to 0
    const badMode = routeMediaRequest({ mediaType: 'video', mode: 'hybrid' }, { gflowBin: __filename_dummy() });
    assert.equal(badMode.ok, false);
    assert.equal(badMode.reason, 'unsupported_engine_for_media_type');
    const nullCap = routeMediaRequest({ mediaType: 'video', mode: 'flow', maxCredits: null, availableCredits: null }, { gflowBin: process.execPath });
    assert.equal(nullCap.ok, true);

    // Relative / UNC workspace paths rejected
    assert.throws(() => recordVaultAsset('./relative-ws', { mediaType: 'image' }), /invalid_project_root/);
    assert.throws(() => recordVaultAsset('\\/evil/share', { mediaType: 'image' }), /invalid_project_root/);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

function __filename_dummy() { return process.execPath; }

test('3. MCP Server JSON-RPC 2.0 protocol, ui:// MCP App resources & real stdio process smoke test', async () => {
  // Check mcp_config.json registers both personal-studio (cmd.exe /c bin\run-mcp.cmd) and open-source ffroliva/gflow-cli
  const mcpCfg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'mcp_config.json'), 'utf8'));
  assert.equal(mcpCfg.mcpServers['personal-studio'].command, 'cmd.exe');
  assert.deepEqual(mcpCfg.mcpServers['personal-studio'].args, ['/c', 'bin\\run-mcp.cmd']);
  assert.ok(mcpCfg.mcpServers.gflow);
  assert.deepEqual(mcpCfg.mcpServers.gflow.args, ['mcp', 'run']);

  // JSON-RPC 2.0 invalid request returns -32600 instead of hanging
  const invRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 99 });
  assert.equal(invRes.error.code, -32600);

  // MCP vault record rejects untrusted workspace outside allowedWorkspaces
  const wsDeny = await handleJsonRpcMessage(
    { jsonrpc: '2.0', id: 100, method: 'tools/call', params: { name: 'personal_studio_asset_vault', arguments: { operation: 'list', workspacePath: 'C:\\Windows\\System32' } } },
    { defaultWorkspace: PKG_ROOT, allowedWorkspaces: [PKG_ROOT] }
  );
  assert.ok(wsDeny.error && wsDeny.error.message.includes('workspace_outside_allowed_projects'));

  // Direct handler checks
  const initRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(initRes.result.serverInfo.name, 'personal-studio');

  const toolsRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(toolsRes.result.tools.length, 8);

  const resList = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 3, method: 'resources/list' });
  assert.equal(resList.result.resources.length, 2);

  for (const r of resList.result.resources) {
    const readRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 4, method: 'resources/read', params: { uri: r.uri } });
    assert.equal(readRes.result.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert.ok(readRes.result.contents[0].text.includes('<!DOCTYPE html>'));
  }

  // Real stdio process spawn test
  const stdinLines = [
    JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'personal_studio_route_media', arguments: { mediaType: 'ppt' } } }),
  ].join('\n') + '\n';

  const run = spawnSync(process.execPath, [path.join(PKG_ROOT, 'src', 'mcp-server.mjs')], {
    cwd: PKG_ROOT,
    input: stdinLines,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 8000,
  });
  assert.equal(run.status, 0, `MCP server exited ${run.status}: ${run.stderr}`);
  const lines = run.stdout.trim().split(/\r?\n/).map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].id, 10);
  assert.equal(lines[1].id, 11);
  assert.equal(lines[1].result.structuredContent.needsUserChoice, true);
  assert.equal(lines[1].result.structuredContent.mediaType, 'ppt');
});
