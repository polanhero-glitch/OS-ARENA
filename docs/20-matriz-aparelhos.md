# 20 — Matriz de testes em aparelhos

**Atualizado:** 18/12/2026  
**Ambiente:** https://os-arena-homologacao.pages.dev  
**Estado:** todos os casos **Não executados**. Nenhum aparelho foi presumido ou testado.

## 1. Regras de preenchimento

- Um bloco de identificação para cada aparelho disponibilizado pelo proprietário.
- Usar identificadores genéricos (Aparelho A, B…), nunca nome do proprietário ou dados pessoais.
- Registrar modelo, versão do sistema, navegador, data, resultado, evidência anonimizada e aprovação.
- Contas e dados devem ser fictícios. Senhas temporárias ficam fora do Git.
- Não marcar caso como aprovado por inferência, por teste local ou por funcionamento em outro aparelho.
- Resultados permitidos: **Aprovado**, **Aprovado com ressalva**, **Reprovado** ou **Não executado**.
- Evidências com dados pessoais, credenciais, tokens ou imagens operacionais reais não podem ser publicadas no repositório.

## 2. Identificação do aparelho

| Campo | Valor |
|---|---|
| Código do aparelho | _(Aparelho A, B...)_ |
| Modelo | Não informado |
| Sistema e versão | Não informado |
| Navegador e versão | Não informado |
| URL testada | https://os-arena-homologacao.pages.dev |
| Data do teste | Não executado |
| Testador | Não informado |
| Resultado geral | Não executado |

Duplicar esse bloco para cada aparelho real testado.

## 3. Android / Chrome

| ID | Caso | Resultado esperado | Estado | Evidência / problemas | Aprovação |
|---|---|---|---|---|---|
| AND-01 | Instalação da PWA | Opção de instalar disponível; ícone e nome corretos na tela inicial. | Não executado | | |
| AND-02 | Abertura standalone | Abre sem barra do navegador, com cor/tema e splash coerentes. | Não executado | | |
| AND-03 | Login | Login com conta fictícia; erro claro para senha inválida. | Não executado | | |
| AND-04 | Troca obrigatória de senha | Primeiro acesso exige troca; app bloqueado até concluir. | Não executado | | |
| AND-05 | Navegação | Menus, voltar do sistema e rotas diretas funcionam no modo instalado. | Não executado | | |
| AND-06 | Execução de OS | Funcionário inicia, pausa, retoma, registra material e conclui OS do próprio setor; não vê outro setor. | Não executado | | |
| AND-07 | Câmera | Foto tirada pela câmera é enviada e exibida. | Não executado | | |
| AND-08 | Galeria | Foto da galeria é enviada; arquivo acima de 5 MB ou tipo inválido é recusado com mensagem. | Não executado | | |
| AND-09 | Teclado virtual | Campos não ficam escondidos; botões de ação acessíveis com teclado aberto. | Não executado | | |
| AND-10 | Safe areas | Conteúdo não fica sob barra de status/navegação ou recortes da tela. | Não executado | | |
| AND-11 | Mudança de conexão | Wi-Fi ↔ dados móveis sem perder sessão; erro de API oferece “Tentar de novo”. | Não executado | | |
| AND-12 | Offline | Faixa offline; gravações bloqueadas com mensagem clara; app volta ao normal ao reconectar. | Não executado | | |
| AND-13 | Atualização do Service Worker | Após nova versão publicada, aviso “Atualizar agora/Depois” aparece; atualizar carrega a nova versão sem tela de erro. | Não executado | | |

## 4. iPhone / Safari

| ID | Caso | Resultado esperado | Estado | Evidência / problemas | Aprovação |
|---|---|---|---|---|---|
| IOS-01 | Adicionar à Tela de Início | Pelo menu Compartilhar; ícone e nome corretos. | Não executado | | |
| IOS-02 | Abertura standalone | Abre sem interface do Safari; barra de status legível. | Não executado | | |
| IOS-03 | Login | Login com conta fictícia; sessão preservada ao reabrir o app instalado. | Não executado | | |
| IOS-04 | Troca obrigatória de senha | Primeiro acesso exige troca; app bloqueado até concluir. | Não executado | | |
| IOS-05 | Navegação | Rotas e gesto de voltar funcionam no modo instalado. | Não executado | | |
| IOS-06 | Execução de OS | Mesmo fluxo de AND-06, respeitando o isolamento por setor. | Não executado | | |
| IOS-07 | Câmera | Foto pela câmera enviada e exibida; formato padrão do iPhone convertido/aceito ou recusado com mensagem clara. | Não executado | | |
| IOS-08 | Galeria | Foto da galeria enviada; limites de 5 MB/tipo respeitados com mensagem. | Não executado | | |
| IOS-09 | Teclado virtual | Campos visíveis; sem zoom automático indesejado ao focar. | Não executado | | |
| IOS-10 | Safe areas | Conteúdo respeita notch/Dynamic Island e indicador inferior. | Não executado | | |
| IOS-11 | Mudança de conexão | Wi-Fi ↔ dados móveis e modo avião: faixa offline, gravações bloqueadas, recuperação ao reconectar. | Não executado | | |
| IOS-12 | Atualização e comportamento do Service Worker | Nova versão detectada ao reabrir; aviso de atualização funciona; app não fica preso em versão antiga. | Não executado | | |

## 5. Critério de aprovação

- Cada caso deve ter resultado e evidência.
- P-13 só é atendida quando pelo menos um Android e um iPhone representativos dos aparelhos da equipe tiverem todos os casos executados, sem reprovação não corrigida ou não aceita expressamente.
- “Aprovado com ressalva” exige descrição do problema e aceite explícito do proprietário.
- Testes locais ou em navegador desktop não substituem esta matriz.
- A execução depende de G2 (homologação técnica liberada), aparelhos disponibilizados e contas fictícias preparadas.
- A aprovação da matriz não autoriza piloto: G3 e G4 continuam gates separados.
