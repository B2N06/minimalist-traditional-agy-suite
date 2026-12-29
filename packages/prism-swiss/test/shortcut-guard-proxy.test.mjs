// Antigravity 代理启动器快捷方式保参守护、引号感知词法、GB18030 ANSI .lnk 转码与二进制快照干跑单测
// Added 2026-12-13 (minimalist-traditional-agy-suite): Task 2a shortcut compatibility & reversible snapshot test suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const MONOREPO_ROOT = path.resolve(ROOT_DIR, '..', '..');
const shortcutFlags = require(path.join(ROOT_DIR, 'src', 'platform', 'shortcut-flags.cjs'));
const winLnk = require(path.join(ROOT_DIR, 'src', 'platform', 'win-lnk.cjs'));
const shortcutGuard = require(path.join(ROOT_DIR, 'src', 'platform', 'shortcut-guard.cjs'));

const LNK_CLSID = Buffer.from([
  0x01, 0x14, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00,
  0xc0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46,
]);

// 精确 GB18030 (CP936) 字节常量
const GB_DAILI = Buffer.from([0xb4, 0xfa, 0xc0, 0xed]); // 代理
const GB_ZHUOMIAN = Buffer.from([0xd7, 0xc0, 0xc3, 0xe6]); // 桌面
const GB_GONGZUO = Buffer.from([0xb9, 0xa4, 0xd7, 0xf7]); // 工作
const GB_PEIZHI = Buffer.from([0xc5, 0xe4, 0xd6, 0xc3]); // 配置

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function encodeStringField(val, isUnicode) {
  if (Buffer.isBuffer(val)) {
    const hdr = Buffer.alloc(2);
    hdr.writeUInt16LE(isUnicode ? val.length / 2 : val.length, 0);
    return Buffer.concat([hdr, val]);
  }
  const s = String(val || '');
  const hdr = Buffer.alloc(2);
  if (isUnicode) {
    hdr.writeUInt16LE(s.length, 0);
    return Buffer.concat([hdr, Buffer.from(s, 'utf16le')]);
  }
  const payload = Buffer.from(s, 'latin1');
  hdr.writeUInt16LE(payload.length, 0);
  return Buffer.concat([hdr, payload]);
}

function buildLinkInfo(localBasePath, useUnicode = true) {
  const volId = Buffer.alloc(17);
  volId.writeUInt32LE(17, 0);
  volId.writeUInt32LE(3, 4);
  volId.writeUInt32LE(0x2468ace0, 8);
  volId.writeUInt32LE(16, 12);

  const baseAnsiPayload = Buffer.isBuffer(localBasePath)
    ? localBasePath
    : Buffer.from(String(localBasePath), 'latin1');
  const baseAnsi = Buffer.concat([baseAnsiPayload, Buffer.from([0])]);
  const sufAnsi = Buffer.from([0]);

  const hdrSize = useUnicode ? 0x24 : 0x1c;
  const volOff = hdrSize;
  const baseAnsiOff = volOff + volId.length;
  const sufAnsiOff = baseAnsiOff + baseAnsi.length;
  const chunks = [volId, baseAnsi, sufAnsi];

  let baseUniOff = 0;
  let sufUniOff = 0;
  if (useUnicode) {
    const baseUni = Buffer.concat([Buffer.from(String(localBasePath), 'utf16le'), Buffer.from([0, 0])]);
    const sufUni = Buffer.from([0, 0]);
    baseUniOff = sufAnsiOff + sufAnsi.length;
    sufUniOff = baseUniOff + baseUni.length;
    chunks.push(baseUni, sufUni);
  }

  const totalSize = hdrSize + chunks.reduce((sum, b) => sum + b.length, 0);
  const hdr = Buffer.alloc(hdrSize);
  hdr.writeUInt32LE(totalSize, 0);
  hdr.writeUInt32LE(hdrSize, 4);
  hdr.writeUInt32LE(0x01, 8);
  hdr.writeUInt32LE(volOff, 12);
  hdr.writeUInt32LE(baseAnsiOff, 16);
  hdr.writeUInt32LE(0, 20);
  hdr.writeUInt32LE(sufAnsiOff, 24);
  if (useUnicode) {
    hdr.writeUInt32LE(baseUniOff, 28);
    hdr.writeUInt32LE(sufUniOff, 32);
  }
  return Buffer.concat([hdr, ...chunks]);
}

