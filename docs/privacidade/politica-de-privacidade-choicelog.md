# ChoiceLog — Diagnóstico de privacidade e Política de Privacidade

> Documento de trabalho elaborado em 26/11/2026 a partir da leitura do código-fonte do repositório `choice-log-tcc-next-js` (branch `main`, commit `c120dc0`).
> **Não é parecer jurídico.** Recomenda-se revisão por profissional habilitado antes da publicação.
> Marcadores: **[PREENCHER]** = informação que só a responsável pela plataforma tem; **[CONFIRMAR]** = ponto inferido do código ou de documentação de terceiros que precisa ser conferido na configuração real (painéis da Vercel, Neon e Resend, contratos, navegador).

---

## Como esta análise foi feita

Foram lidos, sem executar a aplicação:

| Área | Arquivos analisados |
|---|---|
| Modelo de dados | `prisma/schema.prisma` |
| Autenticação e sessão | `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/app/api/auth/[...all]/route.ts` |
| Cadastro | `src/components/sign-up/page.tsx`, `src/zod-schemas/sign-up-schema.ts`, `src/app/sign-up/*` |
| Login | `src/components/sign-in/page.tsx` |
| Registro de experiências | `src/components/dashboard/experiences/new-experience/register-consumption-page.tsx`, `consumption-details.tsx` |
| Itens | `src/components/dashboard/items/create-update-item-form.tsx`, `src/zod-schemas/item-form-schema.ts` |
| Perfil, senha e exclusão | `src/lib/repository/user-repository.ts`, `src/components/dashboard/settings/**` |
| Autorização | `src/lib/controller/consumption-controller.ts`, `src/lib/repository/*-repository.ts`, `src/app/dashboard/layout.tsx` |
| Rastreamento e terceiros | busca por analytics, pixels, Sentry, PostHog, Cloudinary, `localStorage`, `document.cookie`, `console.*`; `src/app/layout.tsx`, `next.config.ts`, `package.json` |
| Rodapé e páginas públicas | `src/components/landing/footer.tsx`, `src/app/about/*` |

O que **não** foi verificado: os painéis da Vercel, do Neon e do Resend (regiões, planos, retenção de logs e backups), os cookies emitidos em produção, o comportamento em execução e o conteúdo do TCLE. Esses pontos aparecem como [CONFIRMAR].

---

# PARTE 1 — Diagnóstico de privacidade

## 1.1 Dados efetivamente tratados (conforme o código)

| Categoria | Dados | Onde | Obrigatório? | Observações |
|---|---|---|---|---|
| Cadastro | Nome de usuário (5–15 caracteres) | `user.name` | Sim | Validado por regex; pode ser apelido. |
| Cadastro | E-mail | `user.email` | Sim | Único; usado para login, verificação e recuperação. |
| Cadastro | Senha | `account.password` | Sim | Armazenada como hash pelo Better Auth (algoritmo padrão da biblioteca: scrypt [CONFIRMAR na versão instalada]). |
| Cadastro | Status de verificação do e-mail | `user.emailVerified` | Automático | |
| Perfil | Faixa de renda | `user.incomeRange` | **Não** — padrão `PREFER_NOT_TO_SAY` | Informada em Configurações, não no cadastro. Usada no insight “gasto em salários mínimos”. |
| Perfil | Campo `image` | `user.image` | Não | **Ver risco R10:** a foto escolhida não é enviada a servidor; o sistema grava apenas um endereço temporário `blob:` gerado no navegador. Na prática, nenhuma foto é armazenada. |
| Itens | Nome, marca/estabelecimento, categoria (e, por ela, o tipo produto/serviço) | `Item` | Sim | Texto livre limitado a 30 caracteres. |
| Itens | URL de imagem do item | `Item.imageUrl` | Não | URL externa digitada pelo usuário; a imagem é carregada pelo navegador diretamente do site de origem (ver R9). |
| Experiências | Data, valor gasto, nota de satisfação, “compraria de novo” | `Consumption` | Sim | |
| Experiências | Motivo de consumo, fator de influência | `Consumption.reasonId`, `influenceId` | Sim | Listas fechadas. |
| Experiências | Aspectos negativos | `ConsumptionNegativeAspect` | Não | Lista fechada. |
| Experiências | **Endereço / local (“Onde foi?”)** | `Consumption.address` | Não | **Não constava da sua lista.** Texto livre até 255 caracteres: dado de localização. |
| Experiências | Detalhes / comentários | `Consumption.details` | Não | Texto livre até 300 caracteres. |
| Sessão | Token de sessão, validade | `session` | Automático | |
| Sessão | **Endereço IP e user agent (navegador/sistema)** | `session.ipAddress`, `session.userAgent` | Automático | **Não constava da sua lista.** O Better Auth grava por padrão a cada login. |
| Verificação | Tokens de verificação de e-mail, redefinição de senha e troca de e-mail | `verification` + URLs enviadas por e-mail | Automático | Validade de 30 min (verificação e redefinição). |
| Troca de e-mail | Novo e-mail informado | fluxo `changeEmail` do Better Auth | Sob demanda | Funcionalidade ativa em Configurações. |
| Estruturas sem uso | Lista de desejos (`WishList`, `WishListItem`) e metas (`Goal` e derivadas) | schema | — | Existem tabelas, mas não encontrei tela que as alimente. Não devem constar da política enquanto não houver funcionalidade [CONFIRMAR]. |

**Não encontrado no código:** Google Analytics, Vercel Analytics/Speed Insights, pixels de anúncios, Sentry, PostHog, Hotjar/Clarity, `localStorage`/`sessionStorage`, cookies próprios fora do Better Auth, login social (o botão Google está comentado), upload de arquivos para nuvem (`next-cloudinary` está no `package.json` mas não é importado em `src/`). As fontes usam `next/font/google`, que baixa os arquivos no momento do build e os serve do próprio domínio; o navegador do usuário não faz requisição ao Google.

## 1.2 Finalidades e bases legais propostas

