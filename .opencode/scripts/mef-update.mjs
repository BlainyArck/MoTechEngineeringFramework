#!/usr/bin/env node
/**
 * MEF Update Utility
 *
 * Verifica se o projeto consumidor está atualizado em relação ao núcleo do
 * MoTech Engineering Framework e sincroniza ONLY os ativos padronizados do MEF.
 *
 * Uso:
 *   node .opencode/scripts/mef-update.mjs [--check|--apply] [--core <dir>|--remote <url>] [--ref <branch>] [--yes] [--json]
 *
 * Regras de segurança:
 *   - Allowlist estrita de ativos do núcleo.
 *   - Nunca remove arquivos locais do projeto consumidor.
 *   - Nunca sobrescreve PROJECT_PROFILE.md, opencode.jsonc/.json, AGENTS.md
 *     existente, .env, segredos ou arquivos fora da allowlist.
 *   - Nunca altera código do produto, migrations, workflows, infra ou produção.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// ---------------------------------------------------------------------------
// Constantes de política
// ---------------------------------------------------------------------------

/** URL padrão do núcleo (pode ser sobrescrita com --remote ou --core). */
const DEFAULT_CORE_REMOTE = 'https://github.com/BlainyArck/MoTechEngineeringFramework.git';
const DEFAULT_REF = 'main';

/** Únicos caminhos que o script pode ler do núcleo e escrever no consumidor. */
const CORE_ASSETS = ['.opencode', 'standards', 'templates', 'AGENTS.md', 'VERSION'];

/** Arquivos do consumidor que jamais podem ser alterados, mesmo estando na allowlist. */
const PROTECTED_FILES = new Set([
  'docs/mef/PROJECT_PROFILE.md',
  'opencode.jsonc',
  'opencode.json',
  'AGENTS.md', // Regra do README: integrar manualmente quando já existir
  'VERSION'    // Tratado separadamente: só é atualizado se a versão do núcleo for maior
]);

/** Padrões proibidos em qualquer caminho originário ou de destino. */
const DENIED_NAME_PATTERNS = [
  /(^|[/\\])\.env($|\.)/i,
  /(^|[/\\])\.git($|[/\\])/i,
  /\.key$/i,
  /\.pem$/i,
  /service-account.*\.json$/i,
  /(^|[/\\])node_modules($|[/\\])/i,
  /(^|[/\\])secret/i,
  /(^|[/\\])credential/i
];

const UTF8 = 'utf-8';

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    mode: 'check',
    core: null,
    remote: DEFAULT_CORE_REMOTE,
    ref: DEFAULT_REF,
    project: process.cwd(),
    yes: false,
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (!value || value.startsWith('--')) {
        throw new Error(`Valor ausente para ${arg}`);
      }
      return value;
    };

    switch (arg) {
      case '--check':
      case '--dry-run':
        opts.mode = 'check';
        break;
      case '--apply':
        opts.mode = 'apply';
        break;
      case '--core':
        opts.core = path.resolve(next());
        break;
      case '--remote':
        opts.remote = next();
        break;
      case '--ref':
        opts.ref = next();
        break;
      case '--project':
        opts.project = path.resolve(next());
        break;
      case '--yes':
      case '-y':
        opts.yes = true;
        break;
      case '--json':
        opts.json = true;
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      default:
        throw new Error(`Argumento desconhecido: ${arg}`);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`MEF Update Utility — sincronização segura do núcleo MEF

Uso:
  node .opencode/scripts/mef-update.mjs [opções]

Opções:
  --check (padrão)   Apenas analisa e exibe o relatório; não grava arquivos.
  --apply            Aplica as atualizações permitidas (pede confirmação).
  --core <dir>       Usa um clone local do núcleo em vez de consultar o remoto.
  --remote <url>     URL Git do núcleo (padrão: ${DEFAULT_CORE_REMOTE}).
  --ref <branch>     Branch/tag do núcleo (padrão: ${DEFAULT_REF}).
  --project <dir>    Raiz do projeto consumidor (padrão: diretório atual).
  --yes, -y          Não solicita confirmação interativa no modo --apply.
  --json             Saída estruturada em JSON.
  --help, -h         Exibe esta ajuda.

Arquivos preservados automaticamente:
  docs/mef/PROJECT_PROFILE.md, opencode.jsonc, opencode.json, AGENTS.md
  existente, .env*, segredos e qualquer arquivo fora da allowlist do MEF.
`);
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function isDenied(relPath) {
  const posix = toPosix(relPath);
  return DENIED_NAME_PATTERNS.some(pattern => pattern.test(posix));
}

