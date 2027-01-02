# Especificação: Comando /mef-update

## 1. Contexto e Objetivo
O comando `/mef-update` visa automatizar a atualização do MoTech Engineering Framework (MEF) nos projetos que o utilizam, garantindo que as ferramentas, padrões e scripts de automação estejam alinhados com o repositório central.

## 2. Comando e Interface
*   **Comando:** `/mef-update`
*   **Implementação:** Script Node.js em `.opencode/scripts/mef-update.mjs`.
*   **Argumentos:**
    *   `--check`: Modo diagnóstico (padrão). Lista alterações sem aplicar.
    *   `--apply`: Executa a atualização após confirmação humana.

## 3. Lógica de Atualização
O script deve utilizar o repositório: `https://github.com/BlainyArck/MoTechEngineeringFramework.git`, branch `main`.

### 3.1. Classificação de Arquivos (Política de Segurança)
*   **SOBRESCREVER (Core - Automático):**
    *   `.opencode/agents/*`
    *   `.opencode/commands/*`
    *   `.opencode/scripts/*`
    *   `.opencode/schemas/*`
*   **PROTEGIDO (Manual - Reportar Diff):**
    *   `AGENTS.md`
    *   `opencode.jsonc`
    *   `standards/*`
    *   `templates/*`
    *   `VERSION`
*   **PROIBIDO (Ignorar):**
    *   `docs/mef/PROJECT_PROFILE.md`
    *   Arquivos fora do escopo do framework
    *   `.git/`
    *   `.env*`

## 4. Fluxo de Execução
1.  Verificar dependências (`git` no PATH).
2.  Clonar repositório remoto para pasta temporária (`git clone --depth 1`).
3.  Comparar `VERSION` local e remota.
4.  Gerar relatório de diferenças: novos, alterados e inalterados.
5.  Se `--apply`:
    *   Solicitar confirmação explícita.
    *   Aplicar alterações seguindo as regras de proteção.
6.  Limpeza da pasta temporária.

## 5. Critérios de Aceitação
- [ ] Exibir versão local e remota ao usuário.
- [ ] Relatório claro das ações (o que será sobrescrito, o que precisa de revisão manual).
- [ ] Falhar graciosamente se `git` não estiver presente ou rede inacessível.
- [ ] Garantir limpeza de arquivos temporários ao final.
- [ ] Bloquear `--apply` sem confirmação humana.
- [ ] Nenhum arquivo listado como PROIBIDO deve ser alterado.

## 6. Riscos Preliminares
*   **Conflitos em arquivos protegidos:** O usuário pode perder customizações se sobrescrever arquivos protegidos sem revisar o diff gerado.
*   **Estado inconsistente:** Interrupção durante a cópia dos arquivos Core.
