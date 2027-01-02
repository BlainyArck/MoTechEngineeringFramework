# Instalação em macOS/Linux

Use o mesmo procedimento de instalação local descrito em `INSTALL-WINDOWS.md`.

A configuração local do OpenCode fica no projeto:
- `opencode.jsonc`
- `AGENTS.md`
- `.opencode/agents/`
- `.opencode/commands/`

A configuração global do OpenCode é normalmente mantida em `~/.config/opencode/`, mas confirme o caminho da versão instalada.

Não substitua configurações existentes. Faça merge e preserve provedores, modelos, MCPs, plugins e comandos atuais.

## Atualização do MEF em projetos já instalados

Após a instalação inicial, use o comando `/mef-update` para sincronizar o framework com o núcleo central sem sobrescrever configurações locais:

1. Faça commit ou backup do estado atual do projeto.
2. Execute `/mef-update --check` para verificar a versão remota e listar as diferenças.
3. Revise o relatório e, se desejar, execute `/mef-update --apply` (solicita confirmação antes de gravar).
4. Revise `git status` e `git diff`; faça merge manual de `AGENTS.md`, `opencode.jsonc`, `standards/*` e `templates/*` quando houver divergência.

O script não altera `docs/mef/PROJECT_PROFILE.md`, `.env*`, segredos nem código do produto. Consulte `docs/mef/MEF-UPDATE-GUIDE.md` para detalhes e opções adicionais.