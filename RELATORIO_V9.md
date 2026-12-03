# ACLINIC V9 Lite — apresentação e acompanhamento por código

Base: ACLINIC V8, que o usuário compilou e testou no próprio computador com Node 22. Nenhuma publicação ou alteração remota.

## Alterações
- `Services.tsx` e `src/index.css`: cards com área de texto flexível e rodapé com duração, bloco de preço independente e CTA na mesma altura. Layout 3/2/1 colunas.
- `BookingNotice.tsx`, `BookingModal.tsx`, `PublicSite.tsx`: confirmação visual dentro do site, identidade ACLINIC, aviso pendente explícito, código copiável e navegação para Mi cita. Consulta manual usa o endpoint `booking-status` existente e apresenta o estado retornado pelo servidor, data e hora. Não há notificação automática, login do cliente ou serviço adicional.
- `PublicSite.tsx`: removida renderização e importação do botão flutuante do WhatsApp; arquivo `FloatingWhatsApp.tsx` removido. Links contextuais permanecem opcionais. Nenhuma alteração na marca do Netlify ou componente de instalação PWA.
- `AppointmentsPanel.tsx`: orientação textual sem exigir WhatsApp para acompanhamento.
- `package.json`: versão 9.0.0; dependências idênticas. `scripts/build-sw.mjs`: namespace do cache V9. `.gitignore`: exclusão de segredos locais e dados Netlify Dev.

## Evidência
- Comparação de diretórios com V8: `netlify/` e `public/` idênticos; autenticação, API, persistência, catálogo, imagens, ícones e contratos não foram alterados.
- `npm test`: 14/14 API, teste estrutural de distribuição e PWA aprovados (sem build do SW neste ambiente).
- Transpilação TypeScript isolada: 20 fontes verificadas sem erros sintáticos; não substitui typecheck completo.
- Chromium: teste isolado do CSS real e HTML representativo de seis cartões, com descrições de comprimentos diferentes; 1440, 768, 390, 320 px; alturas iguais, preço e CTA alinhados, sem overflow dos cartões. Não equivale a renderização integral do React compilado.
- Backend V8 continua igual, inclusive códigos privados aleatórios e limitação da consulta de status. Nenhuma mudança de escopo de dados ou credenciais.

## Limitações
Dependências do projeto não estão instaladas neste ambiente. O build Vite, typecheck completo, teste de dependências e navegação completa desta V9 devem ser repetidos pelo usuário com `npm.cmd run preflight` no Node 22. A versão V8 já passou nesses testes no computador do usuário, mas isso não prova a V9. O Blobs remoto, PWA instalado em aparelho real e integração no domínio publicado seguem pendentes. Não foram usados créditos Netlify. Não há lockfile novo: reutilize o lockfile da instalação validada da V8 se as dependências continuarem idênticas. Não envie node_modules, dist, .netlify ou segredos ao GitHub.