| Finalidade | Dados | Base legal (LGPD) | Natureza |
|---|---|---|---|
| Criar e manter a conta, autenticar, verificar e-mail, recuperar senha, trocar e-mail | cadastro, tokens, sessão | Art. 7º, V — execução de contrato ou procedimentos preliminares a pedido do titular | Necessária ao serviço |
| Registrar, editar, excluir itens e experiências; exibir histórico | itens, experiências | Art. 7º, V | Necessária ao serviço |
| Gerar gráficos, indicadores e insights individuais | itens, experiências, faixa de renda (se informada) | Art. 7º, V | Necessária à funcionalidade pedida pelo usuário |
| Enviar e-mails transacionais (Resend) | nome, e-mail, links com token | Art. 7º, V | Necessária ao serviço |
| Segurança da conta e da plataforma (sessões, IP, user agent, revogação de sessões, prevenção de abuso) | sessão, IP, user agent | Art. 7º, IX — legítimo interesse (exige teste de balanceamento documentado, art. 10) | Necessária à segurança |
| Atender solicitações de titulares | e-mail, dados objeto do pedido | Art. 7º, II — cumprimento de obrigação legal (art. 18) | Obrigação legal |
| Guarda de registros para defesa em processo | registros mínimos | Art. 7º, VI — exercício regular de direitos | Eventual |
| Pesquisa acadêmica com dados de uso | a definir | Art. 7º, I — consentimento específico e destacado, colhido **separadamente** (TCLE), ou uso de dados anonimizados (art. 12) | **Não necessária ao serviço; não autorizada pelo aceite da política** |
| Comunicações promocionais ou novidades | e-mail | Art. 7º, I (consentimento opt-in) | Não existe hoje; não incluir sem mecanismo de opt-in |

Sobre a pesquisa acadêmica: a hipótese do art. 7º, IV e do art. 11, II, “c” (realização de estudos por órgão de pesquisa) exige que o controlador seja “órgão de pesquisa” nos termos do art. 5º, XVIII (entidade pública ou pessoa jurídica sem fins lucrativos com missão de pesquisa). Uma estudante, como pessoa física, não se enquadra; a UFF poderia se enquadrar, mas apenas se ela de fato atuar como controladora, o que não deve ser presumido. Por isso o caminho seguro é o consentimento específico, separado do aceite da política.

## 1.3 Serviços que recebem ou processam dados pessoais (operadores)

| Serviço | Papel | Dados que recebe | Transferência internacional |
|---|---|---|---|
| **Vercel Inc.** | Hospedagem e execução da aplicação (funções serverless), logs de execução | Todo o tráfego HTTP (IP, user agent, cookies, conteúdo de formulários) em trânsito; logs | Provável: empresa dos EUA; região padrão das funções é `iad1` (EUA) se não alterada [CONFIRMAR região no painel] |
| **Neon Inc.** | Banco PostgreSQL gerenciado, incluindo histórico/backup | Todos os dados armazenados | Depende da região escolhida ao criar o projeto [CONFIRMAR]; empresa dos EUA |
| **Resend** | Envio de e-mails transacionais | Nome, e-mail, conteúdo do e-mail (links com token) | Provável: EUA [CONFIRMAR região e retenção de logs] |

**Não são operadores** (bibliotecas executadas dentro da própria aplicação, sem envio de dados à empresa que as mantém): Next.js, React, Prisma, Better Auth, Zod, Recharts, Radix/shadcn. O GitHub hospeda o código-fonte, não dados de usuários — **exceto pelo risco R1 abaixo**.

## 1.4 Principais riscos de privacidade

| # | Risco | Evidência | Gravidade |
|---|---|---|---|
| **R1** | **Credenciais de produção versionadas no Git e enviadas ao GitHub.** O arquivo `.env` está rastreado pelo Git apesar do `.gitignore` (foi adicionado antes da regra). O conteúdo commitado contém a string de conexão do Neon (com usuário e senha), a chave da API do Resend e o `BETTER_AUTH_SECRET`. Quem tiver acesso ao repositório (ou ao histórico, se ele for ou já tiver sido público) pode ler todos os dados de todos os usuários, enviar e-mails em nome do ChoiceLog e forjar sessões. | `git ls-files` lista `.env`; histórico em `d094e66` e `e3a7670`. Verifiquei apenas o tamanho e o formato dos valores, sem exibi-los. Não verifiquei se o repositório `RachelS2/choice-log-tcc-next-js` é público. | **Crítica** |
| R2 | Ausência de Política de Privacidade publicada e de aceite no cadastro | Não havia rota `/privacidade` nem checkbox. **Implementado em 26/11/2026** (ver Parte 4, seção 4.2); falta publicar | Alta |
| R3 | URL de verificação de e-mail (com token) gravada em log | `console.log("url sendVerificationEmail " + url)` em `src/lib/auth.ts` — vai para os logs de runtime da Vercel | Alta |
| R4 | Campos de texto livre podem conter dados sensíveis (art. 5º, II) | `details`, `address`, nome do item e marca: ex.: compras em farmácia que revelam condição de saúde, doações religiosas, produtos que revelam vida sexual | Alta |
| R5 | Dado de localização em texto livre | `Consumption.address` (“Onde foi?”) | Média |
| R6 | Não existe exportação de dados (direitos de acesso e portabilidade) | Nenhuma rota ou ação de exportação | Média |
| R7 | Exclusão de conta: sem reautenticação; tokens em `verification` não são apagados; sessão do navegador não é encerrada explicitamente; cópias residuais em backups/logs de terceiros não informadas | `deleteUserAccount()` faz `prisma.user.delete` com cascata | Média |
| R8 | IP e user agent armazenados sem prazo definido | `session.ipAddress`, `session.userAgent`; não há rotina de limpeza de sessões expiradas no código [CONFIRMAR comportamento do Better Auth] | Média |
| R9 | URL de imagem externa: ao exibir o item, o navegador do usuário faz requisição ao site da imagem, que recebe o IP do usuário | `<img src={item.imageUrl}>` | Baixa |
| R10 | Foto de perfil: o sistema grava um endereço `blob:` temporário, inútil após recarregar a página (problema de qualidade do dado, art. 6º, V, e de expectativa do usuário) | `profile-section.tsx` usa `URL.createObjectURL` e envia esse valor ao banco | Baixa |
| R11 | Idade mínima de 18 anos por autodeclaração | **Implementado em 26/11/2026:** checkbox “Declaro ter 18 anos ou mais” validado no formulário e no servidor | Baixa |
| R12 | Transferência internacional sem mecanismo documentado | Operadores nos EUA; não há registro de cláusulas-padrão | Média |
| R13 | `resetPassword` devolve `error.message` bruto ao cliente | `user-repository.ts` | Baixa |

---

# PARTE 2 — Informações pendentes de confirmação

