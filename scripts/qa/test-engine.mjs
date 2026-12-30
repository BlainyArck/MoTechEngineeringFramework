import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

/**
 * MEF Test Engine - Suíte de Integridade do Núcleo
 * Versão: 1.0.0
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../../');

// Configurações
const REPORT_DIR = path.join(ROOT_DIR, 'reports/qa/framework-tests');
const TEMPLATE_PATH = path.join(ROOT_DIR, 'templates/QA-REPORT.md');
const EMIT_SCRIPT = path.join(ROOT_DIR, '.opencode/scripts/mef-emit.mjs');

// Utilitários
const sanitizePath = (p) => path.relative(ROOT_DIR, p).replace(/\\/g, '/');

const readFileSyncSafe = (p) => {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch (err) {
    return null;
  }
};

const parseJSONC = (content) => {
  if (!content) return null;
  const clean = content.replace(/^\uFEFF/, '');
  // State machine or regex that doesn't strip comments inside quotes
  let insideString = false;
  let result = '';
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];
    if (insideString) {
      result += char;
      if (char === '\\') {
        result += next || '';
        i++;
      } else if (char === '"') {
        insideString = false;
      }
    } else {
      if (char === '"') {
        insideString = true;
        result += char;
      } else if (char === '/' && next === '/') {
        // Skip single line comment
        while (i < clean.length && clean[i] !== '\n' && clean[i] !== '\r') {
          i++;
        }
        if (i < clean.length) result += clean[i]; // keep newline
      } else if (char === '/' && next === '*') {
        // Skip block comment
        i += 2;
        while (i < clean.length && !(clean[i] === '*' && clean[i + 1] === '/')) {
          i++;
        }
        i++; // skip closing /
      } else {
        result += char;
      }
    }
  }
  try {
    return JSON.parse(result);
  } catch (err) {
    return null;
  }
};

const mefEmit = (state, task = 'T-001-T-010', metadata = { riskLevel: 'R3' }) => {
  // Fire-and-forget usando spawn
  const child = spawn('node', [EMIT_SCRIPT, 'qa-engineer', state, 'TESTING', task, JSON.stringify(metadata)], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  child.unref();
};

// Engine de Testes
async function runTests() {
  const startTime = Date.now();
  const results = [];
  const reportDate = new Date().toISOString().split('T')[0];
  
  console.log(`\n[MEF QA ENGINE] Iniciando validação do núcleo...`);
  mefEmit('processing');

  // --- T-001: VERSION consistência ---
  {
    const start = Date.now();
    const version = readFileSyncSafe(path.join(ROOT_DIR, 'VERSION'))?.trim();
    const readme = readFileSyncSafe(path.join(ROOT_DIR, 'README.md'));
    const changelog = readFileSyncSafe(path.join(ROOT_DIR, 'CHANGELOG.md'));
    
    let status = "FALHOU";
    let evidence = "VERSION não encontrado";

    if (version) {
      const inReadme = readme?.includes(version);
      const inChangelog = changelog?.includes(version);
      
      if (inReadme && inChangelog) {
        status = "PASSOU";
        evidence = `Versão ${version} encontrada no README e CHANGELOG.`;
      } else {
        evidence = `Versão ${version} inconsistente: README (${inReadme}), CHANGELOG (${inChangelog})`;
      }
    }
    results.push({ id: "T-001", name: "VERSION Check", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-002: opencode.jsonc sintaxe e default_agent ---
  let opencodeConfig = null;
  {
    const start = Date.now();
    const content = readFileSyncSafe(path.join(ROOT_DIR, 'opencode.jsonc'));
    opencodeConfig = parseJSONC(content);
    
    let status = "FALHOU";
    let evidence = "opencode.jsonc inválido ou ausente";

    if (opencodeConfig) {
      const hasDefaultAgent = opencodeConfig.default_agent && opencodeConfig.agents && opencodeConfig.agents[opencodeConfig.default_agent];
      if (hasDefaultAgent) {
        status = "PASSOU";
        evidence = `JSONC válido e default_agent '${opencodeConfig.default_agent}' mapeado.`;
      } else {
        evidence = `JSONC válido, mas default_agent '${opencodeConfig.default_agent}' não mapeado em 'agents'.`;
      }
    }
    results.push({ id: "T-002", name: "opencode.jsonc Integrity", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-003: instructions em opencode.jsonc ---
  {
    const start = Date.now();
    let status = "FALHOU";
    let evidence = "Configuração opencode.jsonc não carregada";

    if (opencodeConfig) {
      const instructions = opencodeConfig.instructions || [];
      const missing = [];
      const empty = [];
      
      for (const instrPath of instructions) {
        const fullPath = path.join(ROOT_DIR, instrPath);
        if (!fs.existsSync(fullPath)) {
          missing.push(instrPath);
        } else if (fs.statSync(fullPath).size === 0) {
          empty.push(instrPath);
        }
      }

      if (missing.length === 0 && empty.length === 0 && instructions.length > 0) {
        status = "PASSOU";
        evidence = `${instructions.length} instruções verificadas e presentes.`;
      } else {
        evidence = `Falhas: Ausentes [${missing.join(', ')}], Vazios [${empty.join(', ')}]`;
      }
    }
    results.push({ id: "T-003", name: "Instructions Presence", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-004: Agentes obrigatórios ---
  {
    const start = Date.now();
    const requiredAgents = [
      'mef-orchestrator', 'product-analyst', 'software-architect', 
      'engineering-planner', 'developer', 'qa-engineer', 
      'security-auditor', 'technical-reviewer'
    ];
    const missing = [];
    
    for (const agent of requiredAgents) {
      const agentPath = path.join(ROOT_DIR, `.opencode/agents/${agent}.md`);
      if (!fs.existsSync(agentPath) || fs.statSync(agentPath).size === 0) {
        missing.push(agent);
      }
    }

    const status = missing.length === 0 ? "PASSOU" : "FALHOU";
    const evidence = status === "PASSOU" ? "Todos os 8 agentes obrigatórios presentes." : `Agentes ausentes/vazios: ${missing.join(', ')}`;
    results.push({ id: "T-004", name: "Agents Availability", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-005: Comandos obrigatórios ---
  {
    const start = Date.now();
    // Lista de comandos baseada na especificação (12 comandos)
    const requiredCommands = [
      'mef-architecture', 'mef-audit-maturity', 'mef-audit', 'mef-evolution-plan',
      'mef-implement', 'mef-plan', 'mef-qa', 'mef-release', 'mef-review',
      'mef-spec', 'mef-start', 'mef-test'
    ];
    const missing = [];
    const invalidFM = [];

    for (const cmd of requiredCommands) {
      const cmdPath = path.join(ROOT_DIR, `.opencode/commands/${cmd}.md`);
      if (!fs.existsSync(cmdPath)) {
        missing.push(cmd);
      } else {
        const content = fs.readFileSync(cmdPath, 'utf8');
        if (!content.startsWith('---') || content.split('---').length < 3) {
          invalidFM.push(cmd);
        }
      }
    }

    const status = (missing.length === 0 && invalidFM.length === 0) ? "PASSOU" : "FALHOU";
    let evidence = status === "PASSOU" ? "Todos os 12 comandos com frontmatter válido." : "";
    if (missing.length > 0) evidence += `Ausentes: ${missing.join(', ')}. `;
    if (invalidFM.length > 0) evidence += `Frontmatter inválido: ${invalidFM.join(', ')}.`;
    
    results.push({ id: "T-005", name: "Commands Integrity", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-006: Templates ---
  {
    const start = Date.now();
    const requiredTemplates = [
      'FEATURE-SPEC.md', 'ADR.md', 'TASK.md', 'QA-REPORT.md', 
      'RELEASE-CHECKLIST.md', 'DECISION-LOG.md'
    ];
    const missing = [];
    for (const tpl of requiredTemplates) {
      if (!fs.existsSync(path.join(ROOT_DIR, 'templates', tpl))) missing.push(tpl);
    }
    const status = missing.length === 0 ? "PASSOU" : "FALHOU";
    const evidence = status === "PASSOU" ? "6 templates padrão encontrados." : `Templates ausentes: ${missing.join(', ')}`;
    results.push({ id: "T-006", name: "Templates Presence", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-007: Standards ---
  {
    const start = Date.now();
    const requiredStandards = [
      'ENGINEERING-POLICY.md', 'DEFINITION-OF-DONE.md', 'RISK-MATRIX.md', 
      'QA-POLICY.md', 'SECURITY-POLICY.md', 'BACKUP-RECOVERY-POLICY.md', 
      'TELEMETRY-SCHEMA.json'
    ];
    const missing = [];
    for (const std of requiredStandards) {
      const p = path.join(ROOT_DIR, 'standards', std);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) missing.push(std);
    }
    const status = missing.length === 0 ? "PASSOU" : "FALHOU";
    const evidence = status === "PASSOU" ? "7 standards obrigatórios encontrados." : `Standards ausentes/vazios: ${missing.join(', ')}`;
    results.push({ id: "T-007", name: "Standards Presence", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-008: ADR Baseline ---
  {
    const start = Date.now();
    const requiredADRs = ['ADR-001', 'ADR-002', 'ADR-003', 'ADR-004'];
    const adrFiles = fs.readdirSync(path.join(ROOT_DIR, 'docs/adr')).filter(f => f.endsWith('.md'));
    const missing = requiredADRs.filter(req => !adrFiles.some(f => f.startsWith(req)));
    
    const status = missing.length === 0 ? "PASSOU" : "FALHOU";
    const evidence = status === "PASSOU" ? `ADRs baseline encontrados (${requiredADRs.join(', ')}).` : `ADRs ausentes: ${missing.join(', ')}`;
    results.push({ id: "T-008", name: "ADR Baseline Check", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-009: Telemetry Schema Validation ---
  {
    const start = Date.now();
    const schemaContent = readFileSyncSafe(path.join(ROOT_DIR, 'standards/TELEMETRY-SCHEMA.json'));
    const schema = schemaContent ? JSON.parse(schemaContent) : null;
    
    let status = "FALHOU";
    let evidence = "Schema ausente ou inválido";

    if (schema) {
      const reqFields = ["eventId", "timestamp", "agentId", "state", "workflowStage"];
      const hasAllFields = reqFields.every(f => schema.required && schema.required.includes(f));
      
      if (hasAllFields) {
        status = "PASSOU";
        evidence = "TELEMETRY-SCHEMA.json possui campos obrigatórios.";
      } else {
        evidence = `Campos obrigatórios ausentes no schema. Encontrado: ${schema.required?.join(', ')}`;
      }
    }
    results.push({ id: "T-009", name: "Telemetry Schema Integrity", status, evidence, durationMs: Date.now() - start });
  }

  // --- T-010: Deny-by-Default Check ---
  {
    const start = Date.now();
    let status = "FALHOU";
    let evidence = "Configuração opencode.jsonc não carregada";

    if (opencodeConfig) {
      const perms = opencodeConfig.permissions || [];
      const denyResources = perms.filter(p => p.effect === "deny").map(p => p.resource);
      const hasEnv = denyResources.some(r => r.includes('.env'));
      const hasKey = denyResources.some(r => r.includes('.key'));
      const hasMigrations = denyResources.some(r => r.includes('migrations'));
      const hasFallbackAsk = perms.some(p => p.resource === "*" && p.effect === "ask" && p.action === "shell");

      if (hasEnv && hasKey && hasMigrations && hasFallbackAsk) {
        status = "PASSOU";
        evidence = "Políticas Deny e fallback 'ask' presentes.";
      } else {
        evidence = `Faltando políticas: .env(${hasEnv}), .key(${hasKey}), migrations(${hasMigrations}), fallback(${hasFallbackAsk})`;
      }
    }
    results.push({ id: "T-010", name: "Permission Hardening", status, evidence, durationMs: Date.now() - start });
  }

  // --- Consolidação ---
  const failed = results.filter(r => r.status === "FALHOU").length;
  const recommendation = failed === 0 ? "APROVAR" : "REPROVAR";
  const versionAudited = readFileSyncSafe(path.join(ROOT_DIR, 'VERSION'))?.trim() || "N/A";

  // --- Geração do Relatório ---
  let reportMarkdown = readFileSyncSafe(TEMPLATE_PATH) || "# Relatório de QA\n";
  
  // Substituições no cabeçalho
  reportMarkdown = reportMarkdown.replace(/- Tarefa\/versão:.*/, `- Tarefa/versão: Gap G1 - Core Framework Integrity / v${versionAudited}`);
  reportMarkdown = reportMarkdown.replace(/- Ambiente:.*/, `- Ambiente: Node.js ${process.version} em ${process.platform}`);
  reportMarkdown = reportMarkdown.replace(/- Data:.*/, `- Data: ${reportDate}`);
  reportMarkdown = reportMarkdown.replace(/- Responsável:.*/, `- Responsável: qa-engineer via test-engine.mjs`);

  // Escopo
  reportMarkdown = reportMarkdown.replace(/## Escopo testado.*/, `## Escopo testado\nMatriz de integridade do núcleo MEF (T-001 a T-010).`);
  
  // Tabela de Resultados
  const tableRows = results.map(r => `| ${r.id} - ${r.name} | ${r.status} | ${r.evidence} |`).join('\n');
  reportMarkdown = reportMarkdown.replace(/\| Teste \| Resultado \| Evidência \|[\s\S]*?\|.*\|.*\|.*\|/, `| Teste | Resultado | Evidência |\n|---|---|---|\n${tableRows}`);

  // Recomendação
  reportMarkdown = reportMarkdown.replace(/## Recomendação:.*/, `## Recomendação: **${recommendation}**`);

  // Adição de metadados de execução
  reportMarkdown += `\n\n---
*Gerado automaticamente pelo MEF Test Engine.*
*Total: ${results.length} | Passou: ${results.length - failed} | Falhou: ${failed}*
`;

  // Escrita do arquivo
  if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });
  const reportFile = path.join(REPORT_DIR, `${reportDate}_report.md`);
  fs.writeFileSync(reportFile, reportMarkdown);

  // Saída Terminal
  console.log(`\n--- RESUMO DA EXECUÇÃO ---`);
  results.forEach(r => {
    const icon = r.status === "PASSOU" ? "✅" : "❌";
    console.log(`${icon} ${r.id}: ${r.status} - ${r.name}`);
  });
  console.log(`\nRecomendação: ${recommendation}`);
  console.log(`Relatório salvo em: ${sanitizePath(reportFile)}`);
  
  mefEmit(failed === 0 ? 'success' : 'error');
}

runTests().catch(err => {
  console.error("Erro fatal na Test Engine:", err);
  mefEmit('error');
  process.exit(1);
});