function buildSyntheticLnk(opts = {}) {
  const isUnicode = opts.isUnicode !== false;
  let flags = 0;
  const parts = [];

  const header = Buffer.alloc(76);
  header.writeUInt32LE(0x4c, 0);
  LNK_CLSID.copy(header, 4);
  // 填充非零属性字节验证改写时 Header 其余字段原样保留
  header.writeUInt32LE(0x00000020, 24);
  header.writeUInt32LE(0x00123456, 52);
  header.writeUInt32LE(0x00000001, 60);
  header.writeUInt16LE(0x0041, 64);

  if (opts.idListPayload) {
    flags |= 0x01;
    const sz = Buffer.alloc(2);
    sz.writeUInt16LE(opts.idListPayload.length, 0);
    parts.push(sz, opts.idListPayload);
  }
  if (opts.localBasePath) {
    flags |= 0x02;
    parts.push(buildLinkInfo(opts.localBasePath, opts.linkInfoUnicode !== false));
  }
  if (opts.name) {
    flags |= 0x04;
    parts.push(encodeStringField(opts.name, isUnicode));
  }
  if (opts.relativePath) {
    flags |= 0x08;
    parts.push(encodeStringField(opts.relativePath, isUnicode));
  }
  if (opts.workingDir) {
    flags |= 0x10;
    parts.push(encodeStringField(opts.workingDir, isUnicode));
  }
  if (opts.arguments) {
    flags |= 0x20;
    parts.push(encodeStringField(opts.arguments, isUnicode));
  }
  if (opts.iconLocation) {
    flags |= 0x40;
    parts.push(encodeStringField(opts.iconLocation, isUnicode));
  }
  if (isUnicode) {
    flags |= 0x80;
  }

  const extraData =
    opts.extraData ||
    Buffer.concat([
      Buffer.from([0x18, 0x00, 0x00, 0x00, 0x09, 0x00, 0x00, 0xa0]),
      Buffer.from('SWISS_EXTRA_KEEP'),
      Buffer.alloc(4),
    ]);
  parts.push(extraData);

  header.writeUInt32LE(flags >>> 0, 20);
  return Buffer.concat([header, ...parts]);
}

function mkTmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('场景 1: 双快捷方式共存匹配（Antigravity.exe + AntigravityLauncher.exe）与 Linux 启动器目标兼容', async (t) => {
  const officialExe = 'C:\\Users\\10769\\AppData\\Local\\Programs\\antigravity\\Antigravity.exe';
  const proxyLauncherExe = 'C:\\Users\\10769\\AppData\\Local\\antigravity-proxy\\launcher\\AntigravityLauncher.exe';

  assert.equal(shortcutFlags.isAntigravityShortcutTarget(officialExe), true);
  assert.equal(shortcutFlags.isAntigravityShortcutTarget(proxyLauncherExe), true);
  assert.equal(shortcutFlags.isAntigravityShortcutTarget(`"${proxyLauncherExe}"`), true);
  assert.equal(shortcutFlags.isAntigravityShortcutTarget(`'${proxyLauncherExe.toLowerCase()}'`), true);

  assert.equal(shortcutFlags.isAntigravityLinuxTarget('/usr/bin/antigravity'), true);
  assert.equal(shortcutFlags.isAntigravityLinuxTarget('/opt/antigravity-proxy/antigravity-launcher'), true);
  assert.equal(shortcutFlags.isAntigravityLinuxTarget('/opt/antigravity-proxy/antigravity-launcher.sh'), true);
  assert.equal(shortcutFlags.isAntigravityLinuxTarget('/home/dev/Antigravity-2.37.0.AppImage'), true);

  const tmpRoot = mkTmpDir('prism-dual-lnk-');
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));

  const deskDir = path.join(tmpRoot, 'Desktop');
  const pluginDir = path.join(tmpRoot, 'plugin');
  fs.mkdirSync(deskDir, { recursive: true });
  fs.mkdirSync(pluginDir, { recursive: true });

  const officialLnk = path.join(deskDir, 'Antigravity.lnk');
  const proxyLnk = path.join(deskDir, 'Antigravity (代理).lnk');
  const proxyOrigArgs = '--proxy-server="socks5://127.0.0.1:7890"';

  fs.writeFileSync(officialLnk, buildSyntheticLnk({ localBasePath: officialExe, name: 'Antigravity' }));
  fs.writeFileSync(
    proxyLnk,
    buildSyntheticLnk({
      localBasePath: proxyLauncherExe,
      name: 'Antigravity (含代理自动恢复启动器)',
      arguments: proxyOrigArgs,
    })
  );

  const res = await shortcutGuard.ensureAntigravityShortcutsCdpFlagAsync({
    searchDirs: [deskDir],
    pluginDir,
    platformOverride: 'win32',
  });
  assert.equal(res.supported, true);
  assert.equal(res.dryRun, false);
  assert.equal(res.scanned, 2);
  assert.equal(res.matched, 2);
  assert.equal(res.patched.length, 2);
  assert.equal(res.skipped.length, 0);
  assert.equal(winLnk.readWindowsLnkFileSync(officialLnk).arguments, '--remote-debugging-port=0');
  assert.equal(
    winLnk.readWindowsLnkFileSync(proxyLnk).arguments,
    `${proxyOrigArgs} --remote-debugging-port=0`
  );

  // 再次执行：双快捷方式均幂等识别为 alreadySet
  const rerun = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    searchDirs: [deskDir],
    pluginDir,
    platformOverride: 'win32',
  });
  assert.equal(rerun.matched, 2);
  assert.equal(rerun.patched.length, 0);
  assert.equal(rerun.alreadySet.length, 2);
});

