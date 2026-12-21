# Perfil MEF — ACS MultiControl

- Produto: Painel de controle e automação para REAPER
- Estado: desenvolvimento ativo
- Linguagem/GUI/integrações: A CONFIRMAR por inspeção do repositório
- Versões de REAPER suportadas: A CONFIRMAR
- Sistemas operacionais suportados: A CONFIRMAR

## Domínios a investigar
- Comunicação com REAPER.
- Transporte, regiões, PADs e controles.
- Persistência de estado.
- Compatibilidade de versões.
- Instalação, atualização e configuração.
- Logs e diagnóstico.
- Recuperação de falhas.
- Backup e restauração de configurações.

## Regras especiais
- Priorizar confiabilidade e previsibilidade operacional.
- Não executar ações que possam interromper áudio ao vivo sem confirmação.
- Testar em projeto de laboratório antes de recomendar uso em operação real.
- Preservar configurações do usuário.
- Mudanças em arquivos de projeto e estado devem possuir estratégia de backup.
- Documentar limitações de compatibilidade.
- Não afirmar compatibilidade sem teste ou evidência.

## Primeiro marco
Inventariar módulos, dependências, versões suportadas, fluxos críticos e matriz de testes de regressão.
