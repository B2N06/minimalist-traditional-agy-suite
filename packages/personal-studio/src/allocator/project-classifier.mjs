// Minimalist Traditional-Color agy suite — Phase 2 Project Classifier & URI Resolver (zero external deps).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CORE_UNIVERSAL_PLUGINS = Object.freeze([
  'obsidian-prism',
  'personal-studio',
  'codex-migrated',
  'agent-skills',
  'context7',
  'browse',
  'orbit',
]);

export const ARCHETYPE_PLUGIN_MAP = Object.freeze({
  'creative-lab': ['ui-ux-pro-max', 'taste-skill', 'demolab', 'gemini-api', 'stitch-design', 'stitch-build', 'stitch-utilities'],
  'video-studio': ['gemini-api', 'ui-ux-pro-max', 'demolab'],
  'web-builder': ['ui-ux-pro-max', 'taste-skill', 'cloudflare', 'chrome-devtools-plugin', 'stitch-design', 'stitch-build', 'stitch-utilities'],
  'github-maint': ['egm', 'sonarqube', 'cloudflare', 'chrome-devtools-plugin', 'qodo'],
  'daily-ops': ['gcalendar', 'gdocs', 'gdrive', 'gsheets', 'gslides'],
  'science-lab': ['chemistry', 'genomics', 'science-overview', 'scientific-literature', 'structural-biology'],
  general: ['gemini-api'],
});

export function decodeFolderUri(uri) {
  if (typeof uri !== 'string' || !uri.trim()) return '';
  const trimmed = uri.trim();
  if (/[\0\r\n]/.test(trimmed) || /^[\\/]{2}/.test(trimmed)) return '';
  if (!trimmed.toLowerCase().startsWith('file://')) {
    return path.isAbsolute(trimmed) ? path.resolve(trimmed) : '';
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'file:') return '';
    if (u.hostname && u.hostname.toLowerCase() !== 'localhost') return '';
    let p = decodeURIComponent(u.pathname || '');
    if (/[\0\r\n]/.test(p)) return '';
    if (process.platform === 'win32' && /^\/[a-zA-Z]:/.test(p)) {
      p = p.slice(1).replace(/\//g, '\\');
    } else if (/^\/[a-zA-Z]:/.test(p)) {
      p = p.slice(1);
    }
    if (/^[\\/]{2}/.test(p)) return '';
    return path.resolve(p);
  } catch {
    return '';
  }
}

