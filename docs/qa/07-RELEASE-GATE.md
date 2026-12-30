# 07 — MEF Release Gate

## 1. Objetivo

Impedir que alterações não verificadas ou inseguras avancem para implantação.

## 2. Pipeline recomendado

1. Inspeção de alterações e validação de escopo.
2. Instalação reproduzível de dependências.
3. Lint e análise estática, se existentes.
4. Verificação de tipos, se aplicável.
5. Testes unitários.
6. Testes de contrato e integração.
7. Testes de segurança aplicáveis.
8. Testes de regressão.
9. Build.
10. Homologação e smoke tests.
11. Aprovação humana para mudanças críticas.
12. Implantação gradual e verificação pós-deploy, se suportadas.

A ordem e os comandos reais devem ser derivados dos scripts e ferramentas existentes no repositório. Não criar scripts npm ou pipelines fictícios.

## 3. Bloqueadores

Bloquear release quando houver:
- Falha em teste crítico de autorização.
- Falha de integridade de comando.
- Segredo exposto.
- Vulnerabilidade crítica sem mitigação aprovada.
- Migração destrutiva sem plano e backup verificado.
- Regressão crítica.
- Configuração incompatível.
- Evidência obrigatória ausente.
- Teste obrigatório ignorado ou não executado.

## 4. Resultados possíveis

- `PASS`: todos os controles obrigatórios passaram.
- `FAIL`: um ou mais bloqueadores falharam.
- `INCONCLUSIVE`: ambiente, dependência ou evidência insuficiente.
- `WAIVED`: exceção formal, temporária, com risco, responsável, aprovação e vencimento.

`INCONCLUSIVE` não equivale a `PASS`. Exceções não podem ser usadas para contornar falhas críticas de segurança sem aprovação explícita e avaliação documentada.

## 5. Evidências por release

Guardar:
- Commit e versão.
- Ambiente e dependências.
- Testes executados e não executados.
- Resultado por caso.
- Relatórios de cobertura.
- Logs sanitizados.
- Aprovações e exceções.
- Resultado do build e smoke tests.

## 6. Implantação e rollback

Usar estratégia gradual quando suportada. Definir health checks, sinais de abortar e responsável pela decisão. Rollback de código não desfaz necessariamente alterações de banco ou efeitos externos; documentar migrações compatíveis e procedimentos de compensação.

## 7. Contexto da aplicação de referência

O relatório da Escola de Intercessão registra comandos `npm test`, `npm run type-check` e build de produção aprovados no encerramento, além de 22 testes unitários e de integração. Esses comandos podem ser mantidos no pipeline da aplicação enquanto forem válidos, mas não devem ser assumidos como comandos do repositório MEF.
