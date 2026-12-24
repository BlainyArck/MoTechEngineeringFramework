# Perfil MEF — Escola de Intercessão Adonai Tzvaot

- Produto: Plataforma de cursos da Escola de Intercessão Adonai Tzvaot
- Estado informado: Concluído e Homologado para Operação
- Prioridade: Manutenção evolutiva e governança
- Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS 4
- Banco: Firebase/Firestore
- Hospedagem: Firebase App Hosting
- Comandos de build/test: `npm run build`, `npm test`, `npm run type-check`
- Gateways de Pagamento: Stripe, PicPay, PayPal, PagBank

## Domínios que exigem validação
- Usuários, papéis e permissões (RBAC com Firebase Custom Claims).
- Escolas/turmas/cursos/módulos/aulas.
- Matrículas, acesso ao conteúdo e progresso do aluno.
- Área administrativa (suporte e admin).
- Proteção de materiais e dados dos alunos (LGPD).
- Backup e recuperação (rotinas automáticas).

## Regras especiais
- Não alterar conteúdo doutrinário sem orientação humana.
- Respostas de IA sobre o material da Escola devem apontar fontes autorizadas e reconhecer ausência de evidência.
- Proteger dados de alunos e credenciais.
- Não realizar migrações ou publicação sem aprovação.

## Ciclo de Governança
Manter conformidade com o MEF, utilizando `templates/DECISION-LOG.md` para novas decisões e `templates/ADR.md` para mudanças arquiteturais.