test('场景 2: 带空格与双引号代理参数的无损追加、剥离与双轮幂等往返', (t) => {
  const spacedProxyArgs =
    '--proxy-server="socks5://127.0.0.1:7890" --user-data-dir="C:\\My   Proxy Profile" --proxy-bypass-list="<-loopback>;localhost"';

  const app1 = shortcutFlags.appendCdpFlagToArguments(spacedProxyArgs);
  assert.equal(app1.changed, true);
  assert.equal(app1.args, `${spacedProxyArgs} --remote-debugging-port=0`);

  const app2 = shortcutFlags.appendCdpFlagToArguments(app1.args);
  assert.equal(app2.changed, false);
  assert.equal(app2.args, app1.args);

  const strip1 = shortcutFlags.stripCdpFlagFromArguments(app1.args);
  assert.equal(strip1.changed, true);
  assert.equal(strip1.args, spacedProxyArgs);

  const strip2 = shortcutFlags.stripCdpFlagFromArguments(strip1.args);
  assert.equal(strip2.changed, false);
  assert.equal(strip2.args, spacedProxyArgs);

  // 用户自定义调试端口（=9222 或空格分隔 9222）不得重复追加也不得被 strip 误删
  for (const custom of [
    `${spacedProxyArgs} --remote-debugging-port=9222`,
    `${spacedProxyArgs} --remote-debugging-port 9222`,
  ]) {
    assert.deepEqual(shortcutFlags.appendCdpFlagToArguments(custom), { args: custom, changed: false });
    assert.deepEqual(shortcutFlags.stripCdpFlagFromArguments(custom), { args: custom, changed: false });
  }

  // 在真实 .lnk 上完成 patch -> restore，确认文件字节 100% 逐字节还原
  const tmpRoot = mkTmpDir('prism-proxy-roundtrip-');
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));

  const lnkPath = path.join(tmpRoot, 'Antigravity (代理).lnk');
  const origBuf = buildSyntheticLnk({
    localBasePath: 'C:\\Users\\10769\\AppData\\Local\\antigravity-proxy\\launcher\\AntigravityLauncher.exe',
    name: 'Antigravity (代理)',
    workingDir: 'C:\\Users\\10769\\AppData\\Local\\antigravity-proxy\\launcher',
    arguments: spacedProxyArgs,
  });
  fs.writeFileSync(lnkPath, origBuf);

  const patchRes = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    searchDirs: [tmpRoot],
    platformOverride: 'win32',
  });
  assert.equal(patchRes.patched.length, 1);
  assert.equal(winLnk.readWindowsLnkFileSync(lnkPath).arguments, `${spacedProxyArgs} --remote-debugging-port=0`);

  const restoreRes = shortcutGuard.restoreAntigravityShortcutsCdpFlag({
    searchDirs: [tmpRoot],
    platformOverride: 'win32',
  });
  assert.equal(restoreRes.restored.length, 1);
  assert.equal(fs.readFileSync(lnkPath).equals(origBuf), true);
});

test('场景 3: 引号感知词法防止引号值内嵌 --remote-debugging-port 字面量误判，并精准识别独立开关', () => {
  const falsePositives = [
    '--proxy-pac-url="http://127.0.0.1/--remote-debugging-port=0/pac"',
    '--proxy-pac-url="http://127.0.0.1/pac?hint= --remote-debugging-port=0"',
    '--user-data-dir="C:\\Profiles\\--remote-debugging-port=9222\\User"',
    "--note='prefix --remote-debugging-port 9222 suffix'",
    '--title="escaped \\"quote\\" --remote-debugging-port=0"',
    '"--remote-debugging-port=0 trailing-literal"',
    '--remote-debugging-port-extra=0',
    '--custom=--remote-debugging-port=0',
  ];

  for (const args of falsePositives) {
    assert.equal(
      shortcutFlags.hasRemoteDebuggingPortSwitch(args),
      false,
      `Must NOT treat quoted/embedded literal as switch: ${args}`
    );
    const appended = shortcutFlags.appendCdpFlagToArguments(args);
    assert.equal(appended.changed, true, `Must append CDP flag when only embedded literal exists: ${args}`);
    assert.equal(appended.args, `${args} --remote-debugging-port=0`);
    assert.equal(shortcutFlags.hasRemoteDebuggingPortSwitch(appended.args), true);

    const stripped = shortcutFlags.stripCdpFlagFromArguments(appended.args);
    assert.equal(stripped.changed, true);
    assert.equal(stripped.args, args, `Strip must remove only standalone flag and keep literal intact: ${args}`);
  }

  const truePositives = [
    '--remote-debugging-port=0',
    '--remote-debugging-port=9222',
    '--REMOTE-DEBUGGING-PORT=0',
    '--remote-debugging-port 9222',
    '--proxy-server="socks5://127.0.0.1:7890" --remote-debugging-port=0',
    '"C:\\Program Files\\Antigravity\\Antigravity.exe" --remote-debugging-port=9222',
    '"--remote-debugging-port=0"',
    '--remote-debugging-port="9222"',
    '--disable-gpu --remote-debugging-port',
  ];

  for (const args of truePositives) {
    assert.equal(
      shortcutFlags.hasRemoteDebuggingPortSwitch(args),
      true,
      `Must detect standalone --remote-debugging-port switch: ${args}`
    );
  }
});

