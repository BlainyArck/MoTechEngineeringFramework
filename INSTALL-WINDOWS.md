# Instalação no Windows

## Recomendação: projeto-piloto

1. Feche sessões do OpenCode abertas no projeto.
2. Faça commit ou backup do projeto atual.
3. Extraia o pacote MEF em uma pasta local.
4. Copie a pasta `.opencode` do pacote para a raiz do projeto-piloto.
   - Se o projeto já possuir `.opencode`, mescle as pastas; não apague agentes ou comandos existentes.
5. Copie `AGENTS.md` para a raiz somente se não existir.
   - Se já existir, mescle as regras relevantes manualmente.
6. Copie o perfil do produto para `docs/mef/PROJECT_PROFILE.md`.
   - Exemplo Escola: `products/escola-adonai-tzvaot/PROJECT_PROFILE.md`.
7. Mescle `opencode.jsonc` com a configuração existente.
   - Não substitua o arquivo de configuração inteiro.
   - Preserve modelo, provedor, MCPs, plugins e demais opções existentes.
   - Se já houver `instructions`, acrescente os caminhos MEF sem duplicar.
   - Se já houver `permissions`, revise a ordem: no OpenCode a última regra correspondente prevalece.
   - Se já houver `default_agent`, avalie se deseja selecionar `mef-orchestrator`.
8. Abra o terminal na raiz do projeto e inicie o OpenCode como de costume.
9. Confira se os agentes estão disponíveis e teste `/mef-start ...`.

## Caminhos globais

A documentação oficial do OpenCode descreve configurações globais em `~/.config/opencode/`. No Windows, confirme o caminho efetivamente utilizado pela sua instalação antes de copiar arquivos globais. Para a primeira implantação, prefira configuração local no projeto.

## Teste inicial seguro

Execute `/mef-start "diagnóstico somente leitura do projeto"`.

Não comece com `/mef-implement`. Primeiro confirme que o OpenCode reconhece os perfis, as instruções e as permissões.

## Reversão

- Feche o OpenCode.
- Reverta apenas os arquivos MEF adicionados, preservando arquivos preexistentes.
- Restaure o arquivo de configuração a partir do backup/commit.
- Reabra o projeto e confira a configuração.

## Atualização do MEF em projetos já instalados

Após a instalação inicial, use o comando `/mef-update` para sincronizar o framework com o núcleo central sem sobrescrever configurações locais:

1. Faça commit ou backup do estado atual do projeto.
2. Execute `/mef-update --check` para verificar a versão remota e listar as diferenças.
3. Revise o relatório e, se desejar, execute `/mef-update --apply` (solicita confirmação antes de gravar).
4. Revise `git status` e `git diff`; faça merge manual de `AGENTS.md`, `opencode.jsonc`, `standards/*` e `templates/*` quando houver divergência.

O script não altera `docs/mef/PROJECT_PROFILE.md`, `.env*`, segredos nem código do produto. Consulte `docs/mef/MEF-UPDATE-GUIDE.md` para detalhes e opções adicionais.