| # | Item | Por que importa | Marcador usado na política |
|---|---|---|---|
| P1 | ✅ **Resolvido:** controladora é Rachel Barino Silva, pessoa física. A UFF não consta como controladora | Art. 9º, III e art. 5º, VI | — |
| P2 | ✅ **Resolvido:** `rachelbs@id.uff.br`. *Atenção:* e-mails institucionais costumam ser desativados após o vínculo com a universidade. Como a plataforma pode continuar após o TCC, troque o endereço por um permanente (ex.: `privacidade@choicelog.app.br`) antes da formatura e atualize a Política | Art. 9º, VI; art. 41; Res. CD/ANPD nº 2/2022, art. 11 | — |
| P3 | Se será indicado encarregado (DPO) ou se a controladora se valerá da dispensa para agentes de pequeno porte (Res. CD/ANPD nº 2/2022), mantendo canal de comunicação | Art. 41 | [CONFIRMAR] |
| P4 | Região das funções na Vercel, região do projeto no Neon, região e retenção do Resend | Transferência internacional (art. 33) | [CONFIRMAR] |
| P5 | Se os contratos/DPAs da Vercel, do Neon e do Resend incorporam as cláusulas-padrão contratuais da ANPD (Res. CD/ANPD nº 19/2024) ou outro mecanismo do art. 33 | Art. 33 | [CONFIRMAR] |
| P6 | ✅ **Informado:** backups mantidos por 1 ano. *Falta confirmar:* (a) onde ficam — a restauração nativa do Neon (point-in-time restore) costuma ter janela de dias, não de um ano, conforme o plano; se os backups forem exportações guardadas em outro lugar (outra conta de nuvem, Google Drive, computador pessoal), esse local é um novo operador ou ponto de armazenamento e precisa constar nas seções 9 e 10 e ter proteção adequada (criptografia, acesso restrito); (b) se há rotina que realmente apaga as cópias com mais de 1 ano; (c) a justificativa do prazo, já que 1 ano é longo diante do princípio da necessidade (art. 6º, III) para uma plataforma deste porte | Prazo de permanência em backups após exclusão | [CONFIRMAR local e rotina] |
| P7 | Retenção de logs de runtime na Vercel (varia por plano) e se há drains de logs configurados | Prazo de retenção de logs | [CONFIRMAR] |
| P8 | ✅ **Resolvido:** idade mínima de 18 anos, por autodeclaração no cadastro (seção 17). Declaração implementada no cadastro | Art. 14; Lei nº 15.211/2025 (ECA Digital) | — |
| P9 | Se dados da plataforma serão usados no TCC (ex.: métricas agregadas, entrevistas, dados de participantes) e de que forma: anonimizados? com TCLE? | Seção 13 | [CONFIRMAR] |
| P10 | ✅ **Informado:** após o TCC a plataforma poderá receber melhorias e novas funcionalidades; o usuário pode continuar usando ou excluir a conta e todos os dados. Redigido no item 11.4. *Falta:* prazo de aviso prévio caso a plataforma venha a ser desativada | Art. 15 e 16 (término do tratamento) | [CONFIRMAR prazo de aviso] |
| P11 | Nomes exatos dos cookies em produção (inspecionar em DevTools > Application > Cookies após login com e sem “Lembrar de mim”) | Seção 7 | [CONFIRMAR] |
| P12 | Se o repositório no GitHub é ou já foi público e se as credenciais já foram trocadas (R1) | Se houve exposição, avaliar se configura incidente (Res. CD/ANPD nº 15/2024) | — (não entra na política) |
| P13 | Se o rate limiting do Better Auth está ativo em produção | Só mencionar na política se confirmado | Omitido da política |
| P14 | Data de vigência e versão inicial da política | Seção 20 | [PREENCHER] |

---

# PARTE 3 — Política de Privacidade

> Texto pronto para publicação após substituir os marcadores. Sugere-se publicá-lo em `https://choicelog.app.br/privacidade`, rota pública acessível sem login.

---

## Política de Privacidade do ChoiceLog

**Versão:** [PREENCHER — ex.: 1.0]
**Vigente a partir de:** [PREENCHER]
**Última atualização:** [PREENCHER]

### 1. Introdução e abrangência

1.1. Esta Política de Privacidade explica como o ChoiceLog trata os dados pessoais das pessoas que criam conta e usam a plataforma disponível em https://choicelog.app.br.

1.2. O ChoiceLog é uma plataforma web para registrar e analisar suas próprias experiências de consumo de produtos e serviços. A plataforma foi desenvolvida inicialmente como Trabalho de Conclusão de Curso (TCC) do curso de Sistemas de Informação da Universidade Federal Fluminense (UFF).

1.3. O ChoiceLog é de uso **individual e privado**: seus registros não são publicados, não existe feed, perfil público ou compartilhamento entre usuários, e a plataforma não exibe avaliações de outras pessoas.

1.4. Esta Política segue a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD) e as normas da Autoridade Nacional de Proteção de Dados (ANPD). Ela não substitui oo Termo de Consentimento Livre e Esclarecido (TCLE) eventualmente usado na avaliação acadêmica, que é um documento distintos.

### 2. Responsável pelo tratamento dos dados

2.1. A controladora dos dados pessoais tratados no ChoiceLog — isto é, quem toma as decisões sobre esse tratamento — é **Rachel Barino Silva**, pessoa física, desenvolvedora e mantenedora da plataforma.

2.2. A Universidade Federal Fluminense **não** é controladora dos dados tratados na plataforma pelo simples fato de o ChoiceLog ter sido desenvolvido no contexto de um TCC.

2.3. Contato para assuntos de privacidade: ver seção 19.

### 3. Dados pessoais que tratamos

3.1. **Dados de cadastro** (obrigatórios):
- nome de usuário;
- endereço de e-mail;
- senha — guardada apenas na forma de *hash*, uma transformação irreversível; nem a equipe do ChoiceLog consegue ver a sua senha;
- registro do aceite desta Política (versão, data e hora) e da declaração de ter 18 anos ou mais.

3.2. **Dados de perfil** (opcionais, informados em Configurações):
- faixa de renda, em faixas de salários mínimos. Se você não informar, o sistema registra “prefiro não informar”.

3.3. **Dados dos itens que você cadastra:**
- nome do produto ou serviço;
- marca ou estabelecimento;
- tipo (produto ou serviço) e categoria;
- endereço (URL) de uma imagem do item, se você informar.

3.4. **Dados das experiências de consumo que você registra:**
- data do consumo e valor gasto;
- nota de satisfação;
- se você compraria novamente;
- motivo do consumo e fator que influenciou a decisão (escolhidos em listas);
- aspectos negativos da experiência (escolhidos em listas), se houver;
- local ou endereço do consumo, se você informar;
- comentários e detalhes, se você informar.

3.5. **Dados técnicos e de autenticação**, gerados automaticamente:
- identificador e validade da sessão de login;
- endereço IP e informações do navegador e do sistema operacional (*user agent*) no momento do login, associados à sessão;
- códigos (*tokens*) temporários de verificação de e-mail, redefinição de senha e troca de e-mail;
- registros técnicos (*logs*) de funcionamento gerados pelo provedor de hospedagem, que podem incluir endereço IP, data e hora das requisições e mensagens de erro.

