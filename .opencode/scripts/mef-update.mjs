#!/usr/bin/env node
/**
 * MEF Update Utility - .opencode/scripts/mef-update.mjs
 *
 * Sincronização e verificação de atualização do MoTech Engineering Framework (MEF).
 *
 * Uso:
 *   node .opencode/scripts/mef-update.mjs [--check|--apply] [--remote <url>] [--ref <branch>] [--core <dir>] [--yes] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import readline from 'node:readline';
import { mefEmit } from './mef-emit.mjs';

// ---------------------------------------------------------------------------
// Constantes e Regras de Segurança (MEF-UPDATE-SPEC.md)
// ---------------------------------------------------------------------------

const DEFAULT_REMOTE = 'https://github.com/BlainyArck/MoTechEngineeringFramework.git';
const DEFAULT_REF = 'main';

const OVERWRITE_PREFIXES = [
  '.opencode/agents/',
  '.opencode/commands/',
  '.opencode/scripts/',
  '.opencode/schemas/'
];

const PROTECTED_PREFIXES = [
  'standards/',
  'templates/'
];

const PROTECTED_EXACT = new Set([
  'AGENTS.md',
  'opencode.jsonc',
  'opencode.json',
  'VERSION'
]);

const PROHIBITED_EXACT = new Set([
  'docs/mef/PROJECT_PROFILE.md'
]);

const PROHIBITED_PATTERNS = [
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
// Classificação de Arquivos (Seção 3.1 da Spec)
// ---------------------------------------------------------------------------

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function classifyFile(relPosix) {
  if (PROHIBITED_EXACT.has(relPosix)) return 'PROIBIDO';
  if (PROHIBITED_PATTERNS.some(pat => pat.test(relPosix))) return 'PROIBIDO';

  if (OVERWRITE_PREFIXES.some(prefix => relPosix.startsWith(prefix))) {
    return 'SOBRESCREVER';
  }

  if (PROTECTED_EXACT.has(relPosix) || PROTECTED_PREFIXES.some(prefix => relPosix.startsWith(prefix))) {
    return 'PROTEGIDO';
  }

  return 'PROIBIDO';
}

function isWithin(root, target) {
  const rel = path.relative(root, target);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function safeJoin(root, relPosix) {
  const abs = path.resolve(root, ...relPosix.split('/'));
  if (!isWithin(root, abs)) {
    throw new Error(`Caminho inseguro detectado fora da raiz: ${relPosix}`);
  }
  return abs;
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readVersion(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, UTF8).trim();
  return /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(content) ? content : null;
}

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

function checkGitInstalled() {
  try {
    execFileSync('git', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: UTF8,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_CONFIG_NOSYSTEM: '1'
    },
    timeout: 120000
  }).trim();
}

function listAllFiles(dir, baseRel = '') {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const relPosix = toPosix(path.join(baseRel, entry.name));
    const fullPath = path.join(dir, entry.name);

    if (entry.isSymbolicLink()) continue; // Ignora symlinks por segurança

    if (entry.isDirectory()) {
      results.push(...listAllFiles(fullPath, relPosix));
    } else if (entry.isFile()) {
      results.push(relPosix);
    }
  }
  return results;
}

async function askConfirmation(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      const trimmed = answer.trim().toLowerCase();
      resolve(trimmed === 's' || trimmed === 'sim' || trimmed === 'y' || trimmed === 'yes');
    });
  });
}

function parseArgs(argv) {
  const opts = {
    mode: 'check',
    core: null,
    remote: DEFAULT_REMOTE,
    ref: DEFAULT_REF,
    project: process.cwd(),
    yes: false,
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const val = argv[++i];
      if (!val || val.startsWith('--')) throw new Error(`Valor ausente para ${arg}`);
      return val;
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
        throw new Error(`Opção desconhecida: ${arg}`);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`Comando MEF Update — Atualização Segura do MoTech Engineering Framework

Uso:
  node .opencode/scripts/mef-update.mjs [opções]

Opções:
  --check (padrão)   Modo diagnóstico: compara versões e exibe relatório sem aplicar alterações.
  --apply            Aplica atualização dos arquivos SOBRESCREVER (Core) após confirmação.
  --remote <url>     URL do repositório Git central (padrão: ${DEFAULT_REMOTE}).
  --ref <branch>     Branch ou tag do repositório central (padrão: ${DEFAULT_REF}).
  --core <dir>       Usa diretório local do núcleo MEF em vez de clonar via Git.
  --project <dir>    Raiz do projeto local (padrão: diretório atual).
  --yes, -y          Confirma aplicação automaticamente no modo --apply.
  --json             Exibe resultado formatado em JSON.
  --help, -h         Exibe esta mensagem de ajuda.
`);
}

// ---------------------------------------------------------------------------
// Análise e Execução
// ---------------------------------------------------------------------------

function analyze(opts, coreDir) {
  const project = opts.project;
  if (!fs.existsSync(project) || !fs.statSync(project).isDirectory()) {
    throw new Error(`Diretório do projeto não encontrado: ${project}`);
  }

  const localVersionFile = path.join(project, 'VERSION');
  const localVersion = readVersion(localVersionFile);
  const coreVersionFile = path.join(coreDir, 'VERSION');
  const coreVersion = readVersion(coreVersionFile);

  if (!coreVersion) {
    throw new Error(`Repositório do núcleo não contém um arquivo VERSION válido em ${coreDir}`);
  }

  const coreFiles = listAllFiles(coreDir);
  const inventory = [];

  for (const relPosix of coreFiles) {
    const category = classifyFile(relPosix);
    if (category === 'PROIBIDO') continue;

    const srcPath = safeJoin(coreDir, relPosix);
    const dstPath = safeJoin(project, relPosix);

    let dstExists = false;
    let dstIsSymlink = false;
    try {
      const st = fs.lstatSync(dstPath);
      dstIsSymlink = st.isSymbolicLink();
      dstExists = !dstIsSymlink && st.isFile();
    } catch {
      dstExists = false;
    }

    const srcHash = sha256(srcPath);
    const dstHash = dstExists ? sha256(dstPath) : null;

    let state = 'IGUAL';
    if (dstIsSymlink) state = 'BLOQUEADO_SYMLINK';
    else if (!dstExists) state = 'NOVO';
    else if (srcHash !== dstHash) state = 'MODIFICADO';

    inventory.push({
      path: relPosix,
      category, // SOBRESCREVER ou PROTEGIDO
      state    // IGUAL, NOVO, MODIFICADO, BLOQUEADO_SYMLINK
    });
  }

  const relation = localVersion ? compareVersions(localVersion, coreVersion) : null;

  return {
    project,
    coreDir,
    localVersion,
    coreVersion,
    relation,
    inventory,
    overwriteable: inventory.filter(i => i.category === 'SOBRESCREVER' && (i.state === 'NOVO' || i.state === 'MODIFICADO')),
    protectedDiffs: inventory.filter(i => i.category === 'PROTEGIDO' && i.state !== 'IGUAL')
  };
}

function printReport(report) {
  console.log('===================================================================');
  console.log('            MEF Update Utility — Relatório de Diagnóstico');
  console.log('===================================================================');
  console.log(`Projeto local     : ${report.project}`);
  console.log(`Versão local      : ${report.localVersion || 'NÃO IDENTIFICADA'}`);
  console.log(`Versão do núcleo  : ${report.coreVersion}`);
  console.log(`Status            : ${
    report.relation === null ? 'VERSÃO LOCAL INVÁLIDA' :
    report.relation < 0 ? 'ATUALIZAÇÃO DISPONÍVEL' :
    report.relation > 0 ? 'PROJETO À FRENTE DO NÚCLEO CENTRAL' : 'ATUALIZADO (VERSÃO MAIS RECENTE)'
  }`);
  console.log('-------------------------------------------------------------------');

  console.log('\n[SOBRESCREVER] Arquivos Core (Atualização Automática no --apply):');
  const overwriteItems = report.inventory.filter(i => i.category === 'SOBRESCREVER');
  if (overwriteItems.length === 0) {
    console.log('  Nenhum arquivo de núcleo encontrado.');
  } else {
    for (const item of overwriteItems) {
      if (item.state !== 'IGUAL') {
        console.log(`  - [${item.state.padEnd(10)}] ${item.path}`);
      }
    }
    const identicalCount = overwriteItems.filter(i => i.state === 'IGUAL').length;
    if (identicalCount > 0) {
      console.log(`  (${identicalCount} arquivos idênticos não listados)`);
    }
  }

  console.log('\n[PROTEGIDO] Arquivos Protegidos (Requer Revisão Manual de Diff):');
  const protectedItems = report.inventory.filter(i => i.category === 'PROTEGIDO');
  if (protectedItems.length === 0) {
    console.log('  Nenhum arquivo protegido encontrado.');
  } else {
    for (const item of protectedItems) {
      if (item.state !== 'IGUAL') {
        console.log(`  - [${item.state.padEnd(10)}] ${item.path} (Ação manual se desejado)`);
      }
    }
    const identicalCount = protectedItems.filter(i => i.state === 'IGUAL').length;
    if (identicalCount > 0) {
      console.log(`  (${identicalCount} arquivos protegidos idênticos)`);
    }
  }

  console.log('\n[PROIBIDO] Proteção Ativa:');
  console.log('  - docs/mef/PROJECT_PROFILE.md');
  console.log('  - .git/, .env*, *.key, *.pem, segredos e código-fonte do produto');
  console.log('===================================================================');
}

function applyChanges(report) {
  let appliedCount = 0;
  const appliedFiles = [];

  for (const item of report.overwriteable) {
    const src = safeJoin(report.coreDir, item.path);
    const dst = safeJoin(report.project, item.path);

    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    fs.chmodSync(dst, fs.statSync(src).mode & 0o777);

    appliedFiles.push(item.path);
    appliedCount++;
  }

  // Atualiza VERSION se o núcleo for mais recente que o local
  if (report.relation !== null && report.relation < 0) {
    const srcVer = path.join(report.coreDir, 'VERSION');
    const dstVer = path.join(report.project, 'VERSION');
    if (fs.existsSync(srcVer)) {
      fs.copyFileSync(srcVer, dstVer);
      appliedFiles.push('VERSION');
      appliedCount++;
    }
  }

  return { appliedCount, appliedFiles };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[ERRO] ${err.message}`);
    process.exitCode = 1;
    return;
  }

  if (opts.help) {
    printHelp();
    return;
  }

  // Telemetria MEF: início do processamento
  await mefEmit('developer', 'processing', 'IN_PROGRESS', 'Verificando atualizações do MEF', { riskLevel: 'R2' });

  let tmpDir = null;
  let coreDir = opts.core;

  try {
    if (!coreDir) {
      if (!checkGitInstalled()) {
        throw new Error('O utilitário Git não foi encontrado no PATH. Instale o Git para consultar o repositório remoto.');
      }

      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mef-update-'));
      try {
        git(['clone', '--depth', '1', '--branch', opts.ref, '--single-branch', opts.remote, tmpDir], process.cwd());
      } catch (cloneErr) {
        throw new Error(`Falha ao clonar o repositório central MEF (${opts.remote}): ${cloneErr.message}`);
      }
      coreDir = tmpDir;
    } else if (!fs.existsSync(coreDir) || !fs.statSync(coreDir).isDirectory()) {
      throw new Error(`Diretório do núcleo informado (--core) não existe: ${coreDir}`);
    }

    const report = analyze(opts, coreDir);

    if (opts.mode === 'check') {
      if (opts.json) {
        console.log(JSON.stringify({
          mode: 'check',
          localVersion: report.localVersion,
          coreVersion: report.coreVersion,
          status: report.relation < 0 ? 'UPDATE_AVAILABLE' : report.relation === 0 ? 'UP_TO_DATE' : 'AHEAD',
          overwriteable: report.overwriteable.map(i => ({ path: i.path, state: i.state })),
          protectedDiffs: report.protectedDiffs.map(i => ({ path: i.path, state: i.state }))
        }, null, 2));
      } else {
        printReport(report);
        console.log('\nModo --check concluído. Nenhum arquivo foi alterado.');
        console.log('Para aplicar atualizações nos arquivos Core, execute:');
        console.log('  node .opencode/scripts/mef-update.mjs --apply\n');
      }
      await mefEmit('developer', 'success', 'DONE', 'Diagnóstico de atualização MEF concluído');
      return;
    }

    if (opts.mode === 'apply') {
      const hasChangesToApply = report.overwriteable.length > 0 || (report.relation !== null && report.relation < 0);

      if (!hasChangesToApply) {
        if (!opts.json) {
          printReport(report);
          console.log('\n[OK] Projeto já está atualizado. Nenhum arquivo Core necessita de atualização.');
        } else {
          console.log(JSON.stringify({ mode: 'apply', appliedCount: 0, status: 'UP_TO_DATE' }));
        }
        await mefEmit('developer', 'success', 'DONE', 'Projeto MEF já está atualizado');
        return;
      }

      if (!opts.json) {
        printReport(report);
        if (!opts.yes) {
          const confirmed = await askConfirmation(
            `\nDeseja aplicar as alterações em ${report.overwriteable.length} arquivo(s) Core e atualizar VERSION? [s/N]: `
          );
          if (!confirmed) {
            console.log('\nOperação cancelada pelo usuário. Nenhum arquivo foi modificado.');
            await mefEmit('developer', 'waiting', 'IN_PROGRESS', 'Atualização cancelada pelo usuário');
            return;
          }
        }
      }

      const { appliedCount, appliedFiles } = applyChanges(report);

      if (opts.json) {
        console.log(JSON.stringify({
          mode: 'apply',
          appliedCount,
          appliedFiles,
          localVersion: report.coreVersion
        }, null, 2));
      } else {
        console.log(`\n[SUCESSO] ${appliedCount} arquivo(s) atualizado(s) com sucesso:`);
        for (const f of appliedFiles) {
          console.log(`  + ${f}`);
        }
        console.log('\nVerifique as alterações com `git status` e `git diff` antes de commitar.');
      }

      await mefEmit('developer', 'success', 'DONE', `Atualização MEF concluída: ${appliedCount} arquivo(s) atualizados`, { appliedCount });
    }
  } catch (err) {
    console.error(`\n[ERRO] ${err.message}`);
    await mefEmit('developer', 'error', 'IN_PROGRESS', `Falha no mef-update: ${err.message}`);
    process.exitCode = 1;
  } finally {
    if (tmpDir && fs.existsSync(tmpDir)) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {
        // Ignora erro de limpeza temporária
      }
    }
  }
}

main();
