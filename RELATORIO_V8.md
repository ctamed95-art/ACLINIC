# ACLINIC V8 — Auditoria de porte da fonte original

## Origem e escopo

Os arquivos `barbearia031-main.zip` e `ACLINIC_V7_Projeto_Completo.zip` foram extraídos e inspecionados diretamente. A V8 foi construída a partir da árvore da barbearia, não da estrutura React 16 da V7. As imagens e o catálogo foram obtidos da ACLINIC V7. Nenhuma credencial, dado de cliente, histórico Supabase, marca ou fotografia da barbearia foi incluído. Sem alterações em GitHub, Netlify ou armazenamento remoto; nenhum deploy.

| Fonte original | V8 / alteração |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `postcss.config.js` | React 18, Vite e estrutura preservados. Dependência Sharp da ACLINIC mantida somente para a galeria solicitada; preflight e testes adaptados. |
| `src/lib/api.ts` | Mesmo `call`, `appApi.book`, `hours`, `slots`, `appointments`, CRUD de serviços e status, endpoint nativo `/.netlify/functions/api`. Payload de reserva sem identidade. |
| `netlify/functions/api.mjs` | Mesmo padrão `createHandler` e `getStore` com consistência forte; nomes de armazenamento ACLINIC, não os da barbearia. |
| `netlify/functions/lib/handler.mjs` | Motor original `lockKeys`, `takeLocks`, `releaseLocks`, `book`, `appointments`, `adminChangeStatus`, CRUD de serviços, leitura de horário e sessões. Adaptações: catálogo, clínica única, dois turnos, fuso La Paz, preço variável, credenciais scrypt já existentes, ausência de identificação e duração definida pelo servidor. |
| `src/components/public/BookingModal.tsx` | Fluxo original `hours`/`slots` → `appApi.book` → confirmação → WhatsApp, interface em espanhol adaptada. Não chama WhatsApp se a gravação falhar. |
| `src/context/AuthContext.tsx`, `src/components/admin/AdminLogin.tsx`, `src/App.tsx` | Sessão, login e estrutura de acesso originais adaptados; URL administrativa explícita e hash externo ACLINIC. Não inclui usuário ou senha da barbearia. |
| `src/components/admin/ServicesPanel.tsx` | CRUD original, ativação/desativação, preços em Bs com intervalo e duração configurável. Exclusão de serviço não apaga consultas. |
| `src/components/admin/AppointmentsPanel.tsx`, `AdminPanel.tsx`, `AdminLayout.tsx` | Painel adaptado ao calendário mensal e aos estados solicitados; preserva API original de listar, atualizar estado e excluir. Acrescenta reprogramação, fixa/recorrência e recusa, solicitadas anteriormente. |
| `src/components/admin/HoursPanel.tsx` | Adaptação da gestão de dias/horários da barbearia à única agenda da clínica, com dois turnos. |
| `src/components/InstallApp.tsx`, `scripts/build-sw.mjs`, `scripts/service-worker.template.js`, `src/main.tsx` | Componentes e gerador PWA originais, marca e idioma adaptados; cache hash no build e exclusão de admin e APIs. |
| `src/components/Gallery.tsx`, `netlify/functions/lib/image.mjs` | Recurso solicitado para a clínica, sanitizador preservado da V7, galeria Blobs existente mantida. Não é recurso original da barbearia. |

Foram removidos mecanismos V5–V7 de demonstração, pausa global e habilitação por variável; pagamentos PIX, equipe fictícia, receita da barbearia e credenciais incorporadas não foram portados. Não há flags inventadas para agendar. A disponibilidade depende somente dos dias ativos e da duração real do serviço cadastrado. Dados antigos de configuração são importados se existirem; não inventamos valores para dias/durações não confirmados.

## Validações realizadas

- 14/14 testes Node, incluindo chamada do cliente original `appApi` adaptado, além de teste HTTP real em localhost com persistência em arquivo após reinício do servidor (armazenamento simulado, não Blobs remoto).
- Testes estruturais de deploy e PWA aprovados. Gerador original do SW executado em fixture separada; validação de exclusão de API e admin aprovada. Não representa o build Vite completo.
- 20 fontes TS/TSX analisadas pelo transpilador TypeScript global, zero erros sintáticos; **não** foi uma verificação completa de tipos contra React/Lucide.
- Seis recursos visuais comparados byte a byte com V7: logo, portrait, nctc-original, tarifario-original, ícones 192 e 512. Idênticos.
- Build Vite tentado: `vite: not found`. `npm ping`: EAI_AGAIN. `npm install`: interrompido após 12 segundos sem completar. Import real de Blobs/Sharp: bloqueado por falta do pacote. O teste de galeria usa sanitizador simulado; o preflight exige sanitizador real.

## Riscos e decisões

Crítico: não publicar antes de `npm.cmd install` e `npm.cmd run preflight` passarem no computador do usuário. Build, typecheck com dependências reais, visualização em navegador, instalação nativa PWA, upload real, Blobs remoto e migração dos dados reais não estão homologados. Não há package-lock validado. A publicação passa a usar `dist`; substituir a árvore inteira, não fazer upload por cima da V7. A conta já configurada é preservada, mas será preciso entrar novamente devido ao novo cookie e rota.

Médio: motor original trabalha com bloqueios por intervalos distribuídos em várias chaves, não é uma transação única; interrupções abruptas podem exigir inspeção de bloqueios órfãos. A migração de chaves antigas é idempotente e conserva a origem, mas não é reversível automaticamente. O layout foi adaptado às cores e imagens ACLINIC, não é uma reprodução pixel a pixel (não houve build/navegação). Na ausência de configuração salva, a médica precisa escolher dias de atendimento e duração por procedimento no painel; não exige outro deploy. O cadastro não vincula o tratamento à pessoa na agenda: a identificação e a comunicação ficam no WhatsApp. As imagens públicas precisam de autorização e não podem identificar pacientes. A adequação dos dados pseudonimizados e das imagens ao Netlify e às regras de privacidade precisa ser avaliada antes do uso real.

Baixo: os nomes internos `barber_id`, `barbers` e `barber-save` foram preservados para evitar alterações desnecessárias no contrato original; na interface, significam a agenda única da ACLINIC.

**Conclusão:** porte funcional efetivo da base de código original, com adaptações explícitas; não é uma promessa de deploy bem-sucedido. Nenhum deploy executado.