3.6. **O que não coletamos:** não usamos ferramentas de análise de navegação (como Google Analytics), pixels de publicidade ou rastreadores de terceiros; não pedimos CPF, data de nascimento, telefone, endereço residencial, dados bancários ou de cartão; não acessamos sua localização pelo dispositivo.

3.7. **Atenção aos campos de texto livre.** Os campos de comentários, local, nome do item e marca são livres. O que você registra pode revelar, direta ou indiretamente, informações pessoais sensíveis — por exemplo, compras em farmácias que indiquem condição de saúde, doações a organizações religiosas ou consumo relacionado à vida sexual. O ChoiceLog **não pede** esse tipo de informação e recomenda que você **não a inclua**. Se você incluir, ela será armazenada e exibida apenas para você, com as mesmas proteções dos demais dados, e não será usada para traçar perfis, fazer inferências ou qualquer outra finalidade.

### 4. Como os dados são coletados

4.1. **Diretamente de você**, quando você se cadastra, preenche seu perfil, cadastra itens e registra experiências.

4.2. **Automaticamente**, quando você faz login e usa a plataforma (dados de sessão e registros técnicos).

4.3. O ChoiceLog **não** obtém dados sobre você de outras fontes, como redes sociais, bureaus de crédito ou parceiros comerciais.

### 5. Para que usamos os dados

5.1. **Finalidades necessárias à prestação do serviço:**
a) criar, autenticar e gerenciar sua conta;
b) verificar seu endereço de e-mail e permitir a troca de e-mail;
c) permitir a recuperação de senha;
d) registrar, armazenar, editar e excluir seus itens e experiências;
e) exibir seu histórico individual;
f) gerar gráficos, indicadores e análises a partir **exclusivamente dos seus próprios registros** — por exemplo, gasto versus satisfação, gastos ao longo do tempo e, se você informar a faixa de renda, a comparação do seu gasto com o salário mínimo;
g) enviar e-mails necessários ao funcionamento da conta (verificação, recuperação de senha, confirmação de troca de e-mail e confirmação de conta verificada).

5.2. **Finalidades de segurança e funcionamento:** proteger sua conta e a plataforma, identificar e corrigir falhas, e encerrar sessões quando a senha é alterada ou redefinida.

5.3. **Finalidades legais:** atender às suas solicitações como titular de dados, comprovar a apresentação desta Política e cumprir obrigações legais ou ordens de autoridades competentes.

5.4. **O que não fazemos:** não vendemos dados; não usamos seus registros para publicidade, inclusive direcionada; não compartilhamos suas avaliações com marcas ou estabelecimentos; não tomamos decisões automatizadas que produzam efeitos jurídicos sobre você ou afetem seus interesses de forma significativa — os insights da plataforma são informativos e servem só a você.

5.5. **Pesquisa acadêmica** é uma finalidade distinta das anteriores e não é necessária para usar o ChoiceLog. Ela é tratada na seção 14 e **não** é autorizada pelo aceite desta Política.

### 6. Bases legais para o tratamento

A LGPD só permite tratar dados pessoais com base em uma das hipóteses que ela prevê. O ChoiceLog usa as seguintes:

| Finalidade | Base legal |
|---|---|
| Criação e gestão da conta, autenticação, verificação de e-mail, recuperação de senha, registros, histórico, gráficos e análises, e-mails transacionais (itens 5.1 “a” a “g”) | **Execução de contrato** ou de procedimentos preliminares a ele, a pedido do titular (art. 7º, V). Sem esses dados não é possível prestar o serviço que você solicitou. |
| Faixa de renda | **Execução de contrato** (art. 7º, V): o dado é opcional e só é usado para gerar o indicador que você vê. Você pode removê-lo a qualquer momento escolhendo “prefiro não informar”. |
| Segurança: registro de IP e navegador nas sessões, logs técnicos | **Legítimo interesse** (art. 7º, IX) em proteger as contas e a plataforma, limitado ao estritamente necessário. Você pode se opor (seção 15). |
| Atendimento dos direitos do titular e cumprimento de obrigações legais | **Cumprimento de obrigação legal ou regulatória** (art. 7º, II). |
| Registro do aceite desta Política e da declaração de idade | **Exercício regular de direitos** (art. 7º, VI) e demonstração do cumprimento da LGPD (art. 6º, X). |
| Defesa em processos judiciais, administrativos ou arbitrais | **Exercício regular de direitos** (art. 7º, VI). |
| Pesquisa acadêmica com dados identificáveis, se vier a ocorrer | **Consentimento** específico e destacado (art. 7º, I, e art. 11, I, quando houver dado sensível), obtido separadamente — ver seção 14. |

6.1. O ChoiceLog **não** usa o consentimento como base legal para as finalidades necessárias à prestação do serviço. A concordância com esta Política, exigida no cadastro (seção 7), não é o mesmo que consentimento — ver seção 7.

### 7. Ciência e aceite da Política de Privacidade

7.1. Antes de criar sua conta, você pode ler esta Política na íntegra, sem precisar estar cadastrado. Ela fica disponível permanentemente em https://choicelog.app.br/privacidade, inclusive depois do cadastro.

7.2. Para criar uma conta, você precisa marcar a caixa em que declara **ter lido e concordar com esta Política de Privacidade**. A caixa vem desmarcada. Se você não concordar, basta não marcá-la: o cadastro não será concluído e nenhum dado seu será armazenado.

7.3. Registramos a data, a hora e a versão da Política que você aceitou, para comprovar que ela foi apresentada a você.

7.4. **O que o aceite significa — e o que não significa.** O aceite registra que você teve acesso a esta Política e conhece as regras de tratamento dos seus dados. Ele **não** é:
- uma autorização genérica, irrestrita ou irrevogável para qualquer uso dos seus dados;
- o consentimento previsto na LGPD como base legal — as bases legais de cada finalidade estão na seção 6;
- uma renúncia a qualquer dos seus direitos como titular (seção 15).

7.5. Qualquer tratamento que dependa do seu consentimento — como a participação em pesquisa acadêmica com dados identificáveis ou o recebimento de comunicações promocionais — será solicitado **separadamente**, de forma específica e destacada, poderá ser recusado sem prejuízo do uso da plataforma e poderá ser revogado a qualquer momento.

7.6. Quando esta Política for alterada de forma relevante, você será avisado e, conforme a natureza da mudança, poderá ser solicitado um novo aceite (seção 18).

### 8. Cookies e tecnologias semelhantes

8.1. O ChoiceLog usa **apenas cookies estritamente necessários** ao login. Não usamos cookies de análise, de publicidade ou de terceiros.

