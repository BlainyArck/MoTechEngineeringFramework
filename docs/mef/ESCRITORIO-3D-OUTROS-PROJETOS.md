# Escritório 3D — Guia de Ativação para Projetos Consumidores

Este guia explica como habilitar a telemetria do Escritório 3D do MEF em qualquer projeto, permitindo o acompanhamento visual do trabalho dos agentes em tempo real através da UI 3D.

## 1. Visão Geral
O Escritório 3D é desacoplado e funciona como um serviço global de observabilidade na sua máquina.
- **MEF Pulse e UI:** Executam uma única vez na sua estação (serviço global).
- **Projetos Consumidores:** Apenas emitem eventos via helper portável `.opencode/scripts/mef-emit.mjs`, que é incluído automaticamente na instalação padrão do MEF.
- **Segurança:** O tráfego é restrito a `127.0.0.1`. Nenhum código ou dado do projeto é enviado para serviços externos.

## 2. Passo 1: Subir o Servidor Central (Na sua Máquina)
Você deve manter o MEF Pulse e a UI rodando em uma pasta global de sua preferência (fora dos repositórios dos produtos).

1. **Clonar os pacotes do núcleo MEF:**
   Certifique-se de ter acesso aos diretórios `products/mef-pulse` e `products/mef-office-ui` do repositório MEF.

2. **Iniciar o MEF Pulse:**
   - Acesse `products/mef-pulse`.
   - Execute `npm install` (primeira vez).
   - Execute `npm start`.
   - O servidor ficará ativo em `http://127.0.0.1:3333`.

3. **Iniciar a Interface (UI 3D):**
   - Em outro terminal, acesse `products/mef-office-ui`.
   - Execute `npm install` (primeira vez).
   - Execute `npm run dev`.
   - Acesse `http://localhost:5173` no seu navegador.

## 3. Passo 2: Integrar o MEF no Projeto Alvo
Ao instalar o MEF no seu projeto (conforme `README.md`), a telemetria já estará pronta:

1. **Estrutura:** O diretório `.opencode/` e o script `.opencode/scripts/mef-emit.mjs` são copiados.
2. **Permissões (`opencode.jsonc`):** Certifique-se de incluir a regra de permissão para o emissor:
   ```json
   { "action": "shell", "resource": "node .opencode/scripts/mef-emit.mjs *", "effect": "allow" }
   ```
3. **Perfil:** Configure o `docs/mef/PROJECT_PROFILE.md` conforme as instruções da seção de instalação do MEF.

## 4. Passo 3: Acompanhar os Agentes
Com o MEF Pulse e a UI rodando:
1. Abra o navegador em `http://localhost:5173`.
2. Execute comandos do MEF no projeto alvo (ex: `/mef-start`, `/mef-spec`, `/mef-implement`).
3. **Observação:** Como o `mef-orchestrator` e os subagentes emitem telemetria automaticamente nas transições de estado, as estações de trabalho e os avatares na UI 3D refletirão o progresso do trabalho em tempo real.

## 5. Boas Práticas e Segurança
- **Fire-and-forget:** O helper `mef-emit.mjs` opera de forma assíncrona. Se o MEF Pulse estiver desligado, o helper falha silenciosamente, garantindo que o fluxo do projeto nunca seja bloqueado (RN02).
- **Proibição de Dados Sensíveis:** É estritamente proibido incluir segredos, senhas, chaves de API ou dados pessoais nos campos `currentTask` ou `metadata` da telemetria.
- **Tráfego local:** Todo o tráfego de observabilidade ocorre estritamente dentro da interface de loopback (`127.0.0.1`).