test('场景 4: 严格排除非目标 .exe 与受禁路径（tools/uninstall/crashpad/language_server/obsidian-prism）', (t) => {
  const excludedWinTargets = [
    '',
    '   ',
    'C:\\Tools\\antigravity-tools.exe',
    'C:\\Tools\\antigravity-tools\\AntigravityLauncher.exe',
    'C:\\Tools\\antigravity_tools\\Antigravity.exe',
    'C:\\Programs\\antigravity\\Uninstall Antigravity.exe',
    'C:\\Programs\\antigravity\\chrome_crashpad_handler.exe',
    'C:\\Programs\\antigravity\\language_server_windows_x64.exe',
    'C:\\Users\\10769\\.gemini\\config\\plugins\\obsidian-prism\\AntigravityLauncher.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const target of excludedWinTargets) {
    assert.equal(shortcutFlags.isAntigravityShortcutTarget(target), false, `Must reject target: ${target}`);
  }

  const excludedLinuxTargets = [
    '/usr/local/bin/antigravity-tools',
    '/opt/antigravity_tools/antigravity-launcher',
    '/opt/antigravity/uninstall',
    '/opt/antigravity/chrome_crashpad_handler',
    '/opt/antigravity/language_server_linux_x64',
    '/home/dev/.gemini/plugins/obsidian-prism/antigravity-launcher.sh',
    '/usr/bin/firefox',
  ];
  for (const target of excludedLinuxTargets) {
    assert.equal(shortcutFlags.isAntigravityLinuxTarget(target), false, `Must reject Linux target: ${target}`);
  }

  const tmpRoot = mkTmpDir('prism-exclude-lnk-');
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));

  const validLnk = path.join(tmpRoot, 'Antigravity (代理).lnk');
  const toolsLnk = path.join(tmpRoot, 'Antigravity Tools.lnk');
  const uninstallLnk = path.join(tmpRoot, 'Uninstall Antigravity.lnk');
  const crashpadLnk = path.join(tmpRoot, 'Crashpad.lnk');
  const prismLnk = path.join(tmpRoot, 'Prism Fake.lnk');

  fs.writeFileSync(
    validLnk,
    buildSyntheticLnk({ localBasePath: 'C:\\Apps\\antigravity-proxy\\AntigravityLauncher.exe' })
  );
  fs.writeFileSync(toolsLnk, buildSyntheticLnk({ localBasePath: 'C:\\Tools\\antigravity-tools.exe' }));
  fs.writeFileSync(
    uninstallLnk,
    buildSyntheticLnk({ localBasePath: 'C:\\Programs\\antigravity\\Uninstall Antigravity.exe' })
  );
  fs.writeFileSync(
    crashpadLnk,
    buildSyntheticLnk({ localBasePath: 'C:\\Programs\\antigravity\\chrome_crashpad_handler.exe' })
  );
  fs.writeFileSync(
    prismLnk,
    buildSyntheticLnk({ localBasePath: 'C:\\Plugins\\obsidian-prism\\AntigravityLauncher.exe' })
  );

  const hashesBefore = new Map(
    [toolsLnk, uninstallLnk, crashpadLnk, prismLnk].map((p) => [p, sha256File(p)])
  );

  const res = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    searchDirs: [tmpRoot],
    platformOverride: 'win32',
  });
  assert.equal(res.scanned, 5);
  assert.equal(res.matched, 1);
  assert.equal(res.patched.length, 1);
  assert.equal(path.resolve(res.patched[0]).toLowerCase(), path.resolve(validLnk).toLowerCase());

  for (const [p, beforeHash] of hashesBefore.entries()) {
    assert.equal(sha256File(p), beforeHash, `Non-target shortcut must remain byte-identical: ${p}`);
  }
});