| Cookie | Finalidade | Duração |
|---|---|---|
| Cookie de sessão do Better Auth [CONFIRMAR nome exato, ex.: `__Secure-better-auth.session_token`] | Manter você conectado e identificar sua sessão com segurança. É marcado como inacessível a scripts da página (*HttpOnly*). [CONFIRMAR] | Até 7 dias se você marcar “Lembrar de mim” (renovado a cada dia de uso); caso contrário, até você fechar o navegador. |
| Cookie de preferência “não lembrar” [CONFIRMAR nome e existência, ex.: `better-auth.dont_remember`] | Registrar que você não marcou “Lembrar de mim” | Sessão do navegador |

8.2. Como esses cookies são indispensáveis ao funcionamento da conta, não há opção de desativá-los na plataforma. Se você bloqueá-los no navegador, não conseguirá fazer login.

8.3. **Imagens de itens:** se você informar o endereço de uma imagem hospedada em outro site, seu navegador buscará a imagem diretamente nesse site ao exibir o item. Esse site poderá receber seu endereço IP e dados do navegador, conforme as regras dele próprio. O ChoiceLog não controla esse tratamento.

### 9. Compartilhamento de dados com terceiros

9.1. O ChoiceLog **não vende, aluga ou cede** seus dados e não os compartilha para fins de publicidade.

9.2. Para funcionar, a plataforma usa prestadores de serviços de tecnologia que tratam dados em nome da controladora (operadores), apenas para as finalidades desta Política:

| Prestador | Serviço | Dados envolvidos |
|---|---|---|
| Vercel Inc. | Hospedagem e execução da aplicação | Todos os dados que trafegam entre seu navegador e a plataforma; registros técnicos (*logs*) |
| Neon Inc. | Banco de dados PostgreSQL gerenciado | Todos os dados armazenados na plataforma |
| Resend | Envio de e-mails transacionais | Nome de usuário, e-mail e conteúdo das mensagens (incluindo links de verificação e de redefinição de senha) |

9.3. Os dados também poderão ser compartilhados quando houver obrigação legal, ordem judicial ou requisição de autoridade competente, limitados ao exigido.

9.4. As bibliotecas de software usadas na construção da plataforma (por exemplo, Next.js, React, Prisma e Better Auth) funcionam dentro da própria aplicação e **não** enviam seus dados às organizações que as mantêm.

### 10. Transferência internacional de dados

10.1. Os prestadores listados na seção 9 são empresas sediadas nos Estados Unidos, e seus servidores podem estar localizados fora do Brasil. As regiões atualmente utilizadas são: hospedagem [CONFIRMAR]; banco de dados [CONFIRMAR]; envio de e-mails [CONFIRMAR].

10.2. Essa transferência é feita com base em [CONFIRMAR: cláusulas-padrão contratuais aprovadas pela ANPD (Resolução CD/ANPD nº 19/2024) incorporadas aos contratos dos prestadores, ou outro mecanismo do art. 33 da LGPD], e os prestadores se comprometem contratualmente a adotar medidas de segurança e a tratar os dados apenas conforme as instruções da controladora.

10.3. Você pode solicitar mais informações sobre essas transferências pelo canal da seção 19.

### 11. Armazenamento e período de retenção

11.1. Seus dados ficam armazenados **enquanto sua conta existir**. Você pode editar ou excluir itens e experiências a qualquer momento.

11.2. Prazos específicos:

| Dado | Prazo |
|---|---|
| Tokens de verificação de e-mail e de redefinição de senha | Válidos por 30 minutos; [CONFIRMAR prazo de remoção efetiva do registro] |
| Sessões (incluindo IP e navegador) | Válidas por até 7 dias; [CONFIRMAR/definir prazo de remoção de sessões expiradas] |
| Registros técnicos do provedor de hospedagem | [CONFIRMAR conforme plano da Vercel] |
| Registros de envio de e-mail no Resend | [CONFIRMAR conforme plano do Resend] |
| Registro do aceite desta Política e da declaração de idade | Enquanto a conta existir; é apagado junto com a conta (seção 16) |

11.3. **Após a exclusão da conta**, os dados são apagados imediatamente do banco de dados em uso (seção 16). Cópias de segurança (*backups*) do banco de dados podem conter seus dados por até **1 (um) ano** contado da data em que a cópia foi feita, prazo após o qual são eliminadas. Durante esse período, as cópias ficam com acesso restrito e não são usadas para nenhuma finalidade, exceto a recuperação da plataforma em caso de falha grave. Se for preciso restaurar uma cópia, os dados de contas já excluídas serão apagados novamente antes de a plataforma voltar a funcionar.

11.4. **Continuidade da plataforma após o TCC.** Depois da conclusão do Trabalho de Conclusão de Curso, o ChoiceLog poderá continuar disponível e receber melhorias e novas funcionalidades. Você poderá:
a) continuar usando a plataforma normalmente, com seus registros preservados; ou
b) excluir sua conta a qualquer momento, o que apaga todos os seus dados conforme a seção 16.

Novas funcionalidades que envolvam novos tipos de dados, novas finalidades ou novos prestadores de serviço serão comunicadas conforme a seção 18. Se a plataforma vier a ser desativada, os usuários serão avisados por e-mail com antecedência razoável de 30 dias, para que possam solicitar uma cópia dos seus dados, e todos os dados serão eliminados ao final, ressalvados os backups pelo prazo do item 11.3.

### 12. Segurança e proteção dos dados

12.1. O ChoiceLog adota as seguintes medidas, compatíveis com o porte da plataforma:
- conexão criptografada (HTTPS) entre seu navegador e a plataforma;
- senhas armazenadas apenas como *hash*;
- exigência de senha com no mínimo 8 caracteres, incluindo letra maiúscula, letra minúscula, número e caractere especial;
- verificação obrigatória do e-mail antes do primeiro acesso;
- links de verificação e de redefinição de senha que expiram em 30 minutos;
- encerramento das demais sessões quando a senha é alterada ou redefinida;
- controle de acesso: cada consulta, alteração ou exclusão de dados é vinculada à conta autenticada, de modo que um usuário não acessa os registros de outro;
- uso de prestadores de infraestrutura que mantêm seus próprios programas de segurança.

12.2. **Nenhum sistema é totalmente seguro.** Apesar dessas medidas, não é possível garantir segurança absoluta contra falhas, acessos indevidos ou ataques. Proteja sua senha, não a reutilize em outros serviços e encerre a sessão em dispositivos compartilhados.

12.3. Em caso de incidente de segurança que possa acarretar risco ou dano relevante aos titulares, a controladora comunicará a ANPD e os titulares afetados, nos termos do art. 48 da LGPD e da regulamentação da ANPD.

### 13. Privacidade das experiências e análises individuais

