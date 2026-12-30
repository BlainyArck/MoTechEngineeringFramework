# FEATURE-SPEC: Implementação da Suíte de Testes Automáticos do Framework (Gap G1)

## 1. Contexto Observado
Atualmente, o MEF possui uma definição de testes (`mef-test.md`) com uma matriz de 10 casos (T-001 a T-010), porém não há infraestrutura de execução. A auditoria (Gap G1 em `docs/mef/COMPARACAO-AUDITORIA-QA-20261229.md`) identifica isso como um gap crítico de integridade do framework.

## 2. Problema e Objetivo
**Problema:** A conformidade do núcleo do MEF é verificada manualmente, gerando risco de derivação em relação aos padrões de engenharia.
**Objetivo:** Implementar um script de teste automatizado (`mef-test-engine`) que execute a matriz T-001 a T-010 e gere um relatório de integridade padronizado, garantindo a governança do framework.

## 3. Atores e Permissões
- **QA Engineer:** Responsável pela execução e análise.
- **Framework Core:** Acesso de leitura (necessário para validações T-001 a T-010).

## 4. Requisitos Funcionais
1. **Engine de Testes:** Um script (ex: `scripts/test-engine.mjs`) que valide cada ID da matriz T-001 a T-010.
2. **Saída Automatizada:** Geração automática do relatório `reports/qa/framework-tests/YYYY-MM-DD_report.md` seguindo o template `templates/QA-REPORT.md`.
3. **Validação de Schema:** O script deve validar a sintaxe JSONC/JSON dos arquivos críticos listados.
4. **Resumo:** Exibição de um resumo do status (PASSOU/FALHOU) no terminal ao final da execução.

## 5. Requisitos Não Funcionais
- **Privacidade:** O script deve sanitizar caminhos e dados sensíveis em logs/reports.
- **Integridade:** O script não deve realizar escritas destrutivas no repositório.
- **Portabilidade:** Deve ser executável via `node` (ambiente padrão).

## 6. Regras de Negócio
- Caso o resultado de qualquer teste seja `FALHOU`, o relatório deve marcar a conformidade como `REPROVAR`.
- Se um teste for `N.A.` (ex: ausência de suporte do OpenCode), ele não deve invalidar a execução, mas deve ser registrado.
- A telemetria MEF Pulse deve registrar o início e fim da execução como `TESTING`.

## 7. Fluxos e Exceções
- **Fluxo Principal:** 
    1. Agente inicia o comando.
    2. Engine percorre T-001 a T-010.
    3. Engine valida arquivos/schemas (Node.js `fs` e `JSON.parse`).
    4. Engine consolida resultados no template.
    5. Engine salva relatório em `reports/qa/framework-tests/`.
- **Exceção:** Se um arquivo critico não for encontrado, marcar `FALHOU` e interromper a validação parcial.

## 8. Critérios de Aceitação (Dado/Quando/Então)
- **Dado** o ambiente MEF configurado, **quando** o comando de teste for invocado, **então** um relatório de QA deve ser gerado no diretório especificado.
- **Dado** o relatório gerado, **quando** houver qualquer falha nos testes T-001 a T-010, **então** a recomendação do relatório deve ser `REPROVAR`.
- **Dado** o relatório gerado, **quando** todos os testes passarem, **então** o estado de integridade do núcleo deve ser considerado `APROVADO`.

## 9. Perguntas/Suposições
- **Suposição:** O ambiente de desenvolvimento possui Node.js instalado (padrão MEF).
- **Pergunta:** O script deve ser disparado via CLI (ex: `node .opencode/scripts/mef-test.mjs`) ou via integração direta no OpenCode CLI? (Proposto: CLI via `mef-test`).

## 10. Risco Preliminar
- **Risco:** R3 (Autenticação/Integridade). A falha na validação pode permitir ambientes desconfigurados em produção.
- **Mitigação:** Executar teste antes de toda nova fase de implementação e incluir o resultado no `engineering-plan` do produto.

## Estrutura de Diretórios
- `scripts/qa/test-engine.mjs` (Lógica de execução)
- `reports/qa/framework-tests/` (Armazenamento de evidências/histórico)