test('场景 5: ANSI (GB18030) 中文 .lnk 升格与非升格往返零乱码，其余区块逐字节无损', () => {
  // 自检测试字节常量本身即为准确 GB18030 中文
  const dec = new TextDecoder('gb18030', { fatal: true });
  assert.equal(dec.decode(GB_DAILI), '代理');
  assert.equal(dec.decode(GB_ZHUOMIAN), '桌面');
  assert.equal(dec.decode(GB_GONGZUO), '工作');
  assert.equal(dec.decode(GB_PEIZHI), '配置');

  const idList = Buffer.from([0x0a, 0x00, 0x1f, 0x50, 0x11, 0x22, 0x33, 0x44, 0x00, 0x00]);
  const extraData = Buffer.concat([
    Buffer.from([0x18, 0x00, 0x00, 0x00, 0x09, 0x00, 0x00, 0xa0]),
    Buffer.from('GB18030_TAIL_OK!'),
    Buffer.alloc(4),
  ]);
  const gbName = Buffer.concat([Buffer.from('Antigravity ', 'ascii'), GB_DAILI]); // "Antigravity 代理"
  const gbWorkDir = Buffer.concat([Buffer.from('D:\\', 'ascii'), GB_ZHUOMIAN, Buffer.from('\\', 'ascii'), GB_DAILI]); // "D:\桌面\代理"
  const gbTargetPath = Buffer.concat([
    Buffer.from('D:\\', 'ascii'),
    GB_GONGZUO,
    Buffer.from('\\AntigravityLauncher.exe', 'ascii'),
  ]); // "D:\工作\AntigravityLauncher.exe"

  // 5a) ANSI 非升格往返（含 GB18030 中文 name/workingDir/LinkInfo + 纯 ASCII 代理参数）
  const origAnsiAsciiBuf = buildSyntheticLnk({
    isUnicode: false,
    linkInfoUnicode: false,
    idListPayload: idList,
    localBasePath: gbTargetPath,
    name: gbName,
    workingDir: gbWorkDir,
    arguments: '--proxy-server="socks5://127.0.0.1:7890"',
    iconLocation: 'C:\\Apps\\icon.ico',
    extraData,
  });

  const parsedAnsi1 = winLnk.parseWindowsLnkBuffer(origAnsiAsciiBuf);
  assert.equal(parsedAnsi1.isUnicode, false);
  assert.equal(parsedAnsi1.targetPath, 'D:\\工作\\AntigravityLauncher.exe');
  assert.equal(parsedAnsi1.name, 'Antigravity 代理');
  assert.equal(parsedAnsi1.workingDir, 'D:\\桌面\\代理');
  assert.equal(parsedAnsi1.arguments, '--proxy-server="socks5://127.0.0.1:7890"');

  const patchedAnsiArgs = shortcutFlags.appendCdpFlagToArguments(parsedAnsi1.arguments).args;
  const updatedAnsiBuf = winLnk.updateWindowsLnkArguments(origAnsiAsciiBuf, patchedAnsiArgs);
  const parsedAnsi2 = winLnk.parseWindowsLnkBuffer(updatedAnsiBuf);
  assert.equal(parsedAnsi2.isUnicode, false, 'ASCII argument update must preserve ANSI mode');
  assert.equal(parsedAnsi2.name, 'Antigravity 代理');
  assert.equal(parsedAnsi2.workingDir, 'D:\\桌面\\代理');
  assert.equal(parsedAnsi2.targetPath, 'D:\\工作\\AntigravityLauncher.exe');
  assert.equal(updatedAnsiBuf.subarray(parsedAnsi2.offsets.extraDataStart).equals(extraData), true);

  const strippedAnsiArgs = shortcutFlags.stripCdpFlagFromArguments(parsedAnsi2.arguments).args;
  const restoredAnsiBuf = winLnk.updateWindowsLnkArguments(updatedAnsiBuf, strippedAnsiArgs);
  assert.equal(restoredAnsiBuf.equals(origAnsiAsciiBuf), true, 'ANSI non-upgrade round-trip must be byte-identical');

  // 5b) ANSI 升格 Unicode 往返（原 ANSI .lnk 含 GB18030 中文 arguments，触发 needUnicodeUpgrade）
  const gbArgs = Buffer.concat([
    Buffer.from('--user-data-dir="D:\\', 'ascii'),
    GB_GONGZUO,
    Buffer.from('\\', 'ascii'),
    GB_PEIZHI,
    Buffer.from('"', 'ascii'),
  ]); // --user-data-dir="D:\工作\配置"
  const origAnsiCnArgsBuf = buildSyntheticLnk({
    isUnicode: false,
    linkInfoUnicode: false,
    idListPayload: idList,
    localBasePath: gbTargetPath,
    name: gbName,
    workingDir: gbWorkDir,
    arguments: gbArgs,
    iconLocation: gbTargetPath,
    extraData,
  });

  const parsedCn1 = winLnk.parseWindowsLnkBuffer(origAnsiCnArgsBuf);
  assert.equal(parsedCn1.isUnicode, false);
  assert.equal(parsedCn1.name, 'Antigravity 代理');
  assert.equal(parsedCn1.workingDir, 'D:\\桌面\\代理');
  assert.equal(parsedCn1.iconLocation, 'D:\\工作\\AntigravityLauncher.exe');
  assert.equal(parsedCn1.arguments, '--user-data-dir="D:\\工作\\配置"');

  const upgradedArgs = shortcutFlags.appendCdpFlagToArguments(parsedCn1.arguments).args;
  const upgradedBuf = winLnk.updateWindowsLnkArguments(origAnsiCnArgsBuf, upgradedArgs);
  const parsedCn2 = winLnk.parseWindowsLnkBuffer(upgradedBuf);
  assert.equal(parsedCn2.isUnicode, true, 'Non-ASCII arguments must upgrade ANSI .lnk to IsUnicode');
  assert.equal(parsedCn2.name, 'Antigravity 代理', 'Chinese name must NOT turn into mojibake after Unicode upgrade');
  assert.equal(parsedCn2.workingDir, 'D:\\桌面\\代理', 'Chinese workingDir must remain intact after upgrade');
  assert.equal(parsedCn2.iconLocation, 'D:\\工作\\AntigravityLauncher.exe');
  assert.equal(parsedCn2.arguments, '--user-data-dir="D:\\工作\\配置" --remote-debugging-port=0');
  // Header 中除 LinkFlags (offset 20..23) 以外全部字节无损，且 IDList / LinkInfo / ExtraData 无损
  assert.equal(upgradedBuf.subarray(0, 20).equals(origAnsiCnArgsBuf.subarray(0, 20)), true);
  assert.equal(upgradedBuf.subarray(24, 76).equals(origAnsiCnArgsBuf.subarray(24, 76)), true);
  assert.equal(
    upgradedBuf.subarray(76, parsedCn2.offsets.stringDataStart).equals(
      origAnsiCnArgsBuf.subarray(76, parsedCn1.offsets.stringDataStart)
    ),
    true
  );
  assert.equal(upgradedBuf.subarray(parsedCn2.offsets.extraDataStart).equals(extraData), true);

  // 升格后再剥离 --remote-debugging-port=0：中文字段与其余区块仍零乱码、无损
  const strippedUpgradedArgs = shortcutFlags.stripCdpFlagFromArguments(parsedCn2.arguments).args;
  const afterStripUpgraded = winLnk.updateWindowsLnkArguments(upgradedBuf, strippedUpgradedArgs);
  const parsedCn3 = winLnk.parseWindowsLnkBuffer(afterStripUpgraded);
  assert.equal(parsedCn3.isUnicode, true);
  assert.equal(parsedCn3.name, 'Antigravity 代理');
  assert.equal(parsedCn3.workingDir, 'D:\\桌面\\代理');
  assert.equal(parsedCn3.iconLocation, 'D:\\工作\\AntigravityLauncher.exe');
  assert.equal(parsedCn3.arguments, '--user-data-dir="D:\\工作\\配置"');
  assert.equal(afterStripUpgraded.subarray(parsedCn3.offsets.extraDataStart).equals(extraData), true);
});