13.1. Suas experiências, avaliações, comentários, gráficos e insights são visíveis **somente para você**, depois de autenticado. Não há perfil público, feed, ranking, nem exibição das suas avaliações para outros usuários, marcas ou estabelecimentos.

13.2. Os gráficos e indicadores são calculados apenas com os seus próprios registros. Os seus dados não são combinados com os de outros usuários para gerar os seus insights.

13.3. **Confidencialidade não é anonimato.** Seus registros estão associados à sua conta, que contém seu e-mail. Eles são confidenciais — protegidos contra acesso de outros usuários —, mas **não** são anônimos. Também não são pseudonimizados: tecnicamente, é possível saber a qual conta cada registro pertence. A controladora e os prestadores de infraestrutura podem ter acesso técnico ao banco de dados, o que só ocorre quando necessário para manutenção, segurança, atendimento de solicitações suas ou cumprimento de obrigação legal.

### 14. Tratamento de dados para fins acadêmicos e científicos

14.1. Usar o ChoiceLog **não implica** participar de pesquisa acadêmica. O aceite desta Política **não autoriza** o uso dos seus dados em pesquisa.

14.2. [CONFIRMAR qual das opções abaixo se aplica e manter apenas ela:]

**Opção A — sem uso em pesquisa:** Os dados tratados na plataforma não são usados em pesquisa acadêmica. Se isso mudar, esta Política será atualizada e seu consentimento específico será solicitado antes de qualquer uso de dados identificáveis.

**Opção B — com uso em pesquisa:** Dados da plataforma poderão ser usados no Trabalho de Conclusão de Curso somente:
a) na forma **anonimizada**, isto é, de modo que não seja possível, por meios técnicos razoáveis, identificar você — caso em que deixam de ser dados pessoais (art. 12 da LGPD); ou
b) com dados identificáveis, **apenas se você der consentimento específico**, por meio de Termo de Consentimento Livre e Esclarecido (TCLE) separado, que descreverá a pesquisa, os dados envolvidos, os responsáveis e a forma de divulgação dos resultados. Você pode recusar ou revogar esse consentimento a qualquer momento, sem prejuízo do uso da plataforma.

14.3. Resultados de pesquisa serão divulgados apenas de forma agregada ou anonimizada.

### 15. Seus direitos como titular de dados

