import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  computeSplitFrames,
  launchGeminiSplitScreen,
  recordGeminiReturnReply,
} from '../src/gemini-bridge/desktop-bridge.mjs';
import { enhancePromptWithGuide } from '../src/gemini-bridge/web-prompt-guide.mjs';
import {
  OPEN_SOURCE_QUOTA_CATALOG,
  normalizeAntigravityPanelStatus,
  readUnifiedQuotaSnapshot,
} from '../src/quota-bridge/open-source-quota-bridge.mjs';

function makeTempDir(prefix = 'studio-p3-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('1. Open-source quota bridge parses n2ns/antigravity-panel GetUserStatus + RetrieveUserQuotaSummary & falls back to planStatus Flow credits', async () => {
  assert.ok(OPEN_SOURCE_QUOTA_CATALOG.some((r) => r.id === 'ffroliva/gflow-cli' && r.license === 'MIT'));
  assert.ok(OPEN_SOURCE_QUOTA_CATALOG.some((r) => r.id === 'n2ns/antigravity-panel' && r.license === 'Apache-2.0'));
  assert.ok(OPEN_SOURCE_QUOTA_CATALOG.some((r) => r.id === 'elviscjn-cjn/antigravity-context-viewer' && r.license === 'MIT'));

  const mockUserStatus = {
    userStatus: {
      planStatus: {
        planInfo: { planName: 'Google AI Ultra' },
        availablePromptCredits: 4200,
        monthlyPromptCredits: 10000,
        availableFlowCredits: 1850,
        monthlyFlowCredits: 2500,
      },
      cascadeModelConfigData: {
        clientModelConfigs: [
          { label: 'Gemini 4 Neon', modelOrAlias: { model: 'gemini-4-neon-high' }, quotaInfo: { remainingFraction: 0.72, resetTime: '2026-12-16T15:00:00Z' } },
          { label: 'Disabled Model', disabled: true, modelOrAlias: { model: 'disabled-x' }, quotaInfo: {} },
        ],
      },
    },
  };
  const mockQuotaSummary = {
    groups: [
      {
        id: 'gemini',
        buckets: [
          { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.64, resetTime: '2026-12-16T15:00:00Z' },
          { bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: 0.81, resetTime: '2026-12-21T00:00:00Z' },
          { bucketId: 'amount-only', window: '5h', remainingAmount: 50 },
          { bucketId: 'empty-bucket', window: '5h' },
          { bucketId: 'disabled-bucket', window: '5h', disabled: true, remainingFraction: 0.5 },
        ],
      },
    ],
  };

  const norm = normalizeAntigravityPanelStatus(mockUserStatus, mockQuotaSummary);
  assert.equal(norm.tier, 'Google AI Ultra');
  assert.equal(norm.models.length, 1);
  assert.equal(norm.models[0].remainingPercent, 72);
  assert.equal(norm.pools['gemini-5h'].remainingPercent, 64);
  assert.equal(norm.pools['gemini-weekly'].remainingPercent, 81);
  assert.equal(norm.pools['amount-only'], undefined);
  assert.equal(norm.pools['empty-bucket'], undefined);
  assert.equal(norm.pools['disabled-bucket'], undefined);

  // Boolean credits must never coerce to 1 or 0
  const boolNorm = normalizeAntigravityPanelStatus({ userStatus: { planStatus: { availableFlowCredits: true, availablePromptCredits: false } } }, null);
  assert.equal(boolNorm.flowCredits.available, null);
  assert.equal(boolNorm.promptCredits.available, null);

  // When gflow-cli is unauthenticated, unified bridge seamlessly surfaces planStatus.availableFlowCredits
  const snap = await readUnifiedQuotaSnapshot({
    userStatus: mockUserStatus,
    quotaSummary: mockQuotaSummary,
    readGflowCredits: async () => ({ ok: false, status: 'unauthenticated', reason: 'no_profile_cookies', credits: null }),
  });
  assert.equal(snap.flowCredits.status, 'ok');
  assert.equal(snap.flowCredits.source, 'n2ns/antigravity-panel-schema');
  assert.equal(snap.flowCredits.credits, 1850);

  // When gflow-cli returns live wire credits, gflow-cli takes priority
  const snapWire = await readUnifiedQuotaSnapshot({
    userStatus: mockUserStatus,
    quotaSummary: mockQuotaSummary,
    readGflowCredits: async () => ({ ok: true, status: 'ok', credits: 920, sku: 'ultra' }),
  });
  assert.equal(snapWire.flowCredits.source, 'ffroliva/gflow-cli');
  assert.equal(snapWire.flowCredits.credits, 920);
});