function isWithin(root, target) {
  const rel = path.relative(root, target);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function readVersion(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, UTF8).trim();
  return /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(content) ? content : null;
}

/** Comparação semver simplificada: retorna -1, 0 ou 1; null se inválida. */
function compareVersions(a, b) {
  const parse = v => {
    const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(String(v || '').trim());
    if (!m) return null;
    return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] || '' };
  };
  const va = parse(a);
  const vb = parse(b);
  if (!va || !vb) return null;
  for (const key of ['major', 'minor', 'patch']) {
    if (va[key] !== vb[key]) return va[key] < vb[key] ? -1 : 1;
  }
  if (va.pre === vb.pre) return 0;
  if (!va.pre) return 1;
  if (!vb.pre) return -1;
  return va.pre < vb.pre ? -1 : 1;
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

/** Lista arquivos regulares de um caminho (arquivo ou diretório), de forma recursiva. */
function listFiles(root, relEntry) {
  const full = path.join(root, relEntry);
  if (!fs.existsSync(full)) return [];
  const stat = fs.lstatSync(full);
  if (stat.isSymbolicLink()) return []; // nunca seguir symlinks
  if (stat.isFile()) return isDenied(relEntry) ? [] : [toPosix(relEntry)];

  const found = [];
  const walk = dir => {
    for (const name of fs.readdirSync(dir)) {
      const rel = toPosix(path.relative(root, path.join(dir, name)));
      if (isDenied(rel)) continue;
      const abs = path.join(root, rel);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) walk(abs);
      else if (st.isFile()) found.push(rel);
    }
  };
  walk(full);
  return found.sort();
}

function safeJoin(root, relPosix) {
  const abs = path.resolve(root, ...relPosix.split('/'));
  if (!isWithin(root, abs)) {
    throw new Error(`Caminho fora da raiz do projeto: ${relPosix}`);
  }
  return abs;
}

function git(args, cwd, extraEnv = {}) {
  return execFileSync('git', args, {
    cwd,
    encoding: UTF8,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_CONFIG_NOSYSTEM: '1',
      ...extraEnv
    },
    timeout: 120000
  }).trim();
}