15.1. A LGPD (art. 18) garante a você:
a) **confirmação** de que tratamos seus dados;
b) **acesso** aos seus dados;
c) **correção** de dados incompletos, inexatos ou desatualizados;
d) **anonimização, bloqueio ou eliminação** de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;
e) **portabilidade** dos dados a outro fornecedor de serviço, conforme regulamentação da ANPD;
f) **eliminação** dos dados tratados com base no seu consentimento, quando houver;
g) **informação** sobre com quem compartilhamos seus dados;
h) **informação** sobre a possibilidade de não consentir e suas consequências, quando o consentimento for solicitado;
i) **revogação do consentimento**, quando houver;
j) **oposição** a tratamento realizado com base em legítimo interesse, se você entender que ele descumpre a LGPD;
k) **revisão** de decisões tomadas unicamente com base em tratamento automatizado, se vierem a existir;
l) **petição** à ANPD (https://www.gov.br/anpd) contra a controladora.

15.2. **Como exercer seus direitos:**
- **Pela própria plataforma:** você pode consultar e corrigir nome de usuário e faixa de renda, trocar e-mail e senha em Configurações; consultar, editar e excluir itens e experiências; e excluir sua conta (seção 16).
- **Pelo canal de privacidade** (seção 19): para os demais pedidos — por exemplo, receber uma cópia dos seus dados, já que a plataforma ainda não oferece exportação automática.

15.3. Responderemos em até 15 dias [CONFIRMAR prazo adotado; o art. 19, II, da LGPD fixa 15 dias para a declaração completa de acesso]. Para proteger sua conta, poderemos pedir que a solicitação seja enviada a partir do e-mail cadastrado ou que você confirme sua identidade. Os pedidos são gratuitos.

### 16. Exclusão da conta e dos dados pessoais

16.1. Você pode excluir sua conta a qualquer momento em **Configurações > Segurança > Excluir conta**. A plataforma pede uma confirmação antes de concluir.

16.2. Ao confirmar, são apagados imediatamente do banco de dados em uso: seus dados de cadastro e perfil, senha, sessões, registro de aceite desta Política, itens, experiências e demais registros vinculados à conta. A exclusão **não pode ser desfeita**.

16.3. Após a exclusão, podem permanecer, pelos prazos da seção 11: cópias de segurança do banco de dados, por até 1 (um) ano; registros técnicos e de envio de e-mail mantidos pelos prestadores; e tokens de verificação ainda não removidos [CONFIRMAR/ajustar após correção].

16.4. Se você não conseguir acessar sua conta, pode pedir a exclusão pelo canal da seção 19, a partir do e-mail cadastrado.

### 17. Crianças e adolescentes

17.1. O ChoiceLog é destinado exclusivamente a pessoas com **18 anos ou mais**. A plataforma não é direcionada a crianças nem a adolescentes e não trata intencionalmente dados pessoais de menores de 18 anos.

17.2. Ao criar a conta, você declara ter 18 anos ou mais. O ChoiceLog não solicita documento de identidade nem data de nascimento para comprovar a idade, em respeito ao princípio da necessidade; por isso, a veracidade dessa declaração é de responsabilidade de quem se cadastra.

17.3. Se a controladora tomar conhecimento de que uma conta pertence a pessoa com menos de 18 anos, a conta e todos os dados vinculados serão eliminados, conforme a seção 16.

17.4. Pais ou responsáveis que identificarem uma conta de criança ou adolescente podem pedir a eliminação pelo canal da seção 19.

### 18. Alterações nesta Política

18.1. Esta Política pode ser atualizada para refletir mudanças na plataforma, na legislação ou nos prestadores de serviço. Cada versão terá número e data.

18.2. Alterações **relevantes** — como novas finalidades, novos tipos de dados, novos prestadores ou mudanças na forma de compartilhamento — serão comunicadas por e-mail e/ou aviso na plataforma antes de entrarem em vigor. Quando a mudança exigir, será solicitado novo aceite ou, se a nova finalidade depender de consentimento, um consentimento específico.

18.3. Alterações que apenas corrigem redação ou atualizam contatos serão publicadas nesta página com nova data.

18.4. Versões anteriores poderão ser solicitadas pelo canal da seção 19 [CONFIRMAR se ficarão publicadas].

### 19. Contato sobre privacidade

19.1. Para dúvidas, solicitações e exercício de direitos relacionados a dados pessoais:
- **Responsável:** Rachel Barino Silva
- **E-mail:** rachelbs@id.uff.br
- [CONFIRMAR: indicar encarregado, ou informar que a controladora atua como agente de tratamento de pequeno porte, nos termos da Resolução CD/ANPD nº 2/2022, e mantém este canal de comunicação com os titulares.]

19.2. Você também pode apresentar petição à Autoridade Nacional de Proteção de Dados: https://www.gov.br/anpd.

### 20. Vigência e última atualização

Versão [PREENCHER], vigente a partir de [PREENCHER]. Última atualização em [PREENCHER].

---

# PARTE 4 — Recomendações técnicas e jurídicas

## 4.1 Prioridade alta

**A1. Revogar as credenciais expostas no Git e remover o `.env` do versionamento (R1).**
*Por quê:* a string de conexão do Neon, a chave do Resend e o segredo do Better Auth estão no histórico do repositório no GitHub. Com eles, qualquer pessoa com acesso ao repositório lê o banco inteiro, envia e-mails como ChoiceLog e forja sessões. Isso contraria o art. 46 (medidas de segurança) e, se houve acesso indevido, pode configurar incidente comunicável (art. 48; Res. CD/ANPD nº 15/2024).
*O que fazer, em ordem (ações destrutivas ou irreversíveis — execute você mesma):*
1. Trocar a senha do usuário do banco no painel do Neon e gerar novas strings de conexão.
2. Revogar a chave atual no painel do Resend e criar outra.
3. Gerar novo `BETTER_AUTH_SECRET` (todas as sessões serão invalidadas, o que é desejável).
4. Atualizar as variáveis no painel da Vercel e no `.env` local.
5. Parar de rastrear o arquivo, mantendo-o no disco:
   ```powershell
   git rm --cached .env
   ```
6. Commitar a remoção. Avaliar reescrever o histórico (`git filter-repo`) — lembrando que, se o repositório foi público, a troca das credenciais é o que de fato resolve; o histórico pode ter sido copiado.
7. Verificar se o repositório é público e se há registros de acesso anômalo no Neon e no Resend; documentar a avaliação de incidente.

**A2. Implementar o aceite obrigatório da Política no cadastro (R2).** Ver análise detalhada em 4.2.

**A3. Publicar a Política em rota pública** (`/privacidade`), com links no rodapé (`footer.tsx`), na tela de cadastro e em Configurações.
*Por quê:* art. 9º (acesso facilitado às informações) e princípio da transparência (art. 6º, VI). Hoje não há nenhuma página de privacidade.

**A4. Remover o `console.log` da URL de verificação** em `src/lib/auth.ts` (R3).
*Por quê:* a URL contém token válido por 30 minutos; quem acessar os logs da Vercel pode verificar contas de terceiros. Princípio da necessidade e segurança (art. 6º, III e VII).

**A5. Orientar contra dados sensíveis nos campos livres (R4).**
*Por quê:* art. 11 impõe hipóteses mais restritas para dados sensíveis, e “execução de contrato” não está entre elas. A melhor medida é preventiva: aviso curto junto aos campos “Detalhes” e “Onde foi?” (ex.: “Evite incluir informações sobre saúde, religião ou outros dados sensíveis.”), além da seção 3.7 da Política. Recomenda-se revisão jurídica sobre a base aplicável quando o próprio titular insere o dado espontaneamente.

**A6. Definir a controladora e o canal de contato (P1, P2).**
*Por quê:* sem controladora identificada e canal funcional, os direitos do art. 18 ficam inexercíveis. Evitar depender de e-mail institucional da UFF que pode ser desativado após a formatura.

## 4.2 Análise do aceite obrigatório no cadastro

> **Atualização de 26/11/2026:** os requisitos abaixo foram implementados no código (ainda não commitados nem publicados). A coluna “Situação antes” registra o diagnóstico original.

| Requisito | Situação antes | Implementação |
|---|---|---|
| Política acessível antes do cadastro, sem conta | Não atendido | Rota pública `/privacidade` (`src/app/privacidade/`), com link no rodapé e no formulário de cadastro |
| Checkbox obrigatório, inicialmente desmarcado | Não atendido | “Li e concordo com a Política de Privacidade” em `src/components/sign-up/page.tsx`, `defaultValues: false` |
| Cadastro impossível sem aceite | Não atendido | Validado no formulário e no servidor |
| Validação no frontend | Não atendido | `acceptPrivacyPolicy` e `declaresLegalAge` no `signUpSchema` (só o booleano `true` é aceito) |
| Validação no backend (impedir contorno via API) | Não atendido | `hooks.before` no caminho `/sign-up/email` e `databaseHooks.user.create.before` (`src/lib/auth-consent.ts`), ambos usando `getSignUpConsentError` (`src/lib/privacy-policy.ts`) |
| Liberdade de não concordar | — | Sem marcar a caixa, o cadastro não é concluído e nada é gravado |
| Registro de data/hora e versão aceita | Não atendido | Colunas `privacyPolicyAcceptedVersion`, `privacyPolicyAcceptedAt` e `ageDeclaredAt` em `user`, preenchidas pelo servidor na mesma inserção do usuário; o cliente não consegue defini-las (`input: false`) |
| Política disponível após o cadastro | Não atendido | Card “Privacidade” em Configurações e link no rodapé |
| Comunicação de alterações / novo aceite | Não atendido | **Parcial:** versão vigente em constante única (`CURRENT_PRIVACY_POLICY_VERSION`); cadastro com versão desatualizada é rejeitado. **Falta** o fluxo de novo aceite para contas existentes (itens 5 e 6 abaixo) |
| Declaração de idade (18+) | Não atendido | Segundo checkbox, separado, validado nos mesmos pontos |

*Decisões de implementação:*

1. **Colunas no `user` em vez de tabela separada.** Recomendei antes uma tabela de aceites, para guardar histórico. Na implementação, verifiquei que, no Better Auth 1.7.7, os `databaseHooks` do tipo *after* rodam depois da transação; um registro em tabela separada não seria atômico com a criação do usuário (poderia existir usuário sem aceite registrado). Gravar nas colunas do próprio usuário, via `create.before`, garante atomicidade. Custo: guarda apenas o aceite mais recente; quando houver novas versões, avaliar uma tabela de histórico.
2. **O registro é apagado junto com a conta** (está na mesma linha do usuário). A Política (itens 11.2, 16.2 e 16.3) foi ajustada para dizer isso.
3. **Nenhum IP é gravado no registro de aceite.**
4. **Defesa em profundidade:** a validação roda em dois pontos do servidor. O `databaseHooks.user.create.before` também bloqueia qualquer outra forma futura de criar usuário (ex.: login social) que não passe pelo aceite.

*Pendente:*

5. **Contas já existentes:** usuários atuais nunca viram a Política e ficam com as colunas nulas. Ao publicá-la, comunicar por e-mail e exibir aviso no primeiro acesso, pedindo o aceite da versão 1.0 — sem bloquear a exclusão de conta para quem não aceitar.
6. **Novas versões:** comparar a versão aceita com a vigente no login ou no layout do dashboard; em mudança relevante, mostrar a nova versão e pedir novo aceite.
7. **Separação de consentimentos:** se houver pesquisa (P9) ou comunicações promocionais, criar checkboxes **separados e opcionais**, nunca embutidos no aceite da Política, com registro próprio e opção de revogação em Configurações.

*Testes:* `src/lib/__tests__/privacy-policy.test.ts`, `sign-up-schema.test.ts` e `auth-consent.test.ts`. Este último executa o Better Auth real com banco em memória e comprova que o cadastro direto pela API, sem aceite, sem declaração de idade, com versão desatualizada ou com data de aceite forjada pelo cliente, é rejeitado sem criar usuário.

## 4.3 Prioridade média

**M1. Exportação de dados (R6).** Ação no servidor que gere JSON (ou CSV) com cadastro, itens e experiências da conta autenticada, acessível em Configurações. *Por quê:* art. 18, II e V; art. 19, §3º. Enquanto não existir, a Política informa o atendimento manual (já previsto na seção 15.2).

**M2. Melhorias na exclusão de conta (R7).**
- Pedir a senha (ou reautenticação) antes de excluir, para evitar exclusão por terceiro com sessão aberta.
- Apagar também os registros de `verification` cujo `identifier` corresponda ao e-mail do usuário.
- Chamar `signOut` no cliente após a exclusão para limpar o cookie.
- Considerar usar o fluxo nativo `deleteUser` do Better Auth, que já prevê verificação por senha ou e-mail [CONFIRMAR na versão instalada].
- Informar na tela de exclusão a permanência em backups (seção 11.3).

**M3. Prazo para sessões e tokens (R8).** Definir rotina (ex.: cron da Vercel) que apague sessões e verificações expiradas. Avaliar se o IP e o user agent são de fato necessários; se forem, documentar o teste de legítimo interesse (art. 10, §§ 2º e 3º). Avaliar se o art. 15 do Marco Civil da Internet (guarda de registros de acesso por 6 meses) se aplica — ele alcança provedores constituídos como pessoa jurídica com fins econômicos, o que provavelmente não é o caso hoje [CONFIRMAR com assessoria jurídica].

**M4. Transferência internacional (R12).** Baixar e arquivar os DPAs da Vercel, do Neon e do Resend; verificar se contemplam as cláusulas-padrão da ANPD (Res. CD/ANPD nº 19/2024). Se possível, escolher regiões no Brasil ou mais próximas para reduzir latência — embora isso não elimine a transferência, já que as empresas são estrangeiras.

**M5. Declaração de idade mínima no cadastro (R11).** A seção 17 fixa 18 anos, mas o cadastro ainda não pede essa declaração. Adicionar um checkbox obrigatório, inicialmente desmarcado e **separado** do aceite da Política: “Declaro ter 18 anos ou mais”. Validar no frontend (`z.literal(true)` no `signUpSchema`) e no backend, no mesmo hook do Better Auth usado para o aceite (seção 4.2, item 3), para que o cadastro direto pela API também seja bloqueado. Gravar a declaração junto com o registro de aceite.
*Por quê:* a autodeclaração é a medida proporcional ao porte e à finalidade da plataforma, sem coletar data de nascimento ou documento (princípio da necessidade, art. 6º, III). Ela não é infalível, mas mostra que o serviço não é direcionado a menores e reduz a chance de o ChoiceLog ser enquadrado como de acesso provável por crianças e adolescentes na Lei nº 15.211/2025 (ECA Digital). Essa avaliação deve ser confirmada com assessoria jurídica. A idade mínima também alinha a plataforma ao público da pesquisa do TCC: com menores, seriam exigidos o assentimento do participante e o consentimento do responsável.

**M6. Campo “Onde foi?” (R5).** Avaliar se o endereço é necessário para alguma análise. Hoje ele só é exibido, não alimenta gráficos. Se não for essencial, considerar trocá-lo por um campo mais genérico (ex.: “loja física / online”) ou deixar claro, no rótulo, que é opcional e pode ser genérico. Princípio da necessidade (art. 6º, III).

**M7. Registro das operações de tratamento (art. 37)** e **teste de legítimo interesse** em documento simples. Agentes de pequeno porte podem usar o modelo simplificado da ANPD.

**M8. Termos de Uso.** Redigir documento separado (regras de uso, responsabilidades, limitação do serviço acadêmico), sem misturar com a Política.

## 4.4 Prioridade baixa

**B1. Foto de perfil (R10).** Ou implementar o upload de fato (o que traria um novo operador, como Cloudinary, a ser incluído na Política) ou remover o seletor e o campo. Hoje o sistema grava um endereço `blob:` que não funciona após recarregar a página. Remover também a dependência `next-cloudinary`, que não é usada.

**B2. Imagens externas de itens (R9).** Avisar no formulário que a imagem é carregada do site de origem, ou fazer *proxy* pela própria aplicação, para não expor o IP do usuário a terceiros.

**B3. Mensagens de erro.** Em `resetPassword`, devolver mensagem genérica em vez de `error.message` (R13).

**B4. Tabelas sem uso.** `WishList` e `Goal` existem no schema sem funcionalidade. Quando forem ativadas, atualizar a Política. Até lá, não coletar dados nelas.

**B5. Idioma.** Os assuntos dos e-mails transacionais estão em inglês (“Verify your email”) e `<html lang="en">`. Padronizar em português melhora a clareza para o titular e a acessibilidade.

**B6. Revisar a frase de exclusão.** A tela diz “Todos os seus dados serão removidos permanentemente”. Após confirmar a política de backups, ajustar para algo como “serão removidos do sistema; cópias de segurança são apagadas em até 1 ano”, evitando promessa que o sistema não cumpre por inteiro.

---

## Limites desta análise

- Esta análise não declara conformidade integral com a LGPD. Ela aponta correspondências e lacunas entre o código lido e as obrigações legais.
- Nada foi executado: não rodei a aplicação, não inspecionei cookies reais nem consultei os painéis dos prestadores.
- Normas citadas: LGPD; Res. CD/ANPD nº 2/2022 (agentes de pequeno porte), nº 15/2024 (incidentes), nº 18/2024 (encarregado), nº 19/2024 (transferência internacional); Lei nº 12.965/2014 (Marco Civil), art. 15; Lei nº 15.211/2025 (ECA Digital). Confirme as versões vigentes antes da publicação.