test('2. Gemini.exe split-screen bridge: ancestor symlink reject, detached spawn, secret redaction, semi-auto default & return relay', () => {
  const base = makeTempDir();
  try {
    const ancestor = path.join(base, 'Google');
    const dir = path.join(ancestor, 'Gemini');
    fs.mkdirSync(dir, { recursive: true });
    const fakeExe = path.join(dir, 'Gemini.exe');
    fs.writeFileSync(fakeExe, 'MZ', 'utf8');
    const stateDir = path.join(base, 'state');

    // Ancestor symlink blocked
    const symFs = {
      ...fs,
      lstatSync(p) {
        if (path.resolve(p).toLowerCase() === path.resolve(ancestor).toLowerCase()) {
          return { isSymbolicLink: () => true, isDirectory: () => false, isFile: () => false };
        }
        return fs.lstatSync(p);
      },
    };
    const blocked = launchGeminiSplitScreen({ draft: 'hello' }, { geminiExePath: fakeExe, fs: symFs, stateDir });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'gemini_symlink_rejected');

    // Valid split-screen launch + secret redaction + semi-auto (no forced enter)
    const frames = computeSplitFrames({ width: 2560, height: 1400 });
    assert.equal(frames.antigravity.width, 1280);
    assert.equal(frames.gemini.x, 1280);

    let spawned = 0;
    const res = launchGeminiSplitScreen(
      { draft: 'Check key sk-secretToken1234567890 in design', screen: { width: 1920, height: 1080 } },
      {
        geminiExePath: fakeExe,
        stateDir,
        spawn: () => {
          spawned += 1;
          return { on() {}, unref() {} };
        },
      }
    );
    assert.equal(res.ok, true);
    assert.equal(res.launched, true);
    assert.equal(spawned, 1);
    assert.equal(res.payload.includes('sk-secretToken1234567890'), false);
    assert.ok(res.payload.includes('[REDACTED]'));
    assert.equal(res.cuaSteps.some((s) => s.tool === 'cua-driver:press_key'), false, 'semi-auto default must not auto-press enter');

    // Record return reply from Gemini.exe with secret redaction
    const ret = recordGeminiReturnReply('Suggested fix without Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.sig123456789', { stateDir });
    assert.equal(ret.ok, true);
    assert.equal(ret.reply.includes('eyJhbGciOiJIUzI1NiJ9'), false);
    assert.ok(ret.reply.includes('[REDACTED]'));
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('3. Pinned single-session Gemini Web prompt enhancer + dual-column concept guide reuses session URL & redacts secrets', async () => {
  const base = makeTempDir();
  try {
    const stateDir = path.join(base, 'state');
    const pinnedUrl = 'https://gemini.google.com/app/4d3790e79b5beee2';
    let seenUrl = '';

    const liveRes = await enhancePromptWithGuide(
      { prompt: '优化我的瑞士网格 CSS 动效，注意 key AIzaSySecretKey1234567890123456789', projectName: '创意实验' },
      {
        stateDir,
        sessionUrl: pinnedUrl,
        liveRunner: async ({ prompt, sessionUrl }) => {
          seenUrl = sessionUrl;
          assert.equal(prompt.includes('AIzaSySecretKey'), false);
          return {
            sessionUrl,
            optimizedPrompt: '以三层 Design Tokens 与纯合成层 transform 实现瑞士网格非线性能量线动效。',
          };
        },
      }
    );
    assert.equal(liveRes.ok, true);
    assert.equal(seenUrl, pinnedUrl);
    assert.equal(liveRes.pinnedSession, true);
    assert.equal(liveRes.reusedCount, 1);
    assert.equal(liveRes.conceptGuide.domain, '前端视觉与交互工程');
    assert.ok(liveRes.conceptGuide.coreConcepts.length >= 3);

    // Second call without liveRunner falls back cleanly while incrementing reusedCount on same pinned URL
    const offlineRes = await enhancePromptWithGuide({ prompt: '用 Veo 制作 10 秒分镜视频', projectName: '视频' }, { stateDir });
    assert.equal(offlineRes.ok, true);
    assert.equal(offlineRes.sessionUrl, pinnedUrl);
    assert.equal(offlineRes.reusedCount, 2);
    assert.equal(offlineRes.conceptGuide.domain, 'AI 媒体生成与 Google Flow 管线');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('4. Quota bridge rejects whitespace credits strings and negative Flow credit values', async () => {
  const norm = normalizeAntigravityPanelStatus({ userStatus: { planStatus: { availableFlowCredits: '   ', availablePromptCredits: '  ' } } }, null);
  assert.equal(norm.flowCredits.available, null);
  assert.equal(norm.promptCredits.available, null);

  const neg = await readUnifiedQuotaSnapshot({
    flowSnapshot: { ok: true, status: 'ok', credits: -5 },
    userStatus: { userStatus: { planStatus: { availableFlowCredits: 120, planInfo: { planName: 'Pro' } } } },
  });
  assert.equal(neg.flowCredits.credits, 120);
  assert.equal(neg.flowCredits.source, 'n2ns/antigravity-panel-schema');
});