function extractChangelogSection(changelog, version) {
  if (!changelog || !version) return '';
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex(line => new RegExp(`^##\\s+\\[?${version.replace(/\./g, '\\.')}\\]?\\b`).test(line.trim()));
  if (start === -1) return '';
  const end = lines.findIndex((line, idx) => idx > start && /^##\s+/.test(line.trim()));
  return lines.slice(start, end === -1 ? lines.length : end).join('\n').trim();
}

function acquireCore(opts) {
  if (opts.core) {
    if (!fs.existsSync(opts.core) || !fs.statSync(opts.core).isDirectory()) {
      throw new Error(`Diretório do núcleo não encontrado: ${opts.core}`);
    }
    if (!fs.existsSync(path.join(opts.core, 'VERSION'))) {
      throw new Error(`Diretório informado não parece ser o núcleo MEF (sem VERSION): ${opts.core}`);
    }
    return { dir: opts.core, temporary: false };
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mef-core-'));
  try {
    git(['clone', '--depth', '1', '--branch', opts.ref, '--single-branch', opts.remote, tmp], process.cwd());
    if (!fs.existsSync(path.join(tmp, 'VERSION'))) {
      throw new Error(`O repositório remoto não contém VERSION: ${opts.remote}`);
    }
    return { dir: tmp, temporary: true };
  } catch (err) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw new Error(
      `Falha ao consultar o núcleo em ${opts.remote} (ref ${opts.ref}): ${err.message}\n` +
      'Dica: verifique a conexão/referência ou use --core <caminho-do-clone-local>.'
    );
  }
}

function askConfirmation(question) {
  const fsSync = fs;
  process.stdout.write(question);
  const input = fsSync.readSync(0, Buffer.alloc(256), 0, 256, null);
  return /^(s|sim|y|yes)\s*$/i.test(input.toString(UTF8).trim());
}

// ---------------------------------------------------------------------------
// Fluxo principal
// ---------------------------------------------------------------------------

function analyze(opts, coreDir) {
  const project = opts.project;
  if (!fs.existsSync(project) || !fs.statSync(project).isDirectory()) {
    throw new Error(`Projeto consumidor não encontrado: ${project}`);
  }

  const localVersionFile = path.join(project, 'VERSION');
  if (!fs.existsSync(localVersionFile)) {
    throw new Error(
      'VERSION não encontrado na raiz do projeto consumidor.\n' +
      'Execute este script na raiz de um projeto com MEF instalado ou use --project <dir>.'
    );
  }
  const localVersion = readVersion(localVersionFile);
  const coreVersion = readVersion(path.join(coreDir, 'VERSION'));
  if (!coreVersion) throw new Error('O núcleo MEF não possui um VERSION válido.');

  const changelogPath = path.join(coreDir, 'CHANGELOG.md');
  const changelog = fs.existsSync(changelogPath) ? fs.readFileSync(changelogPath, UTF8) : '';
  const changelogSection = extractChangelogSection(changelog, coreVersion);

  // Inventário de arquivos do núcleo dentro da allowlist
  const coreFiles = CORE_ASSETS.flatMap(asset => listFiles(coreDir, asset));
  const entries = [];

  for (const rel of coreFiles) {
    const src = safeJoin(coreDir, rel);
    const dst = safeJoin(project, rel);

    // Nunca seguir/escrever em symlink no destino
    let dstIsSymlink = false;
    try {
      dstIsSymlink = fs.lstatSync(dst).isSymbolicLink();
    } catch {
      // inexistente
    }

    const dstExists = !dstIsSymlink && fs.existsSync(dst);
    const isProtected = PROTECTED_FILES.has(rel) && dstExists;
    const srcHash = sha256(src);
    const dstHash = dstExists && fs.statSync(dst).isFile() ? sha256(dst) : null;

    let action;
    if (dstIsSymlink) action = 'BLOQUEADO_SYMLINK';
    else if (isProtected) action = 'PRESERVADO';
    else if (!dstExists) action = 'NOVO';
    else if (srcHash !== dstHash) action = 'MODIFICADO';
    else action = 'IGUAL';

    entries.push({ path: rel, action });
  }

  // Arquivos de configuração do projeto que exigem merge manual quando divergem
  const manualMerge = [];
  for (const cfg of ['opencode.jsonc', 'opencode.json', 'AGENTS.md', 'docs/mef/PROJECT_PROFILE.md']) {
    const src = path.join(coreDir, cfg);
    const dst = path.join(project, cfg);
    if (fs.existsSync(src) && fs.existsSync(dst) && sha256(src) !== sha256(dst)) {
      manualMerge.push(cfg);
    }
  }

  let diffStat = '';
  if (localVersion && compareVersions(localVersion, coreVersion) === -1) {
    try {
      const tag = `v${localVersion}`;
      git(['rev-parse', '--verify', tag], coreDir);
      diffStat = git(['diff', '--stat', `${tag}..HEAD`, '--', ...CORE_ASSETS], coreDir);
    } catch {
      // Tag da versão local ausente no clone shallow: segue apenas o CHANGELOG
    }
  }

  const relation = localVersion
    ? compareVersions(localVersion, coreVersion)
    : null;

  return {
    project,
    coreDir,
    localVersion,
    coreVersion,
    relation,
    changelogSection,
    diffStat,
    entries,
    manualMerge,
    // VERSION é tratado separadamente: só é copiado quando o núcleo está à frente
    applyable: entries.filter(e =>
      (e.action === 'NOVO' || e.action === 'MODIFICADO') && e.path !== 'VERSION'
    )
  };
}

function printReport(report, appliedCount = 0) {
  console.log('==================================================');
  console.log('     MEF Update Utility — Relatório');
  console.log('==================================================');
  console.log(`Projeto consumidor : ${report.project}`);
  console.log(`Versão local       : ${report.localVersion || 'INVÁLIDA/AUSENTE'}`);
  console.log(`Versão do núcleo   : ${report.coreVersion}`);
  console.log(`Situação           : ${
    report.relation === null ? 'VERSÃO LOCAL INVÁLIDA' :
    report.relation < 0 ? 'ATUALIZAÇÃO DISPONÍVEL' :
    report.relation > 0 ? 'PROJETO À FRENTE DO NÚCLEO' : 'ATUALIZADO'
  }`);

  if (report.changelogSection) {
    console.log('\n--- Notas da versão (CHANGELOG.md) ---');
    console.log(report.changelogSection);
  }
  if (report.diffStat) {
    console.log('\n--- Git diff (assets do MEF) ---');
    console.log(report.diffStat);
  }

  console.log('\n--- Inventário de ativos do MEF ---');
  const counts = {};
  for (const e of report.entries) {
    counts[e.action] = (counts[e.action] || 0) + 1;
    if (e.action !== 'IGUAL') console.log(`  [${e.action.padEnd(16)}] ${e.path}`);
  }
  console.log('\nResumo: ' + Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', '));

  if (report.manualMerge.length) {
    console.log('\n--- Preservados (merge manual necessário, se desejar) ---');
    for (const item of report.manualMerge) console.log(`  - ${item}`);
  }

  console.log('\nProteção ativa: docs/mef/PROJECT_PROFILE.md, opencode.jsonc/.json,');
  console.log('AGENTS.md existente, .env*, segredos e código do produto NÃO são alterados.');
  console.log(`Arquivos aplicados nesta execução: ${appliedCount}`);
}