test('场景 6: dryRun 100% 零写盘预览、backup-manifest.json 二进制快照逐字节还原、校验防篡改与 symlink 防护', async (t) => {
  const tmpRoot = mkTmpDir('prism-dryrun-snap-');
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));

  const deskDir = path.join(tmpRoot, 'Desktop');
  const pluginDir = path.join(tmpRoot, 'plugin');
  const backupDir = path.join(tmpRoot, 'snapshot-backup');
  fs.mkdirSync(deskDir, { recursive: true });
  fs.mkdirSync(pluginDir, { recursive: true });

  const lnk1 = path.join(deskDir, 'Antigravity.lnk');
  const lnk2 = path.join(deskDir, 'Antigravity (代理).lnk');
  const target1 = 'C:\\Users\\10769\\AppData\\Local\\Programs\\antigravity\\Antigravity.exe';
  const target2 = 'C:\\Users\\10769\\AppData\\Local\\antigravity-proxy\\launcher\\AntigravityLauncher.exe';
  const origBuf1 = buildSyntheticLnk({ localBasePath: target1, name: 'Antigravity' });
  const origBuf2 = buildSyntheticLnk({
    localBasePath: target2,
    name: 'Antigravity (代理)',
    arguments: '--proxy-server="http://127.0.0.1:7890"',
  });
  fs.writeFileSync(lnk1, origBuf1);
  fs.writeFileSync(lnk2, origBuf2);

  const hash1Before = sha256File(lnk1);
  const hash2Before = sha256File(lnk2);

  // 6a) 同步 & 异步 dryRun：返回完整 planned / matchedEntries，但严格 0 磁盘写入
  for (const res of [
    shortcutGuard.ensureAntigravityShortcutsCdpFlag({
      dryRun: true,
      searchDirs: [deskDir],
      pluginDir,
      backupDir,
      platformOverride: 'win32',
    }),
    await shortcutGuard.ensureAntigravityShortcutsCdpFlagAsync({
      dryRun: true,
      searchDirs: [deskDir],
      pluginDir,
      backupDir,
      platformOverride: 'win32',
    }),
  ]) {
    assert.equal(res.supported, true);
    assert.equal(res.dryRun, true);
    assert.equal(res.scanned, 2);
    assert.equal(res.matched, 2);
    assert.equal(res.patched.length, 0);
    assert.equal(res.planned.length, 2);
    assert.equal(res.matchedEntries.length, 2);
    assert.equal(res.backupManifestPath, null);
    assert.equal(res.backupSnapshotDir, null);

    const p2 = res.planned.find((p) => path.basename(p.lnkPath) === 'Antigravity (代理).lnk');
    assert.ok(p2);
    assert.equal(p2.targetPath, target2);
    assert.equal(p2.beforeArgs, '--proxy-server="http://127.0.0.1:7890"');
    assert.equal(p2.afterArgs, '--proxy-server="http://127.0.0.1:7890" --remote-debugging-port=0');
  }

  // 验证 dryRun 零落盘：.lnk 字节未变、.patched-shortcuts.json 未建、backupDir 未建
  assert.equal(sha256File(lnk1), hash1Before);
  assert.equal(sha256File(lnk2), hash2Before);
  assert.equal(fs.existsSync(path.join(pluginDir, shortcutFlags.PATCHED_SHORTCUTS_FILENAME)), false);
  assert.equal(fs.existsSync(backupDir), false);

  // 6b) 通过 scripts/task.mjs shortcut:dry-run --dir <deskDir> --json 验证 CLI 零写盘预览
  const cliRun = spawnSync(
    process.execPath,
    [path.join(MONOREPO_ROOT, 'scripts', 'task.mjs'), 'shortcut:dry-run', '--dir', deskDir, '--json'],
    { cwd: MONOREPO_ROOT, encoding: 'utf8', windowsHide: true }
  );
  assert.equal(cliRun.status, 0, `shortcut:dry-run failed: ${cliRun.stderr}`);
  const cliJson = JSON.parse(cliRun.stdout);
  assert.equal(cliJson.mode, 'dry-run');
  assert.equal(cliJson.diskWrites, 0);
  if (process.platform === 'win32') {
    assert.equal(cliJson.supported, true);
    assert.equal(cliJson.matched, 2);
    assert.equal(cliJson.planned.length, 2);
  } else {
    assert.equal(cliJson.supported, false);
    assert.equal(cliJson.matched, 0);
    assert.equal(cliJson.planned.length, 0);
  }
  assert.equal(sha256File(lnk1), hash1Before);
  assert.equal(sha256File(lnk2), hash2Before);

  // 6c) 若 backupDir 是 junction/symlink，必须拦截并拒绝修改任何 .lnk
  const outsideDir = path.join(tmpRoot, 'outside');
  const junctionBackup = path.join(tmpRoot, 'backup-junction');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.symlinkSync(outsideDir, junctionBackup, process.platform === 'win32' ? 'junction' : 'dir');
  const blockedRes = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    searchDirs: [deskDir],
    pluginDir,
    backupDir: junctionBackup,
    platformOverride: 'win32',
  });
  assert.equal(blockedRes.patched.length, 0);
  assert.ok(blockedRes.error && /symbolic link/i.test(blockedRes.error));
  assert.equal(sha256File(lnk1), hash1Before);
  assert.equal(sha256File(lnk2), hash2Before);

  // 6d) 非 dryRun + backupDir：改写前写入二进制备份与 backup-manifest.json，随后成功更新 .lnk
  const applyRes = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    searchDirs: [deskDir],
    pluginDir,
    backupDir,
    platformOverride: 'win32',
  });
  assert.equal(applyRes.supported, true);
  assert.equal(applyRes.dryRun, false);
  assert.equal(applyRes.patched.length, 2);
  assert.equal(applyRes.backupManifestPath, path.join(backupDir, shortcutGuard.BACKUP_MANIFEST_FILENAME));
  assert.equal(fs.existsSync(applyRes.backupManifestPath), true);

  const manifest = JSON.parse(fs.readFileSync(applyRes.backupManifestPath, 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.entries.length, 2);
  const m1 = manifest.entries.find((e) => path.basename(e.lnkPath) === 'Antigravity.lnk');
  const m2 = manifest.entries.find((e) => path.basename(e.lnkPath) === 'Antigravity (代理).lnk');
  assert.equal(m1.sha256, hash1Before);
  assert.equal(m1.byteLength, origBuf1.length);
  assert.equal(m1.beforeArgs, '');
  assert.equal(m1.afterArgs, '--remote-debugging-port=0');
  assert.equal(m2.sha256, hash2Before);
  assert.equal(m2.byteLength, origBuf2.length);
  assert.equal(m2.beforeArgs, '--proxy-server="http://127.0.0.1:7890"');
  assert.equal(m2.afterArgs, '--proxy-server="http://127.0.0.1:7890" --remote-debugging-port=0');

  assert.notEqual(sha256File(lnk1), hash1Before);
  assert.notEqual(sha256File(lnk2), hash2Before);

  // 6e) 从二进制快照逐字节无损还原
  const snapRestore = shortcutGuard.restoreAntigravityShortcutsFromSnapshot(backupDir, { pluginDir });
  assert.equal(snapRestore.ok, true);
  assert.equal(snapRestore.restored.length, 2);
  assert.equal(snapRestore.failed.length, 0);
  assert.equal(fs.readFileSync(lnk1).equals(origBuf1), true, 'Antigravity.lnk must match original bytes 100%');
  assert.equal(fs.readFileSync(lnk2).equals(origBuf2), true, 'Antigravity (代理).lnk must match original bytes 100%');
  assert.equal(fs.existsSync(path.join(pluginDir, shortcutFlags.PATCHED_SHORTCUTS_FILENAME)), false);

  // 6f) 快照篡改校验：修改备份文件 1 字节，必须拒绝覆写目标文件并上报 checksum mismatch
  const tamperedBackupFile = path.join(backupDir, ...m2.backupRelPath.split('/'));
  const tamperedBuf = Buffer.from(fs.readFileSync(tamperedBackupFile));
  tamperedBuf[0] ^= 0xff;
  fs.writeFileSync(tamperedBackupFile, tamperedBuf);
  const badRestore = shortcutGuard.restoreAntigravityShortcutsFromSnapshot(backupDir);
  assert.equal(badRestore.ok, false);
  assert.equal(badRestore.failed.length, 1);
  assert.equal(badRestore.failed[0].reason, 'snapshot-checksum-mismatch');
  assert.equal(fs.readFileSync(lnk2).equals(origBuf2), true, 'Target .lnk must remain untouched on tampered snapshot');
});