function readJsonSafe(filePath, fsApi = fs) {
  try {
    const st = fsApi.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile()) return null;
    return JSON.parse(fsApi.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function loadRegisteredProjects(opts = {}) {
  const fsApi = opts.fs || fs;
  const projectsDir = opts.projectsDir || path.join(os.homedir(), '.gemini', 'config', 'projects');
  if (!fsApi.existsSync(projectsDir)) return [];
  try {
    const dirSt = fsApi.lstatSync(projectsDir);
    if (dirSt.isSymbolicLink() || !dirSt.isDirectory()) return [];
  } catch {
    return [];
  }

  const entries = fsApi.readdirSync(projectsDir, { withFileTypes: true });
  const projects = [];
  for (const ent of entries) {
    if (!ent.isFile() || !ent.name.endsWith('.json')) continue;
    const fp = path.join(projectsDir, ent.name);
    const data = readJsonSafe(fp, fsApi);
    if (!data || typeof data !== 'object') continue;
    const resources = Array.isArray(data?.projectResources?.resources) ? data.projectResources.resources : [];
    const folderPaths = [];
    for (const r of resources) {
      const decoded = decodeFolderUri(r?.folderUri);
      if (decoded) folderPaths.push(decoded);
    }
    if (folderPaths.length === 0) continue;
    projects.push({
      id: String(data.id || path.basename(ent.name, '.json')),
      name: String(data.name || path.basename(folderPaths[0])),
      configFile: fp,
      folderPath: folderPaths[0],
      folderPaths,
    });
  }
  return projects.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
}

export function inspectWorkspaceMarkers(folderPath, fsApi = fs) {
  const markers = new Set();
  if (!folderPath) return markers;
  try {
    const st = fsApi.lstatSync(folderPath);
    if (st.isSymbolicLink() || !st.isDirectory()) return markers;
    const items = fsApi.readdirSync(folderPath, { withFileTypes: true });
    for (const it of items.slice(0, 120)) {
      const lower = it.name.toLowerCase();
      if (lower === '.git') markers.add('git');
      if (lower === 'package.json') markers.add('node');
      if (lower === 'wrangler.toml' || lower === 'wrangler.jsonc' || lower === 'wrangler.json') markers.add('cloudflare');
      if (lower === 'index.html' || lower === 'vite.config.ts' || lower === 'next.config.mjs') markers.add('web');
      if (lower.includes('gflow') || lower.endsWith('.mp4') || lower.endsWith('.fcproj')) markers.add('video');
      if (lower.includes('live2d') || lower.includes('blender') || lower.includes('sprite')) markers.add('creative');
      if (lower.endsWith('.pdb') || lower.endsWith('.cif') || lower.endsWith('.fasta')) markers.add('science');
    }
    try {
      const aSt = fsApi.lstatSync(path.join(folderPath, '.agents'));
      if (!aSt.isSymbolicLink() && aSt.isDirectory()) {
        const skSt = fsApi.lstatSync(path.join(folderPath, '.agents', 'skills'));
        if (!skSt.isSymbolicLink() && skSt.isDirectory()) markers.add('has-agent-skills');
      }
    } catch {}
  } catch {}
  return markers;
}

export function classifyProject(project, opts = {}) {
  const fsApi = opts.fs || fs;
  const name = String(project?.name || '');
  const folderPath = String(project?.folderPath || '');
  const hay = `${name} ${path.basename(folderPath)}`.toLowerCase();
  const markers = inspectWorkspaceMarkers(folderPath, fsApi);

  let archetype = 'general';
  if (/视频|video|film|clip|media|gflow/.test(hay) || markers.has('video')) {
    archetype = 'video-studio';
  } else if (/网站|web|site|blog|frontend|landing/.test(hay) || (markers.has('web') && markers.has('cloudflare'))) {
    archetype = 'web-builder';
  } else if (/github|维护|maint|repo|oss|sdk|infra/.test(hay)) {
    archetype = 'github-maint';
  } else if (/创意|实验|creative|lab|design|art|studio/.test(hay) || markers.has('creative')) {
    archetype = 'creative-lab';
  } else if (/日常|daily|docs|office|notes|admin|ops/.test(hay)) {
    archetype = 'daily-ops';
  } else if (/bio|chem|science|lab-mol/.test(hay) || markers.has('science')) {
    archetype = 'science-lab';
  } else if (markers.has('web')) {
    archetype = 'web-builder';
  } else if (markers.has('git')) {
    archetype = 'github-maint';
  }

  const basePlugins = ARCHETYPE_PLUGIN_MAP[archetype] || ARCHETYPE_PLUGIN_MAP.general;
  const extra = new Set(basePlugins);
  if (markers.has('cloudflare')) extra.add('cloudflare');
  if (markers.has('web')) extra.add('chrome-devtools-plugin');
  if (markers.has('video')) extra.add('gemini-api');

  const locks = opts.locks && typeof opts.locks === 'object' ? opts.locks : {};
  const projectLock =
    (project?.id && Object.hasOwn(locks, project.id) ? locks[project.id] : null) ||
    (name && Object.hasOwn(locks, name) ? locks[name] : null) ||
    {};
  const pinned = Array.isArray(projectLock.pin) ? projectLock.pin.filter(Boolean) : [];
  const excluded = new Set(Array.isArray(projectLock.exclude) ? projectLock.exclude.filter(Boolean) : []);
  for (const p of pinned) extra.add(p);

  const recommendedPlugins = [...extra].filter((p) => !excluded.has(p)).sort();

  return {
    id: project.id,
    name,
    folderPath,
    archetype,
    markers: [...markers].sort(),
    recommendedPlugins,
    pinnedPlugins: pinned,
    excludedPlugins: [...excluded],
  };
}
