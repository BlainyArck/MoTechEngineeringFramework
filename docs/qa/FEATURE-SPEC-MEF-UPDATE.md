# Especificação Técnica: Comando `mef-update`

## 1. Contexto
O MoTech Engineering Framework (MEF) é distribuído como um núcleo central e implementado de forma independente em vários produtos. Atualmente, a atualização dos ativos do framework exige intervenção manual, seguindo um guia de instalação. O comando `mef-update` visa automatizar a verificação e sincronização destes ativos, mantendo a integridade e segurança do ambiente de desenvolvimento.

## 2. Problema e Objetivo
**Problema:** A atualização manual do framework é propensa a erros, demorada e desencoraja a adoção de melhorias contínuas.
**Objetivo:** Prover um comando CLI (`mef-update`) que permita verificar a existência de novas versões do núcleo MEF e aplicar atualizações de ativos de forma segura, preservando configurações específicas do produto consumidor.

## 3. Atores e Permissões
- **Desenvolvedor:** Usuário humano que executa o comando.
- **`mef-orchestrator` / `mef-update.mjs`:** Script responsável pela execução. Requer permissão de leitura de arquivos do framework e escrita seletiva nos ativos do projeto (respeitando allowlist).

## 4. Requisitos Funcionais
1. **Verificação de Versão:** Comparar a versão local (`VERSION`) com a versão disponível no repositório remoto (GitHub).
2. **Modos de Operação:**
   - `--check`: (padrão) Verifica e reporta divergências, sem alterar arquivos.
   - `--apply`: Aplica atualizações permitidas, com solicitação de confirmação (padrão interativo, `--yes` para não interativo).
3. **Seletividade:** Atualizar estritamente os arquivos da allowlist (`.opencode`, `standards`, `templates`, `AGENTS.md`, `VERSION`).
4. **Preservação:** Garantir que arquivos sensíveis ou específicos do produto (ex: `PROJECT_PROFILE.md`, `opencode.jsonc`, `.env`) não sejam sobrescritos.
5. **Relatórios:** Saída legível e opção para saída estruturada (`--json`).

## 5. Requisitos Não Funcionais
- **Segurança:** O script não deve ter acesso a segredos ou arquivos protegidos. Deve ser executável com restrição de permissão do OpenCode.
- **Rastreabilidade:** Deve ser possível auditar as mudanças aplicadas via `git status` antes de um commit.
- **Disponibilidade:** Deve lidar com falhas de rede de forma graciosa.

## 6. Regras de Negócio
- A atualização do `VERSION` só deve ocorrer se a versão remota for estritamente superior.
- Mudanças locais não commitadas no projeto devem ser sinalizadas antes da aplicação da atualização.
- Arquivos de configuração que divergem do núcleo devem ser listados para revisão manual.

## 7. Critérios de Aceitação (Dado/Quando/Então)

**Cenário 1: Verificação de atualização**
- Dado que existe uma nova versão no GitHub
- Quando o usuário executa `mef-update --check`
- Então o comando exibe as diferenças e o resumo do que seria alterado

**Cenário 2: Aplicação segura**
- Dado que existem mudanças permitidas
- Quando o usuário executa `mef-update --apply` e confirma
- Então os ativos são sobrescritos e o `VERSION` é atualizado

**Cenário 3: Proteção de arquivos críticos**
- Dado que `opencode.jsonc` foi modificado localmente
- Quando o usuário executa a atualização
- Então o comando preserva `opencode.jsonc` e alerta sobre a necessidade de merge manual

## 8. Riscos Preliminares (Matriz MEF)
- **Nível R2:** Modificação de ativos do framework. O controle é feito via allowlist e presenvação de arquivos protegidos.
- **Mitigação:** Recomendação de backup/commit antes da execução. Rollback manual via controle de versão (Git).

## 9. Perguntas e Suposições
- *Suposição:* O ambiente possui o cliente `git` instalado e configurado com acesso ao repositório MEF.
- *Pergunta:* Devemos implementar um mecanismo de backup automático (ex: criar um commit de snapshot)? (Atualmente, conta-se com a responsabilidade do usuário em commitar antes).

## 10. Telemetria
O fluxo de execução deve utilizar o script `.opencode/scripts/mef-emit.mjs` para reportar o início e o resultado da operação, observando as diretrizes do Escritório 3D.
