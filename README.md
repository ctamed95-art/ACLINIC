# ACLINIC V9 Lite — Netlify PWA

**Estado: atualização visual da V8, validada localmente em parte; NÃO homologada em Netlify. Não publicar antes do preflight.** Projeto em espanhol, sem Neon e sem Supabase. Base: `barbearia031-main.zip` fornecido pelo proprietário. Recursos autorizados e catálogo: ACLINIC V7. Nenhum dado, senha, login, SQL histórico, imagem ou marca da barbearia foi copiado para uso operacional.

## Antes de usar créditos do Netlify

Instale Node 22 (22.12 ou superior). Extraia este ZIP em uma pasta separada. Abra PowerShell nessa pasta:

```powershell
npm.cmd install
npm.cmd run preflight
```

O preflight exige TypeScript, build **Vite** de verdade, geração do Service Worker original, testes de API, testes de distribuição e instalação local de dependências Netlify Blobs e Sharp (inclui processamento de imagem real). Não acessa o Netlify remoto. `npm test` sozinho não substitui o preflight. Não foi possível executar o preflight completo no ambiente de produção do ZIP, devido ao DNS bloqueado do npm. Não há `package-lock.json` verificado; o ZIP original também não tinha lockfile. Não publique se algum comando falhar.

## Atualização do GitHub, quando houver créditos

A partir da V8, o projeto troca a base estática `public` da V7 pelo fluxo React/Vite original e publica **`dist`**. Não misture arquivos antigos e novos. Faça uma cópia local do repositório e substitua **todos** os arquivos de trabalho pelos deste ZIP em uma única alteração (não copie nem exclua `.git`; não inclua `.env`, `node_modules` ou credenciais). Se usar a interface do GitHub, enviar arquivos por upload não exclui as antigas Functions e scripts: prefira fazer a atualização em um clone local, verifique `git status` e o diff antes de um único commit. Não faça push enquanto não tiver créditos/antes do preflight. A publicação automática pode ocorrer após push. Não exclua o projeto nem o Blobs existente.

Configuração Netlify: branch `main`, base e package directory vazias, `npm run build`, publish **`dist`**, Functions `netlify/functions`, Node 22. `netlify.toml` já contém esses parâmetros e a rota `/admin.html`. Preserve `ACLINIC_ADMIN_LOGIN`, `ACLINIC_ADMIN_HASH`, `ACLINIC_SESSION_SECRET` e o `SECRETS_SCAN_OMIT_KEYS` restrito ao nome de usuário, caso já esteja configurado. Não exclua o hash nem a chave da proteção contra segredos. Não é necessário gerar outra senha. A sessão será iniciada novamente (novo endpoint, cookie novo). `ACLINIC_ONLINE_REQUESTS`, `ACLINIC_BOOKING_PAUSED`, `ACLINIC_DEMO_REQUESTS` não são consultados pela V8. Não há flag artificial de disponibilidade.

Se não tiver credenciais anteriores, `npm.cmd run password` gera hash scrypt compatível e chave de sessão; configure somente no painel do Netlify, disponíveis para Functions. Nunca envie os valores ao GitHub. Em caso de alteração de credenciais, não compartilhe os valores no chat.

## Operação e privacidade

O motor de reservas permanece o original adaptado na V8: `appApi.book()` → Function `api` → registro persistente → confirmação visual e código privado. O cliente pode copiar o código, abrir “Mi cita” e consultar o estado manualmente; WhatsApp é opcional apenas nos fluxos contextuais, sem botão flutuante. Não há login Google, notificações push, envio de e-mail ou consulta periódica de estado. O administrador tem a aba Agenda e solicitudes (pendentes em destaque), confirmar, rejeitar, remarcar, cancelar, marcar realizada, apagar explicitamente, registro de cita fixa e repetição semanal (máximo 12, até 90 dias). A solicitação pública usa o limite original de 60 dias. O serviço determina a duração no servidor; não é recebida do navegador. O intervalo entre turnos também é validado.

Antes de abrir agendamentos reais, confira os dias ativos e durações em **Horarios** e **Servicios**. Se havia configuração salva em V5–V7, ela é importada. Se não havia, os dias iniciam inativos e as durações sem valor; os dois turnos de referência são 08:30–12:30 e 14:30–19:30. Não foram fornecidos dias da semana nem durações clínicas definitivas. Configure-os no painel, sem outro deploy. Os 18 preços e a consulta médica sem preço informado foram preservados (ou valores editados previamente, quando existentes). Os preços podem ser intervalos. Ativação de serviços e CRUD administrativo preservados. A galeria permite somente publicação de imagens autorizadas, sem identificação de pacientes; Sharp sanitiza e remove metadados, com limites anteriores.

O armazenamento é o mesmo nome de produção V4–V7 `aclinic-v4-private`, em Blobs de consistência forte; preview continua separado. Na primeira inicialização, o código importa `schedule-v5` (ou `blocks` V4 se não houver agenda), preserva IDs/estado/horários, serviços/dias salvos, e mantém `gallery` no mesmo formato. A agenda original fica intacta como referência de migração. A agenda de demonstração antiga não é importada. A migração foi testada com registros representativos em armazenamento simulado, não em produção. Não restaure versões antigas após registrar dados na V8: elas não leem o novo formato; uma reversão exigiria migração específica. Se dados antigos estiverem inválidos ou conflitantes, a migração falha sem apagar os originais. Não apague as chaves manualmente. Por design original, os bloqueios e os registros são várias operações; queda abrupta durante uma gravação pode exigir revisão de bloqueios órfãos; não há garantia de atomicidade distribuída.

Os registros de agenda não armazenam nome, telefone, notas clínicas ou o serviço associado à pessoa. O serviço é usado somente para determinar a duração; nome do serviço e código podem ser compartilhados pelo próprio paciente no WhatsApp, apenas se desejar. Os códigos privados podem se tornar dados pseudonimizados quando vinculados a pessoas. A decisão de uso real depende de avaliação de privacidade e dos termos do Netlify, inclusive para horários e imagens. Não é um prontuário. O sistema não possui envio automático de mensagens, contas de pacientes ou dados clínicos, conforme arquitetura aprovada anteriormente.

## Teste sem publicar

`npm.cmd test` roda testes locais de API, configuração e PWA. `npm.cmd run preflight` verifica também a compilação e as dependências reais. O teste HTTP usa armazenamento local de teste, não o Blobs remoto. Teste manual recomendado em um ambiente local com Netlify Dev configurado e dados fictícios, ou ambiente autorizado de homologação após disponibilidade de créditos; a integração remota continua pendente. Não use dados de pacientes reais durante a homologação. Instalação PWA exige HTTPS ou localhost e navegador compatível; o botão original permanece visível quando o aplicativo não está instalado e exibe instruções alternativas.

## V9 Lite — ajustes visuais

- Removido o botão flutuante do WhatsApp para não sobrepor a marca do Netlify; contato por WhatsApp continua disponível nas áreas pertinentes.
- Preço em bloco independente do nome e descrição, botão Solicitar cita no rodapé alinhado dos cartões.
- Avisos de consulta e código privado usam a identidade visual da ACLINIC; consulta somente mediante ação do usuário.
- Instalação PWA e marca de hospedagem não foram alteradas. Nenhuma variável administrativa nova.
