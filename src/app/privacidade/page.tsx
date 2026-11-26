import { CURRENT_PRIVACY_POLICY_VERSION } from "@/lib/privacy-policy";

// Página pública da Política de Privacidade (acessível sem login).
// O texto espelha a Parte 3 de docs/privacidade/politica-de-privacidade-choicelog.md.
// Trechos marcados com <Pending> precisam ser preenchidos ou confirmados ANTES
// de publicar em produção. Ao alterar a política de forma relevante, atualize
// CURRENT_PRIVACY_POLICY_VERSION em src/lib/privacy-policy.ts.

const CONTACT_EMAIL = "rachelbs@id.uff.br";

function Pending({ children }: { children: React.ReactNode }) {
    return (
        <mark className="rounded bg-amber-100 px-1 text-amber-900">[{children}]</mark>
    );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-24 space-y-3">
            <h2 className="pt-4 text-xl font-semibold text-neutral-950">{title}</h2>
            {children}
        </section>
    );
}

function P({ children }: { children: React.ReactNode }) {
    return <p className="leading-relaxed text-neutral-700">{children}</p>;
}

function List({ items }: { items: React.ReactNode[] }) {
    return (
        <ul className="list-disc space-y-1 pl-6 leading-relaxed text-neutral-700">
            {items.map((item, index) => (
                <li key={index}>{item}</li>
            ))}
        </ul>
    );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
    return (
        <div className="overflow-x-auto rounded-lg border border-neutral-200">
            <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="bg-neutral-50 text-neutral-900">
                    <tr>
                        {head.map((cell) => (
                            <th key={cell} className="px-3 py-2 font-semibold">{cell}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-neutral-700">
                    {rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="px-3 py-2 align-top">{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const contactLink = (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-blue-600 underline">
        {CONTACT_EMAIL}
    </a>
);

export default function PrivacyPolicyPage() {
    return (
        <main className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-28 sm:px-6">
            <article className="space-y-4 rounded-2xl bg-white p-6 shadow-lg sm:p-10">
                <header className="space-y-2 border-b border-neutral-200 pb-6">
                    <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
                        Política de Privacidade do ChoiceLog
                    </h1>
                    <p className="text-sm text-neutral-500">
                        Versão {CURRENT_PRIVACY_POLICY_VERSION} · Vigente a partir de 20/11/2026 ·
                        Última atualização: 21/11/2026
                    </p>
                </header>

                <Section id="introducao" title="1. Introdução e abrangência">
                    <P>1.1. Esta Política de Privacidade explica como o ChoiceLog trata os dados pessoais das pessoas que criam conta e usam a plataforma disponível em https://choicelog.app.br.</P>
                    <P>1.2. O ChoiceLog é uma plataforma web para registrar e analisar suas próprias experiências de consumo de produtos e serviços. A plataforma foi desenvolvida inicialmente como Trabalho de Conclusão de Curso (TCC) do curso de Sistemas de Informação da Universidade Federal Fluminense (UFF).</P>
                    <P>1.3. O ChoiceLog é de uso <strong>individual e privado</strong>: seus registros não são publicados, não existe feed, perfil público ou compartilhamento entre usuários, e a plataforma não exibe avaliações de outras pessoas.</P>
                    <P>1.4. Esta Política segue a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD) e as normas da Autoridade Nacional de Proteção de Dados (ANPD). Ela não substitui o Termo de Consentimento Livre e Esclarecido (TCLE) eventualmente usado na avaliação acadêmica, que são documentos distintos.</P>
                </Section>

                <Section id="controladora" title="2. Responsável pelo tratamento dos dados">
                    <P>2.1. A controladora dos dados pessoais tratados no ChoiceLog — isto é, quem toma as decisões sobre esse tratamento — é <strong>Rachel Barino Silva</strong>, pessoa física, desenvolvedora e mantenedora da plataforma.</P>
                    <P>2.2. A Universidade Federal Fluminense <strong>não</strong> é controladora dos dados tratados na plataforma pelo simples fato de o ChoiceLog ter sido desenvolvido no contexto de um TCC.</P>
                    <P>2.3. Contato para assuntos de privacidade: ver seção 19.</P>
                </Section>

                <Section id="dados" title="3. Dados pessoais que tratamos">
                    <P>3.1. <strong>Dados de cadastro</strong> (obrigatórios):</P>
                    <List items={[
                        "nome de usuário;",
                        "endereço de e-mail;",
                        <>senha — guardada apenas na forma de <em>hash</em>, uma transformação irreversível; nem a equipe do ChoiceLog consegue ver a sua senha;</>,
                        "registro do aceite desta Política (versão, data e hora) e da declaração de ter 18 anos ou mais.",
                    ]} />
                    <P>3.2. <strong>Dados de perfil</strong> (opcionais, informados em Configurações):</P>
                    <List items={["faixa de renda, em faixas de salários mínimos. Se você não informar, o sistema registra “prefiro não informar”."]} />
                    <P>3.3. <strong>Dados dos itens que você cadastra:</strong></P>
                    <List items={[
                        "nome do produto ou serviço;",
                        "marca ou estabelecimento;",
                        "tipo (produto ou serviço) e categoria;",
                        "endereço (URL) de uma imagem do item, se você informar.",
                    ]} />
                    <P>3.4. <strong>Dados das experiências de consumo que você registra:</strong></P>
                    <List items={[
                        "data do consumo e valor gasto;",
                        "nota de satisfação;",
                        "se você compraria novamente;",
                        "motivo do consumo e fator que influenciou a decisão (escolhidos em listas);",
                        "aspectos negativos da experiência (escolhidos em listas), se houver;",
                        "local ou endereço do consumo, se você informar;",
                        "comentários e detalhes, se você informar.",
                    ]} />
                    <P>3.5. <strong>Dados técnicos e de autenticação</strong>, gerados automaticamente:</P>
                    <List items={[
                        "identificador e validade da sessão de login;",
                        <>endereço IP e informações do navegador e do sistema operacional (<em>user agent</em>) no momento do login, associados à sessão;</>,
                        <>códigos (<em>tokens</em>) temporários de verificação de e-mail, redefinição de senha e troca de e-mail;</>,
                        <>registros técnicos (<em>logs</em>) de funcionamento gerados pelo provedor de hospedagem, que podem incluir endereço IP, data e hora das requisições e mensagens de erro.</>,
                    ]} />
                    <P>3.6. <strong>O que não coletamos:</strong> não usamos ferramentas de análise de navegação (como Google Analytics), pixels de publicidade ou rastreadores de terceiros; não pedimos CPF, data de nascimento, telefone, endereço residencial, dados bancários ou de cartão; não acessamos sua localização pelo dispositivo.</P>
                    <P>3.7. <strong>Atenção aos campos de texto livre.</strong> Os campos de comentários, local, nome do item e marca são livres. O que você registra pode revelar, direta ou indiretamente, informações pessoais sensíveis — por exemplo, compras em farmácias que indiquem condição de saúde, doações a organizações religiosas ou consumo relacionado à vida sexual. O ChoiceLog <strong>não pede</strong> esse tipo de informação e recomenda que você <strong>não a inclua</strong>. Se você incluir, ela será armazenada e exibida apenas para você, com as mesmas proteções dos demais dados, e não será usada para traçar perfis, fazer inferências ou qualquer outra finalidade.</P>
                </Section>

                <Section id="coleta" title="4. Como os dados são coletados">
                    <P>4.1. <strong>Diretamente de você</strong>, quando você se cadastra, preenche seu perfil, cadastra itens e registra experiências.</P>
                    <P>4.2. <strong>Automaticamente</strong>, quando você faz login e usa a plataforma (dados de sessão e registros técnicos).</P>
                    <P>4.3. O ChoiceLog <strong>não</strong> obtém dados sobre você de outras fontes, como redes sociais, bureaus de crédito ou parceiros comerciais.</P>
                </Section>

                <Section id="finalidades" title="5. Para que usamos os dados">
                    <P>5.1. <strong>Finalidades necessárias à prestação do serviço:</strong></P>
                    <List items={[
                        "a) criar, autenticar e gerenciar sua conta;",
                        "b) verificar seu endereço de e-mail e permitir a troca de e-mail;",
                        "c) permitir a recuperação de senha;",
                        "d) registrar, armazenar, editar e excluir seus itens e experiências;",
                        "e) exibir seu histórico individual;",
                        <>f) gerar gráficos, indicadores e análises a partir <strong>exclusivamente dos seus próprios registros</strong> — por exemplo, gasto versus satisfação, gastos ao longo do tempo e, se você informar a faixa de renda, a comparação do seu gasto com o salário mínimo;</>,
                        "g) enviar e-mails necessários ao funcionamento da conta (verificação, recuperação de senha, confirmação de troca de e-mail e confirmação de conta verificada).",
                    ]} />
                    <P>5.2. <strong>Finalidades de segurança e funcionamento:</strong> proteger sua conta e a plataforma, identificar e corrigir falhas, e encerrar sessões quando a senha é alterada ou redefinida.</P>
                    <P>5.3. <strong>Finalidades legais:</strong> atender às suas solicitações como titular de dados, comprovar a apresentação desta Política e cumprir obrigações legais ou ordens de autoridades competentes.</P>
                    <P>5.4. <strong>O que não fazemos:</strong> não vendemos dados; não usamos seus registros para publicidade, inclusive direcionada; não compartilhamos suas avaliações com marcas ou estabelecimentos; não tomamos decisões automatizadas que produzam efeitos jurídicos sobre você ou afetem seus interesses de forma significativa — os insights da plataforma são informativos e servem só a você.</P>
                    <P>5.5. <strong>Pesquisa acadêmica</strong> é uma finalidade distinta das anteriores e não é necessária para usar o ChoiceLog. Ela é tratada na seção 14 e <strong>não</strong> é autorizada pelo aceite desta Política.</P>
                </Section>

                <Section id="bases-legais" title="6. Bases legais para o tratamento">
                    <P>A LGPD só permite tratar dados pessoais com base em uma das hipóteses que ela prevê. O ChoiceLog usa as seguintes:</P>
                    <Table
                        head={["Finalidade", "Base legal"]}
                        rows={[
                            ["Criação e gestão da conta, autenticação, verificação de e-mail, recuperação de senha, registros, histórico, gráficos e análises, e-mails transacionais (itens 5.1 “a” a “g”)", <><strong>Execução de contrato</strong> ou de procedimentos preliminares a ele, a pedido do titular (art. 7º, V). Sem esses dados não é possível prestar o serviço que você solicitou.</>],
                            ["Faixa de renda", <><strong>Execução de contrato</strong> (art. 7º, V): o dado é opcional e só é usado para gerar o indicador que você vê. Você pode removê-lo a qualquer momento escolhendo “prefiro não informar”.</>],
                            ["Segurança: registro de IP e navegador nas sessões, logs técnicos", <><strong>Legítimo interesse</strong> (art. 7º, IX) em proteger as contas e a plataforma, limitado ao estritamente necessário. Você pode se opor (seção 15).</>],
                            ["Registro do aceite desta Política e da declaração de idade", <><strong>Exercício regular de direitos</strong> (art. 7º, VI) e demonstração do cumprimento da LGPD (art. 6º, X).</>],
                            ["Atendimento dos direitos do titular e cumprimento de obrigações legais", <><strong>Cumprimento de obrigação legal ou regulatória</strong> (art. 7º, II).</>],
                            ["Defesa em processos judiciais, administrativos ou arbitrais", <><strong>Exercício regular de direitos</strong> (art. 7º, VI).</>],
                            ["Pesquisa acadêmica com dados identificáveis, se vier a ocorrer", <><strong>Consentimento</strong> específico e destacado (art. 7º, I, e art. 11, I, quando houver dado sensível), obtido separadamente — ver seção 14.</>],
                        ]}
                    />
                    <P>6.1. O ChoiceLog <strong>não</strong> usa o consentimento como base legal para as finalidades necessárias à prestação do serviço. A concordância com esta Política, exigida no cadastro, não é o mesmo que consentimento — ver seção 7.</P>
                </Section>

                <Section id="aceite" title="7. Ciência e aceite da Política de Privacidade">
                    <P>7.1. Antes de criar sua conta, você pode ler esta Política na íntegra, sem precisar estar cadastrado. Ela fica disponível permanentemente em https://choicelog.app.br/privacidade, inclusive depois do cadastro.</P>
                    <P>7.2. Para criar uma conta, você precisa marcar a caixa em que declara <strong>ter lido e concordar com esta Política de Privacidade</strong>. A caixa vem desmarcada. Se você não concordar, basta não marcá-la: o cadastro não será concluído e nenhum dado seu será armazenado.</P>
                    <P>7.3. Registramos a data, a hora e a versão da Política que você aceitou, para comprovar que ela foi apresentada a você.</P>
                    <P>7.4. <strong>O que o aceite significa — e o que não significa.</strong> O aceite registra que você teve acesso a esta Política e conhece as regras de tratamento dos seus dados. Ele <strong>não</strong> é:</P>
                    <List items={[
                        "uma autorização genérica, irrestrita ou irrevogável para qualquer uso dos seus dados;",
                        "o consentimento previsto na LGPD como base legal — as bases legais de cada finalidade estão na seção 6;",
                        "uma renúncia a qualquer dos seus direitos como titular (seção 15).",
                    ]} />
                    <P>7.5. Qualquer tratamento que dependa do seu consentimento — como a participação em pesquisa acadêmica com dados identificáveis ou o recebimento de comunicações promocionais — será solicitado <strong>separadamente</strong>, de forma específica e destacada, poderá ser recusado sem prejuízo do uso da plataforma e poderá ser revogado a qualquer momento.</P>
                    <P>7.6. Quando esta Política for alterada de forma relevante, você será avisado e, conforme a natureza da mudança, poderá ser solicitado um novo aceite (seção 18).</P>
                </Section>

                <Section id="cookies" title="8. Cookies e tecnologias semelhantes">
                    <P>8.1. O ChoiceLog usa <strong>apenas cookies estritamente necessários</strong> ao login. Não usamos cookies de análise, de publicidade ou de terceiros.</P>
                    <Table
                        head={["Cookie", "Finalidade", "Duração"]}
                        rows={[
                            [<>Cookie de sessão do Better Auth</>, <>Manter você conectado e identificar sua sessão com segurança. É inacessível a scripts da página (<em>HttpOnly</em>).</>, "Até 7 dias se você marcar “Lembrar de mim” (renovado a cada dia de uso); caso contrário, até você fechar o navegador."],
                            [<>Cookie de preferência “não lembrar”</>, "Registrar que você não marcou “Lembrar de mim”", "Sessão do navegador"],
                        ]}
                    />
                    <P>8.2. Como esses cookies são indispensáveis ao funcionamento da conta, não há opção de desativá-los na plataforma. Se você bloqueá-los no navegador, não conseguirá fazer login.</P>
                    <P>8.3. <strong>Imagens de itens:</strong> se você informar o endereço de uma imagem hospedada em outro site, seu navegador buscará a imagem diretamente nesse site ao exibir o item. Esse site poderá receber seu endereço IP e dados do navegador, conforme as regras dele próprio. O ChoiceLog não controla esse tratamento.</P>
                </Section>

                <Section id="compartilhamento" title="9. Compartilhamento de dados com terceiros">
                    <P>9.1. O ChoiceLog <strong>não vende, aluga ou cede</strong> seus dados e não os compartilha para fins de publicidade.</P>
                    <P>9.2. Para funcionar, a plataforma usa prestadores de serviços de tecnologia que tratam dados em nome da controladora (operadores), apenas para as finalidades desta Política:</P>
                    <Table
                        head={["Prestador", "Serviço", "Dados envolvidos"]}
                        rows={[
                            ["Vercel Inc.", "Hospedagem e execução da aplicação", <>Todos os dados que trafegam entre seu navegador e a plataforma; registros técnicos (<em>logs</em>)</>],
                            ["Neon Inc.", "Banco de dados PostgreSQL gerenciado", "Todos os dados armazenados na plataforma"],
                            [<>Resend</>, "Envio de e-mails transacionais", "Nome de usuário, e-mail e conteúdo das mensagens (incluindo links de verificação e de redefinição de senha)"],
                        ]}
                    />
                    <P>9.3. Os dados também poderão ser compartilhados quando houver obrigação legal, ordem judicial ou requisição de autoridade competente, limitados ao exigido.</P>
                    <P>9.4. As bibliotecas de software usadas na construção da plataforma (por exemplo, Next.js, React, Prisma e Better Auth) funcionam dentro da própria aplicação e <strong>não</strong> enviam seus dados às organizações que as mantêm.</P>
                </Section>

                <Section id="transferencia-internacional" title="10. Transferência internacional de dados">
                    <P>10.1. Os prestadores listados na seção 9 são empresas sediadas nos Estados Unidos, e seus servidores podem estar localizados fora do Brasil. As regiões atualmente utilizadas são: hospedagem; banco de dados; envio de e-mails.</P>
                    <P>10.2. Essa transferência é feita com base em cláusulas-padrão contratuais aprovadas pela ANPD (Resolução CD/ANPD nº 19/2024) incorporadas aos contratos dos prestadores, ou outro mecanismo do art. 33 da LGPD, e os prestadores se comprometem contratualmente a adotar medidas de segurança e a tratar os dados apenas conforme as instruções da controladora.</P>
                    <P>10.3. Você pode solicitar mais informações sobre essas transferências pelo canal da seção 19.</P>
                </Section>

                <Section id="retencao" title="11. Armazenamento e período de retenção">
                    <P>11.1. Seus dados ficam armazenados <strong>enquanto sua conta existir</strong>. Você pode editar ou excluir itens e experiências a qualquer momento.</P>
                    <P>11.2. Prazos específicos:</P>
                    <Table
                        head={["Dado", "Prazo"]}
                        rows={[
                            ["Tokens de verificação de e-mail e de redefinição de senha", <>Válidos por 30 minutos;</>],
                            ["Sessões (incluindo IP e navegador)", <>Válidas por até 7 dias;</>],
                            ["Registros técnicos do provedor de hospedagem",],
                            ["Registros de envio de e-mail no Resend",],
                            ["Registro do aceite desta Política e da declaração de idade", "Enquanto a conta existir; é apagado junto com a conta (seção 16)"],
                        ]}
                    />
                    <P>11.3. <strong>Após a exclusão da conta</strong>, os dados são apagados imediatamente do banco de dados em uso (seção 16). Cópias de segurança (<em>backups</em>) do banco de dados podem conter seus dados por até <strong>1 (um) ano</strong> contado da data em que a cópia foi feita, prazo após o qual são eliminadas. Durante esse período, as cópias ficam com acesso restrito e não são usadas para nenhuma finalidade, exceto a recuperação da plataforma em caso de falha grave. Se for preciso restaurar uma cópia, os dados de contas já excluídas serão apagados novamente antes de a plataforma voltar a funcionar.</P>
                    <P>11.4. <strong>Continuidade da plataforma após o TCC.</strong> Depois da conclusão do Trabalho de Conclusão de Curso, o ChoiceLog poderá continuar disponível e receber melhorias e novas funcionalidades. Você poderá:</P>
                    <List items={[
                        "a) continuar usando a plataforma normalmente, com seus registros preservados; ou",
                        "b) excluir sua conta a qualquer momento, o que apaga todos os seus dados conforme a seção 16.",
                    ]} />
                    <P>Novas funcionalidades que envolvam novos tipos de dados, novas finalidades ou novos prestadores de serviço serão comunicadas conforme a seção 18. Se a plataforma vier a ser desativada, os usuários serão avisados por e-mail com antecedência razoável de 30 dias, para que possam solicitar uma cópia dos seus dados, e todos os dados serão eliminados ao final, ressalvados os backups pelo prazo do item 11.3.</P>
                </Section>

                <Section id="seguranca" title="12. Segurança e proteção dos dados">
                    <P>12.1. O ChoiceLog adota as seguintes medidas, compatíveis com o porte da plataforma:</P>
                    <List items={[
                        "conexão criptografada (HTTPS) entre seu navegador e a plataforma;",
                        <>senhas armazenadas apenas como <em>hash</em>;</>,
                        "exigência de senha com no mínimo 8 caracteres, incluindo letra maiúscula, letra minúscula, número e caractere especial;",
                        "verificação obrigatória do e-mail antes do primeiro acesso;",
                        "links de verificação e de redefinição de senha que expiram em 30 minutos;",
                        "encerramento das demais sessões quando a senha é alterada ou redefinida;",
                        "controle de acesso: cada consulta, alteração ou exclusão de dados é vinculada à conta autenticada, de modo que um usuário não acessa os registros de outro;",
                        "uso de prestadores de infraestrutura que mantêm seus próprios programas de segurança.",
                    ]} />
                    <P>12.2. <strong>Nenhum sistema é totalmente seguro.</strong> Apesar dessas medidas, não é possível garantir segurança absoluta contra falhas, acessos indevidos ou ataques. Proteja sua senha, não a reutilize em outros serviços e encerre a sessão em dispositivos compartilhados.</P>
                    <P>12.3. Em caso de incidente de segurança que possa acarretar risco ou dano relevante aos titulares, a controladora comunicará a ANPD e os titulares afetados, nos termos do art. 48 da LGPD e da regulamentação da ANPD.</P>
                </Section>

                <Section id="privacidade-registros" title="13. Privacidade das experiências e análises individuais">
                    <P>13.1. Suas experiências, avaliações, comentários, gráficos e insights são visíveis <strong>somente para você</strong>, depois de autenticado. Não há perfil público, feed, ranking, nem exibição das suas avaliações para outros usuários, marcas ou estabelecimentos.</P>
                    <P>13.2. Os gráficos e indicadores são calculados apenas com os seus próprios registros. Os seus dados não são combinados com os de outros usuários para gerar os seus insights.</P>
                    <P>13.3. <strong>Confidencialidade não é anonimato.</strong> Seus registros estão associados à sua conta, que contém seu e-mail. Eles são confidenciais — protegidos contra acesso de outros usuários —, mas <strong>não</strong> são anônimos. Também não são pseudonimizados: tecnicamente, é possível saber a qual conta cada registro pertence. A controladora e os prestadores de infraestrutura podem ter acesso técnico ao banco de dados, o que só ocorre quando necessário para manutenção, segurança, atendimento de solicitações suas ou cumprimento de obrigação legal.</P>
                </Section>

                <Section id="pesquisa" title="14. Tratamento de dados para fins acadêmicos e científicos">
                    <P>14.1. Usar o ChoiceLog <strong>não implica</strong> participar de pesquisa acadêmica. O aceite desta Política <strong>não autoriza</strong> o uso dos seus dados em pesquisa.</P>
                    <P>14.2.</P>
                    <P><strong>Opção A — sem uso em pesquisa:</strong> Os dados tratados na plataforma não são usados em pesquisa acadêmica. Se isso mudar, esta Política será atualizada e seu consentimento específico será solicitado antes de qualquer uso de dados identificáveis.</P>
                    <List items={[
                        <>a) na forma <strong>anonimizada</strong>, isto é, de modo que não seja possível, por meios técnicos razoáveis, identificar você — caso em que deixam de ser dados pessoais (art. 12 da LGPD); ou</>,
                        <>b) com dados identificáveis, <strong>apenas se você der consentimento específico</strong>, por meio de Termo de Consentimento Livre e Esclarecido (TCLE) separado, que descreverá a pesquisa, os dados envolvidos, os responsáveis e a forma de divulgação dos resultados. Você pode recusar ou revogar esse consentimento a qualquer momento, sem prejuízo do uso da plataforma.</>,
                    ]} />
                    <P>14.3. Resultados de pesquisa serão divulgados apenas de forma agregada ou anonimizada.</P>
                </Section>

                <Section id="direitos" title="15. Seus direitos como titular de dados">
                    <P>15.1. A LGPD (art. 18) garante a você:</P>
                    <List items={[
                        <>a) <strong>confirmação</strong> de que tratamos seus dados;</>,
                        <>b) <strong>acesso</strong> aos seus dados;</>,
                        <>c) <strong>correção</strong> de dados incompletos, inexatos ou desatualizados;</>,
                        <>d) <strong>anonimização, bloqueio ou eliminação</strong> de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;</>,
                        <>e) <strong>portabilidade</strong> dos dados a outro fornecedor de serviço, conforme regulamentação da ANPD;</>,
                        <>f) <strong>eliminação</strong> dos dados tratados com base no seu consentimento, quando houver;</>,
                        <>g) <strong>informação</strong> sobre com quem compartilhamos seus dados;</>,
                        <>h) <strong>informação</strong> sobre a possibilidade de não consentir e suas consequências, quando o consentimento for solicitado;</>,
                        <>i) <strong>revogação do consentimento</strong>, quando houver;</>,
                        <>j) <strong>oposição</strong> a tratamento realizado com base em legítimo interesse, se você entender que ele descumpre a LGPD;</>,
                        <>k) <strong>revisão</strong> de decisões tomadas unicamente com base em tratamento automatizado, se vierem a existir;</>,
                        <>l) <strong>petição</strong> à ANPD (https://www.gov.br/anpd) contra a controladora.</>,
                    ]} />
                    <P>15.2. <strong>Como exercer seus direitos:</strong></P>
                    <List items={[
                        <><strong>Pela própria plataforma:</strong> você pode consultar e corrigir nome de usuário e faixa de renda, trocar e-mail e senha em Configurações; consultar, editar e excluir itens e experiências; e excluir sua conta (seção 16).</>,
                        <><strong>Pelo canal de privacidade</strong> (seção 19): para os demais pedidos — por exemplo, receber uma cópia dos seus dados, já que a plataforma ainda não oferece exportação automática.</>,
                    ]} />
                    <P>15.3. Responderemos em até 15 dias. Para proteger sua conta, poderemos pedir que a solicitação seja enviada a partir do e-mail cadastrado ou que você confirme sua identidade. Os pedidos são gratuitos.</P>
                </Section>

                <Section id="exclusao" title="16. Exclusão da conta e dos dados pessoais">
                    <P>16.1. Você pode excluir sua conta a qualquer momento em <strong>Configurações &gt; Segurança &gt; Excluir conta</strong>. A plataforma pede uma confirmação antes de concluir.</P>
                    <P>16.2. Ao confirmar, são apagados imediatamente do banco de dados em uso: seus dados de cadastro e perfil, senha, sessões, registro de aceite desta Política, itens, experiências e demais registros vinculados à conta. A exclusão <strong>não pode ser desfeita</strong>.</P>
                    <P>16.3. Após a exclusão, podem permanecer, pelos prazos da seção 11: cópias de segurança do banco de dados, por até 1 (um) ano; registros técnicos e de envio de e-mail mantidos pelos prestadores; e tokens de verificação ainda não removidos.</P>
                    <P>16.4. Se você não conseguir acessar sua conta, pode pedir a exclusão pelo canal da seção 19, a partir do e-mail cadastrado.</P>
                </Section>

                <Section id="criancas" title="17. Crianças e adolescentes">
                    <P>17.1. O ChoiceLog é destinado exclusivamente a pessoas com <strong>18 anos ou mais</strong>. A plataforma não é direcionada a crianças nem a adolescentes e não trata intencionalmente dados pessoais de menores de 18 anos.</P>
                    <P>17.2. Ao criar a conta, você declara ter 18 anos ou mais. O ChoiceLog não solicita documento de identidade nem data de nascimento para comprovar a idade, em respeito ao princípio da necessidade; por isso, a veracidade dessa declaração é de responsabilidade de quem se cadastra.</P>
                    <P>17.3. Se a controladora tomar conhecimento de que uma conta pertence a pessoa com menos de 18 anos, a conta e todos os dados vinculados serão eliminados, conforme a seção 16.</P>
                    <P>17.4. Pais ou responsáveis que identificarem uma conta de criança ou adolescente podem pedir a eliminação pelo canal da seção 19.</P>
                </Section>

                <Section id="alteracoes" title="18. Alterações nesta Política">
                    <P>18.1. Esta Política pode ser atualizada para refletir mudanças na plataforma, na legislação ou nos prestadores de serviço. Cada versão terá número e data.</P>
                    <P>18.2. Alterações <strong>relevantes</strong> — como novas finalidades, novos tipos de dados, novos prestadores ou mudanças na forma de compartilhamento — serão comunicadas por e-mail e/ou aviso na plataforma antes de entrarem em vigor. Quando a mudança exigir, será solicitado novo aceite ou, se a nova finalidade depender de consentimento, um consentimento específico.</P>
                    <P>18.3. Alterações que apenas corrigem redação ou atualizam contatos serão publicadas nesta página com nova data.</P>
                    <P>18.4. Versões anteriores poderão ser solicitadas pelo canal da seção 19.</P>
                </Section>

                <Section id="contato" title="19. Contato sobre privacidade">
                    <P>19.1. Para dúvidas, solicitações e exercício de direitos relacionados a dados pessoais:</P>
                    <List items={[
                        <><strong>Responsável:</strong> Rachel Barino Silva</>,
                        <><strong>E-mail:</strong> {contactLink}</>,
                        <Pending key="encarregado">CONFIRMAR: indicar encarregado, ou informar que a controladora atua como agente de tratamento de pequeno porte, nos termos da Resolução CD/ANPD nº 2/2022, e mantém este canal de comunicação com os titulares</Pending>,
                    ]} />
                    <P>19.2. Você também pode apresentar petição à Autoridade Nacional de Proteção de Dados: https://www.gov.br/anpd.</P>
                </Section>

                <Section id="vigencia" title="20. Vigência e última atualização">
                    <P>Versão {CURRENT_PRIVACY_POLICY_VERSION}, vigente a partir de 21/11/2026. Última atualização em 22/11/2026.</P>
                </Section>
            </article>
        </main>
    );
}