function applyChanges(report, opts) {
  if (report.entries.length === 0) throw new Error('Nenhum ativo do núcleo foi encontrado.');

  // Aviso sobre working tree sujo (não bloqueia; apenas informa)
  try {
    const status = git(['status', '--porcelain'], report.project);
    if (status) {
      console.log('\n[AVISO] O projeto consumidor possui alterações não commitadas.');
    }
  } catch {
    // projeto consumidor pode não ser um repo git
  }

  let applied = 0;
  const written = [];
  for (const entry of report.applyable) {
    const src = safeJoin(report.coreDir, entry.path);
    const dst = safeJoin(report.project, entry.path);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    fs.chmodSync(dst, fs.statSync(src).mode & 0o777);
    written.push(entry.path);
    applied++;
  }

  // VERSION só é atualizado quando o núcleo está à frente
  if (report.relation !== null && report.relation < 0) {
    const src = path.join(report.coreDir, 'VERSION');
    const dst = path.join(report.project, 'VERSION');
    fs.copyFileSync(src, dst);
    if (!written.includes('VERSION')) written.push('VERSION');
    applied++;
  }

  return { applied, written };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const core = acquireCore(opts);
  try {
    const report = analyze(opts, core.dir);
    let result = { applied: 0, written: [] };
    let printedReport = false;
    const hasChanges = report.applyable.length > 0 || (report.relation !== null && report.relation < 0);

    if (opts.mode === 'apply' && hasChanges) {
      if (!opts.json) {
        printReport(report);
        printedReport = true;
        if (!opts.yes) {
          const ok = askConfirmation(
            `\nDeseja aplicar ${report.applyable.length} arquivo(s) e atualizar VERSION? [s/N] `
          );
          if (!ok) {
            console.log('Operação cancelada pelo usuário. Nenhum arquivo foi alterado.');
            return;
          }
        }
      }
      result = applyChanges(report, opts);
    }

    if (opts.json) {
      console.log(JSON.stringify({
        localVersion: report.localVersion,
        coreVersion: report.coreVersion,
        relation: report.relation,
        mode: opts.mode,
        applyable: report.applyable.map(e => e.path),
        preserved: report.entries.filter(e => e.action === 'PRESERVADO' || e.action === 'BLOQUEADO_SYMLINK').map(e => e.path),
        manualMerge: report.manualMerge,
        applied: result.applied,
        written: result.written
      }, null, 2));
    } else {
      if (!printedReport) {
        printReport(report, result.applied);
      }
      if (opts.mode === 'check') {
        console.log('\nModo CHECK: nenhum arquivo foi modificado.');
        console.log('Para aplicar: node .opencode/scripts/mef-update.mjs --apply');
      } else if (!hasChanges) {
        console.log('\nNada a aplicar: projeto já está sincronizado.');
      } else if (result.applied > 0) {
        console.log(`\n[OK] ${result.applied} arquivo(s) aplicado(s): ${result.written.join(', ')}`);
        console.log('Revise com `git status` e `git diff` antes de commitar.');
      }
    }
  } finally {
    if (core.temporary) fs.rmSync(core.dir, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(`[ERRO] ${err.message}`);
  process.exitCode = 1;
}
