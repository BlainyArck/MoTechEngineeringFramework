# Log de Decisão: DEC-20261225-3D-OFFICE — Telemetria e Escritório 3D para Observabilidade do MEF

- Data: 2026-12-25
- Responsável: MEF Orchestrator / Software Architect
- Contexto da decisão: necessidade de visibilidade em tempo real das atividades dos 8 agentes do MEF durante execução em projetos; hoje o acompanhamento é apenas textual/fragmentado.
- Opções avaliadas: (A) manter apenas logs textuais; (B) Escritório 3D com telemetria via MEF Pulse local SSE (escolhida); (C) integração direta a serviço externo (rejeitada por privacidade).
- Decisão tomada: adotar arquitetura de 3 camadas (Runtime MEF -> MEF Pulse local SSE em 127.0.0.1 -> Frontend Web 3D Three.js/R3F), emissão fire-and-forget, tráfego estritamente local, sem simulação de estados (RN02).
- Justificativa técnica: baixo overhead e não bloqueante, latência < 500ms, isolamento de dados, rastreabilidade e gatekeeping visual R3/R4.
- Risco associado: R2 (nova infraestrutura de observabilidade; sem impacto na lógica de produção; payload sem segredos).
- Aprovação: APROVADO pelo Responsável do Produto em 2026-12-25