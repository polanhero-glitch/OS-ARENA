# OS ARENA

**Aplicativo de Ordens de Serviço da equipe de manutenção.**  
**Versão do plano:** 2.0  
**Última atualização:** 18/12/2026  
**Estado:** Etapas 0–5 aprovadas; preparação técnica local/pré-piloto da Etapa 6 concluída em 18/12/2026 e aguardando revisão.

> Este repositório é a fonte de verdade do projeto. Leia primeiro `CLAUDE.md` e `docs/16-estado-atual.md`. Não dependa do histórico do chat para reconstruir decisões.

## Objetivo

Criar uma PWA instalável, simples e profissional para uma equipe de manutenção com 2 gestores e 6 funcionários. A V1 cobre abertura, distribuição, execução, conclusão e consulta dos históricos de OS.

## Decisões confirmadas

1. Somente gestores abrem e distribuem OS por setor.
2. Cada funcionário pertence a exatamente um setor.
3. Funcionários consultam e executam OS do próprio setor.
4. Gestores podem consultar e executar OS de qualquer setor.
5. Não há validação obrigatória do gestor após a conclusão.
6. Há histórico geral e histórico individual por funcionário.
7. A V1 é uma PWA, não um aplicativo nativo.
8. O foco é exclusivamente OS; módulos maiores ficam para o futuro ou outros aplicativos.
9. Desenvolvimento por etapas, com revisão e aprovação explícita.
10. Economia de tokens é requisito de processo: sessões separadas, leitura seletiva e relatórios objetivos.

## Stack

- Frontend: React 19, TypeScript, Vite 8, React Router 8.
- Backend: Supabase Auth e PostgreSQL local já configurados na Etapa 3.
- PWA: Web App Manifest e Service Worker.

A Etapa 2 criou o protótipo visual. A Etapa 3 adicionou autenticação real e permissões de perfis/setores. A Etapa 4 conectou o núcleo administrativo das ordens de serviço ao Supabase.

## Executar localmente

Consulte `docs/18-auth-local.md` para o ambiente Supabase local. Com as variáveis locais configuradas:

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # exige Supabase local (npx supabase start)
```

O lint oficial é **oxlint**. Não usar o protótipo como sistema operacional real até a conclusão e aprovação das etapas restantes.

## Documentação

- `CLAUDE.md`: instruções permanentes.
- `docs/16-estado-atual.md`: estado e handoff atual.
- `docs/10-roadmap.md`: etapas e critérios de aceite.
- `docs/15-economia-de-tokens.md`: processo econômico.
- `prompts/`: instruções por etapa.

## Próximo passo

Etapas 0–5: aprovadas. A Etapa 5 foi publicada na `main` pelo commit `c86405b6b85274d4e00fd69408fb4ce1bf074dcd`. Por decisão D-017, checklist/formulário/registro de segurança não fazem parte da V1 e P-09 foi resolvida como não aplicável. A preparação técnica local da Etapa 6 foi concluída e aguarda revisão; testes em aparelhos reais (P-13), infraestrutura (P-14) e piloto seguem pendentes. Piloto, produção e deploy continuam sem autorização.

## Privacidade

O repositório permanece público por decisão do proprietário (decisão tomada; não é pendência). Essa decisão não autoriza publicar dados sensíveis: nunca incluir nomes reais de funcionários, credenciais, chaves, tokens, senhas temporárias, dados operacionais reais, fotos internas, segredos ou arquivos `.env`. Usar somente dados fictícios.
