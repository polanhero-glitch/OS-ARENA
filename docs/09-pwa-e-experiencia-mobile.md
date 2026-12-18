# 09 — PWA e experiência mobile

## Objetivo
O usuário acessa um endereço HTTPS, instala/adiciona a aplicação à tela inicial e abre em modo standalone, com ícone e identidade próprios.

## Requisitos
- Manifest válido: nome, nome curto, ícones, cores, display e start URL.
- Service Worker com estratégia consciente de atualização.
- HTTPS no ambiente publicado.
- Instalação documentada para Android e iOS conforme suporte do navegador.
- Layout mobile-first e versão desktop usável pelos gestores.
- Safe areas, teclado virtual, rolagem e campos testados.
- Captura ou seleção de fotos pela câmera/galeria com fluxo simples.
- Progresso e falhas de upload visíveis.
- Detecção de perda/restauração de conexão.
- Não comunicar sucesso antes de confirmação do servidor.

## Estratégia de conectividade
Online-first na V1. Pode armazenar recursos estáticos em cache para abrir shell da aplicação, mas não implementar fila offline de gravações nem resolver conflitos até aprovação futura.

## Notificações
Push é opcional e não deve bloquear a V1. Avaliar no futuro conforme dispositivos reais e suporte Android/iOS.

## Testes
Testar nos modelos de aparelho e navegadores realmente usados pelos oito usuários. Não presumir compatibilidade idêntica entre sistemas.