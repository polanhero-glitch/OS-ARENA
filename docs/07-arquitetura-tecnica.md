# 07 — Arquitetura técnica

## Direção escolhida
Aplicação web progressiva instalável (PWA), em vez de React Native ou app nativo na V1.

## Stack de referência
- React + TypeScript.
- Vite.
- Web App Manifest + Service Worker.
- Supabase Auth.
- Supabase PostgreSQL.
- Supabase Storage.

A Etapa 1 deve validar versões, bibliotecas e limites técnicos nas documentações oficiais atuais. Não adicionar Next.js, Expo ou outra stack sem justificativa aprovada.

## Visão lógica
Celular/desktop → PWA (React/Vite) → Supabase Auth + API/Database com RLS + Storage. O frontend usa apenas chave pública/anon apropriada; operações privilegiadas devem ocorrer em ambiente confiável.

## Requisitos arquiteturais
- Uma única fonte de dados sincronizada para os oito usuários.
- Mobile-first e responsivo para desktop.
- Rotas e componentes organizados por domínio/funcionalidade.
- Tipagem TypeScript sem relaxar segurança para acelerar.
- Validação de entrada no frontend e backend.
- Erros de rede e gravação tratados sem falsa confirmação.
- Configuração por ambiente; segredos não entram no Git.
- Migrações versionadas e reversíveis quando possível.
- RLS habilitada em tabelas expostas.
- Fotos armazenadas em bucket com políticas compatíveis com a OS.

## PWA: online-first
V1 depende de conexão para consultar e gravar OS. Deve detectar perda de rede, informar claramente e evitar afirmar que dados foram salvos sem confirmação. Offline completo e sincronização com resolução de conflito ficam no futuro.

## Hospedagem
Vercel é candidata, não decisão confirmada. Escolher na Etapa 1/implantação considerando preço, domínio, HTTPS, limites e facilidade. Nenhum deploy sem autorização.

## Não fazer
Não criar produção, serviços pagos, domínio ou infraestrutura sem autorização. Não introduzir complexidade de microserviços para oito usuários.