test('场景 8: hasRemoteDebuggingPipeSwitch 与 extractRemoteDebuggingPort 严格兼容上游 v1.1.3 守护进程诊断契约', () => {
  assert.equal(shortcutFlags.hasRemoteDebuggingPipeSwitch('Antigravity.exe --remote-debugging-pipe'), true);
  assert.equal(shortcutFlags.hasRemoteDebuggingPipeSwitch('Antigravity.exe --remote-debugging-pipe=1'), true);
  assert.equal(shortcutFlags.hasRemoteDebuggingPipeSwitch('Antigravity.exe --note="--remote-debugging-pipe"'), false);
  assert.equal(shortcutFlags.extractRemoteDebuggingPort('Antigravity.exe --remote-debugging-port=0'), 0);
  assert.equal(shortcutFlags.extractRemoteDebuggingPort('Antigravity.exe --remote-debugging-port=9222'), 9222);
  assert.equal(shortcutFlags.extractRemoteDebuggingPort('Antigravity.exe --remote-debugging-port 57733'), 57733);
  assert.equal(shortcutFlags.extractRemoteDebuggingPort('Antigravity.exe --remote-debugging-port=99999'), null);
  assert.equal(shortcutFlags.extractRemoteDebuggingPort('Antigravity.exe --note="--remote-debugging-port=9222"'), null);
});

