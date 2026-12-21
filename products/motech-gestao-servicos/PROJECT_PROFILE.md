# Perfil MEF — MoTech Gestão de Serviços

- Produto: Aplicativo mobile de gestão de serviços
- Estado: em desenvolvimento
- Stack mobile/backend: A CONFIRMAR por inspeção
- Banco: A CONFIRMAR
- Integrações: A CONFIRMAR
- Hospedagem: A CONFIRMAR

## Domínios a investigar
- Empresas/contas e isolamento de dados.
- Usuários, papéis e permissões.
- Clientes.
- Ordens de serviço.
- Agenda.
- Financeiro.
- Notificações.
- Relatórios.
- Sincronização e operação offline, se aplicável.
- Assinaturas e cobrança, se aplicável.

## Regras especiais
- Não presumir multi-tenancy; verificar a arquitetura atual e especificar se é requisito.
- Dados de uma empresa não podem ser acessíveis por outra.
- A IA não pode executar cobranças, excluir registros ou alterar dados críticos sem confirmação autorizada.
- Estimar custos de APIs de IA e definir limites de uso antes de liberar recursos inteligentes.
- Não realizar migrações ou publicação sem aprovação.

## Primeiro marco
Inventariar arquitetura mobile/backend, modelo de dados, fluxos existentes, riscos de privacidade e prontidão comercial.
