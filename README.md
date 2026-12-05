# ServeCE

**Conectando clientes a profissionais autônomos de Sobral e região.**

O ServeCE é uma plataforma web de divulgação e contratação de serviços locais, desenvolvida na disciplina de Engenharia de Software da Universidade Federal do Ceará (UFC), Campus de Sobral. O sistema reúne anúncios, perfis profissionais, filtros de busca, histórico de contratações e avaliações, facilitando o encontro entre quem precisa de um serviço e quem o oferece.

> Projeto acadêmico em desenvolvimento. Este manual descreve as funcionalidades implementadas na versão integrada da branch `develop`; não representa uma certificação de que todos os fluxos foram homologados para produção.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Manual do usuário](#manual-do-usuário)
  - [Primeiro acesso e conta](#1-primeiro-acesso-e-conta)
  - [Cliente](#2-cliente)
  - [Prestador de serviços](#3-prestador-de-serviços)
  - [Administrador](#4-administrador)
  - [Dúvidas frequentes](#5-dúvidas-frequentes)
- [Instalação e execução local](#instalação-e-execução-local)
- [Tecnologias e arquitetura](#tecnologias-e-arquitetura)
- [Testes](#testes)
- [Desenvolvimento e contribuição](#desenvolvimento-e-contribuição)
- [Limitações e evolução](#limitações-e-evolução)

## Funcionalidades

| Público | Funcionalidades |
| --- | --- |
| Visitante | Explorar o catálogo, pesquisar serviços, aplicar filtros e consultar perfis e avaliações públicas. |
| Cliente | Criar conta, contratar serviços, acessar o contato do prestador após confirmação, acompanhar o histórico, confirmar atendimento e avaliar contratações concluídas. |
| Prestador | Criar e editar perfil profissional, publicar e gerenciar anúncios, consultar pedidos recebidos e confirmar atendimentos. |
| Administrador | Acompanhar indicadores, gerenciar categorias, bloquear/desbloquear usuários e moderar anúncios. |

Uma mesma conta comum pode atuar como cliente e prestador, desde que tenha um perfil profissional para anunciar serviços. O acesso administrativo é reservado a contas autorizadas.

## Manual do usuário

Este manual considera o sistema já em execução. Se você ainda não preparou o ambiente, siga a seção [Instalação e execução local](#instalação-e-execução-local). No ambiente local, acesse [http://localhost:3000](http://localhost:3000) pelo navegador.

### 1. Primeiro acesso e conta

#### Criar uma conta

1. Na página inicial, selecione **Criar Conta**.
2. Informe o nome completo, o e-mail e a senha.
3. Digite a mesma senha no campo de confirmação. A senha deve ter pelo menos oito caracteres e no máximo 72 bytes em UTF-8 (acentos e emojis podem ocupar mais de um byte).
4. Se desejar anunciar serviços, marque **Quero também prestar serviços**. Essa opção é facultativa; o perfil profissional poderá ser criado posteriormente no painel.
5. Confira o aviso de aceite apresentado na tela. Os Termos de Uso e a Política de Privacidade ainda não estão disponíveis na versão acadêmica; utilize apenas dados de teste.
6. Clique em **Criar conta**. Após o cadastro bem-sucedido, o sistema inicia a sessão automaticamente.

#### Entrar e sair

1. Selecione **Entrar** na página inicial.
2. Digite o e-mail e a senha cadastrados. Use **Mostrar** ou **Ocultar** para conferir a senha, se necessário.
3. Clique em **Entrar** e aguarde a confirmação.
4. Para acessar as funções da conta, selecione **Meu Painel**. Para encerrar a sessão, clique em **Sair**.

#### Atualizar dados pessoais

1. Acesse **Meu Painel → Minha Conta**.
2. Atualize o nome, o e-mail ou o telefone principal.
3. Digite o telefone com DDD, utilizando somente números (10 a 15 dígitos).
4. Selecione **Atualizar Dados**.

O telefone principal é necessário para publicar anúncios pelo painel e possibilitar o contato após uma contratação.

### 2. Cliente

#### Encontrar e comparar serviços

1. Abra **Explorar Serviços**, mesmo sem estar autenticado.
2. Digite um termo de pesquisa, como “eletricista” ou “instalação de tomadas”.
3. Se desejar, escolha uma categoria e filtre por cidade, bairro ou faixa de preço.
4. Use **Ordenar por** para escolher entre mais recentes, menor preço, maior preço ou melhor avaliação.
5. Navegue pelos resultados com **Anterior** e **Próxima**, quando houver mais de uma página. Use **Limpar** para remover os filtros.
6. Clique em **Ver perfil** para consultar os serviços oferecidos, a apresentação do profissional, a média das notas e as avaliações disponíveis.

O valor exibido é um preço de referência. Anúncios sem valor informado aparecem como **A combinar** e não entram em resultados quando uma faixa de preço é aplicada.

#### Contratar um serviço

1. No catálogo, encontre o anúncio desejado e clique em **Ver detalhes**. Também é possível iniciar a contratação pelo perfil público.
2. Confira o serviço, o prestador, a descrição e o preço.
3. Selecione **Confirmar contratação e liberar telefone** e confirme a operação.
4. Se não estiver autenticado, entre na conta e retorne ao serviço para concluir a solicitação.
5. Após o registro bem-sucedido, clique no link para conversar com o prestador pelo WhatsApp.
6. Combine diretamente com o profissional os detalhes, o horário e o valor do atendimento.

O contato não fica disponível publicamente antes da contratação. O ServeCE registra a solicitação, mas não processa pagamentos nem realiza a negociação pelo usuário. Uma conta não pode contratar seu próprio anúncio. Uma solicitação ainda pendente para o mesmo serviço é reutilizada, evitando duplicidade.

#### Acompanhar o histórico e confirmar o atendimento

1. Acesse **Meu Painel → Minhas Contratações**.
2. Consulte os pedidos, os indicadores de status e as confirmações das duas partes.
3. Use a pesquisa e o filtro de status para localizar uma contratação.
4. Após o atendimento, selecione **Sim, fui atendido** ou **Não fui atendido**, conforme o que realmente ocorreu, e confirme sua resposta.

| Status | Significado |
| --- | --- |
| Aguardando confirmação | A contratação foi registrada e ainda falta a confirmação de uma ou das duas partes. |
| Atendido | Cliente e prestador confirmaram a realização do serviço. |
| Não atendido | Uma das partes informou que o serviço não foi realizado. |

Uma resposta positiva não conclui o atendimento sozinha: é necessária a confirmação das duas partes. Uma contratação marcada como não atendida não pode ser reaberta por uma confirmação positiva.

#### Avaliar um profissional

1. Em **Minhas Contratações**, localize uma contratação com status **Atendido**.
2. No formulário de avaliação, selecione uma nota de 1 a 5.
3. Se desejar, escreva um comentário sobre o atendimento (até 2.000 caracteres).
4. Clique em **Enviar avaliação**.

Somente o cliente da contratação pode avaliá-la, uma única vez, após ambas as confirmações. As avaliações públicas contribuem para a reputação do profissional; avaliações totalmente ocultas pela moderação não entram no cálculo da média pública.

### 3. Prestador de serviços

#### Criar ou editar o perfil profissional

1. Entre na sua conta e cadastre o telefone principal em **Minha Conta**.
2. Acesse **Meu Painel → Meus Serviços & Perfil**.
3. Caso ainda não tenha perfil, clique em **Criar perfil profissional**.
4. Informe o nome profissional ou comercial e uma descrição de sua experiência e especialidades.
5. Clique em **Salvar Perfil Profissional**.
6. Para editar posteriormente, altere os campos e salve novamente. Utilize **Visibilidade do Perfil** para ativá-lo ou ocultá-lo temporariamente.

Cada conta pode possuir apenas um perfil profissional. O botão **Ver Meu Crachá**, quando disponível, permite visualizar seu perfil público.

#### Publicar um anúncio

Com o perfil profissional ativo e o telefone principal cadastrado:

1. Em **Meus Serviços & Perfil**, clique em **+ Novo Serviço**.
2. Preencha o formulário.

| Campo | Exemplo | Obrigatório na interface |
| --- | --- | --- |
| Título do Serviço | Instalação de tomadas | Sim |
| Categoria | Eletricista | Sim |
| Valor Mínimo (R$) | 80,00 | Não |
| Cidade | Sobral | Sim |
| Bairro | Centro | Não |
| Descrição | Instalação e manutenção residencial | Não |

3. Clique em **Publicar anúncio**.
4. Confira o registro na seção **Meus anúncios** e, estando ativo e apto à publicação, no catálogo.

Se não houver preço definido, deixe o campo de valor em branco para exibir **A combinar**. Use apenas categorias ativas e mantenha suas informações atualizadas.

#### Gerenciar anúncios

Na seção **Meus anúncios**, escolha a operação desejada:

| Ação | Resultado |
| --- | --- |
| Editar anúncio | Abre o formulário preenchido. Altere os dados e selecione **Salvar alterações**. |
| Cancelar | Fecha a edição sem salvar as alterações. |
| Pausar anúncio | Retira temporariamente o anúncio do catálogo. |
| Reativar anúncio | Volta a disponibilizar o anúncio, desde que as condições de publicação sejam atendidas. |
| Remover | Solicita confirmação e retira o anúncio da listagem e do catálogo, preservando o histórico de contratações e avaliações. |

O painel apresenta a quantidade de anúncios cadastrados, ativos e pausados. Apenas anúncios ativos vinculados a contas, perfis e categorias ativos, com contato válido, aparecem no catálogo público.

#### Acompanhar pedidos recebidos

1. Acesse **Meu Painel → Pedidos Recebidos**.
2. Identifique o serviço solicitado e acompanhe o status de cada contratação.
3. Após a realização do serviço, selecione **Sim, realizei o serviço** ou **Não realizei o serviço** e confirme a resposta.
4. Se a confirmação for positiva, aguarde a confirmação do cliente, caso ainda esteja pendente.

A avaliação somente ficará disponível ao cliente após a conclusão confirmada por ambas as partes.

### 4. Administrador

O painel administrativo exige uma conta previamente autorizada. O cadastro comum não concede privilégios de administração.

1. Entre com a conta administrativa.
2. Abra **Meu Painel → Administração** (ou acesse [o painel local](http://localhost:3000/pages/admin.html)).
3. Utilize as seções abaixo.

| Seção | Operações |
| --- | --- |
| Visão geral | Consultar indicadores e atualizar os dados do sistema. |
| Categorias | Adicionar categorias, editar o nome, ativar ou desativar registros. |
| Usuários | Pesquisar, filtrar e bloquear ou desbloquear contas comuns. |
| Moderação de anúncios | Pesquisar e filtrar anúncios; ativar, pausar ou remover registros. |

Desativar uma categoria não apaga os anúncios vinculados, mas os oculta do catálogo enquanto a categoria estiver inativa. O bloqueio impede o acesso autenticado da conta afetada. Contas administrativas não podem ser bloqueadas por esse painel. A moderação de anúncios preserva o histórico de contratações.

### 5. Dúvidas frequentes

| Situação | Orientação |
| --- | --- |
| Não consigo publicar um anúncio. | Verifique se possui um perfil profissional ativo, telefone principal cadastrado e categoria ativa. |
| Meu anúncio não aparece no catálogo. | Confira o status do anúncio, do perfil e da categoria, o telefone e os filtros aplicados. |
| Não encontro determinado serviço. | Limpe os filtros e tente outro termo de pesquisa. |
| Não consigo ver o telefone do prestador. | Entre na conta e confirme a contratação. |
| Não consigo avaliar. | Confira se o atendimento foi confirmado pelas duas partes e se você ainda não enviou uma avaliação. |
| Minha sessão expirou. | Entre novamente na conta para continuar. |
| O e-mail já está cadastrado. | Utilize a conta existente ou outro e-mail. |
| Esqueci minha senha. | A recuperação automática de senha ainda não está disponível. |
| Não consigo acessar a administração. | Essa área é restrita a contas com autorização administrativa. |

Em telas menores, utilize o menu de navegação mobile para acessar as páginas. Em caso de falha de conexão, confira a disponibilidade do servidor e tente novamente após a mensagem de erro.

## Instalação e execução local

Esta seção é destinada à equipe de desenvolvimento e a quem deseja executar a aplicação em seu computador.

### Pré-requisitos

- Git.
- Node.js 20 ou superior e npm.
- MySQL Server 8 ou superior.
- MySQL Workbench (opcional, recomendado para executar os scripts SQL).
- Navegador web.

### 1. Obter o código

```bash
git clone https://github.com/Davi-Guedes/ServeCE.git
cd ServeCE
git switch develop
```

Se o repositório já estiver clonado, atualize a branch `develop` com `git pull origin develop` após verificar se não existem alterações locais pendentes.

### 2. Preparar o banco de dados

Em uma instalação nova, execute no MySQL os scripts:

1. [database/01_schema.sql](database/01_schema.sql) — criação do schema e das tabelas.
2. [database/02_seed.sql](database/02_seed.sql) — dados fictícios opcionais para demonstração.
3. [database/03_Consultas.sql](database/03_Consultas.sql) — consultas de conferência opcionais.

> **Atenção:** o script `01_schema.sql` apaga e recria as tabelas. Se já houver dados que precisam ser preservados, faça backup e aplique apenas as migrações pendentes, em ordem, conforme o [guia do banco de dados](database/README.md). Não execute o seed repetidamente em um banco existente.

### 3. Configurar o ambiente

No Windows (PowerShell):

```powershell
cd backend
Copy-Item .env.example .env
```

No Linux ou macOS, utilize `cp .env.example .env` dentro da pasta `backend`. Se já possuir um arquivo `.env`, mantenha sua configuração e ajuste somente o necessário.

Edite o arquivo `backend/.env` de acordo com seu MySQL:

```dotenv
PORT=3000
FRONTEND_ORIGIN=http://localhost:5500
DB_HOST=localhost
DB_PORT=3306
DB_NAME=servece
DB_USER=root
DB_PASSWORD=
JWT_SECRET=
```

Preencha `DB_USER` e `DB_PASSWORD` com as credenciais locais. Gere um segredo aleatório para o JWT (mínimo de 32 bytes):

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Cole o resultado em `JWT_SECRET`. Não compartilhe o arquivo `.env` nem o envie ao GitHub.

### 4. Instalar dependências, verificar conexão e iniciar

Na pasta `backend`:

```bash
npm ci
npm run db:check
npm start
```

Se o PowerShell bloquear a execução de `npm.ps1`, use os equivalentes:

```powershell
npm.cmd ci
npm.cmd run db:check
npm.cmd start
```

Acesse [http://localhost:3000](http://localhost:3000). O Express serve o front-end e a API na mesma origem, portanto não é necessário iniciar o Live Server. A rota [http://localhost:3000/api/health](http://localhost:3000/api/health) permite conferir se a API está respondendo. A conexão com o banco é verificada separadamente por `npm run db:check`.

Se precisar de uma conta administrativa em um ambiente de desenvolvimento, consulte o procedimento de autorização no [README do back-end](backend/README.md). Não utilize credenciais de produção ou dados pessoais reais em demonstrações.

## Tecnologias e arquitetura

| Camada | Tecnologia |
| --- | --- |
| Front-end | HTML, CSS e JavaScript |
| Back-end | Node.js e Express |
| Banco de dados | MySQL 8+ |
| Comunicação | API REST sobre HTTP, com JSON |
| Autenticação | JWT em cookie HttpOnly, hash de senhas com bcryptjs |
| Validação | Zod |
| Testes | Test runner nativo do Node.js (`node --test`) |
| Versionamento | Git e GitHub |

O back-end utiliza uma arquitetura monolítica modular, com separação de responsabilidades:

```text
Navegador → API HTTP → Routes → Controller → Service → Repository → MySQL
```

Os módulos abrangem autenticação, usuários, perfis, categorias, serviços, contratações, avaliações e administração. A autenticação, a validação dos dados e as restrições de negócio são aplicadas no servidor; chaves, restrições e gatilhos do banco reforçam a integridade das informações.

### Estrutura do repositório

```text
ServeCE/
├── backend/
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   ├── common/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── profiles/
│   │   ├── categories/
│   │   ├── services/
│   │   ├── contracts/
│   │   ├── reviews/
│   │   └── admin/
│   ├── tests/
│   ├── package.json
│   ├── .env.example
│   └── README.md
├── frontend/
│   ├── index.html
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── pages/
├── database/
│   ├── 01_schema.sql
│   ├── 02_seed.sql
│   ├── 03_Consultas.sql
│   ├── migrations/
│   └── README.md
└── README.md
```

Para informações técnicas sobre endpoints e regras de negócio, consulte o [README do back-end](backend/README.md). Para instalação e atualização do banco, consulte o [README do banco de dados](database/README.md).

## Testes

Com as dependências instaladas, execute na pasta `backend`:

```bash
npm test
```

No PowerShell, também é possível usar `npm.cmd test`.

Para uma verificação funcional integrada, utilize duas contas de teste em sessões separadas:

1. Configure o perfil e o telefone do prestador e publique um anúncio.
2. Na conta do cliente, pesquise o anúncio, consulte os detalhes e confirme a contratação.
3. Confirme o atendimento nas duas contas e registre uma avaliação pelo cliente.
4. Confira o histórico e a reputação pública.
5. Verifique os filtros, as operações de anúncios, a sessão, a responsividade e as permissões administrativas.

Não utilize dados reais para os testes. A execução da suíte automatizada não substitui a validação manual e de integração da versão completa.

## Desenvolvimento e contribuição

A branch `develop` concentra a integração das funcionalidades. Crie branches específicas a partir dela, faça commits pequenos, execute os testes pertinentes e abra um pull request para revisão da equipe. A integração em `main` deve ocorrer pelo fluxo de entrega acordado pelo grupo.

Utilize Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:` ou `style:`.

Nunca versione senhas, tokens ou arquivos `.env`. Alterações de estrutura do banco devem ser registradas em scripts e migrações, evitando alterações locais não documentadas.

## Limitações e evolução

O sistema permanece em desenvolvimento acadêmico. Entre as possibilidades e pendências estão a integração da disponibilidade semanal (já modelada no banco), agendamento, recuperação de senha, disponibilização dos documentos institucionais, moderação administrativa de avaliações, chat interno, planos de assinatura e validação de desempenho em maior escala.

Essas funcionalidades não devem ser confundidas com os recursos disponíveis neste manual.

## Contexto acadêmico

Projeto ServeCE — disciplina de Engenharia de Software, Universidade Federal do Ceará (UFC), Campus de Sobral.

Acompanhe o desenvolvimento pelas [issues](https://github.com/Davi-Guedes/ServeCE/issues) e pelos [pull requests](https://github.com/Davi-Guedes/ServeCE/pulls).
