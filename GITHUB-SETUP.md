# GitHub e fluxo de trabalho do OS ARENA

Repositório: https://github.com/polanhero-glitch/OS-ARENA

## Privacidade
Este repositório descreve um sistema interno. Recomenda-se definir a visibilidade como **Private** em Settings → General → Danger Zone → Change repository visibility. Não armazenar credenciais, tokens, chaves, arquivos `.env`, nomes de funcionários ou dados operacionais confidenciais.

## Uso com Claude Code
1. Autorize o Claude Code a acessar o repositório, se necessário.
2. Clone o repositório e abra a pasta local no Claude Code.
3. Antes de uma nova sessão, sincronize a branch local com o GitHub.
4. Use uma sessão nova por etapa principal.
5. No início, peça a leitura de `CLAUDE.md`, `docs/16-estado-atual.md` e somente os documentos da etapa atual.
6. Ao concluir, revise o diff, rode os testes pertinentes, atualize o estado, faça commit e push.

Conectar o GitHub ao Claude não garante, por si só, que o clone local está atualizado. Confirme o pull antes de cada sessão. O GitHub é a memória persistente do plano e do código; a conversa não deve ser usada como único registro.