test('卫生与合规自检: Task 2a 修改文件满足 NOTICE §1(c)、0 BOM、0 CRLF、<=800 行 / <=40KB 与 0 AV 高敏特征', () => {
  const modifiedPrismFiles = [
    'src/platform/shortcut-flags.cjs',
    'src/platform/win-lnk.cjs',
    'src/platform/shortcut-guard.cjs',
  ];
  const avForbidden = [
    new RegExp('power' + 'shell', 'i'),
    new RegExp('\\bpw' + 'sh\\b', 'i'),
    new RegExp('WScript\\.' + 'Shell', 'i'),
    new RegExp('\\bAdd-' + 'Type\\b', 'i'),
    new RegExp('Win32_' + 'Process', 'i'),
    new RegExp('Get-' + 'CimInstance', 'i'),
    new RegExp('Get-' + 'WmiObject', 'i'),
    new RegExp('\\bwm' + 'ic\\b', 'i'),
    new RegExp('\\btask' + 'kill\\b', 'i'),
  ];

  for (const rel of modifiedPrismFiles) {
    const abs = path.join(ROOT_DIR, ...rel.split('/'));
    const buf = fs.readFileSync(abs);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel}: 0 BOM`);
    const text = buf.toString('utf8');
    assert.equal(text.includes('\r\n'), false, `${rel}: 0 CRLF`);
    const lines = text.split('\n').length;
    assert.ok(lines <= 800, `${rel}: lines=${lines} must be <= 800`);
    assert.ok(buf.length <= 40960, `${rel}: bytes=${buf.length} must be <= 40960`);
    const topLines = text.split('\n').slice(0, 5).join('\n');
    assert.ok(/Modified\s+\d{4}-\d{2}-\d{2}/.test(topLines), `${rel}: must carry NOTICE §1(c) modification date notice`);
    for (const re of avForbidden) {
      assert.equal(re.test(text), false, `${rel}: must not match AV pattern ${re}`);
    }
  }
});
