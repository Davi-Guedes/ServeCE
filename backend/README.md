# Backend do ServeCE

## Requisitos

- Node.js 20 ou superior
- MySQL 8 ou superior

## Configuração local

No PowerShell, dentro da pasta `backend`, crie o arquivo local de configuração:

```powershell
Copy-Item .env.example .env
```

Edite `.env` com o usuário e a senha do MySQL Server instalados na sua máquina. Não compartilhe nem faça commit desse arquivo.
Adicione também uma chave privada para assinar os JWTs em `JWT_SECRET`. Gere uma chave localmente:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Cole o valor gerado em `.env`; não o faça commit nem o compartilhe.

Instale as dependências:

```powershell
npm install
```

Antes do teste, crie o banco e as tabelas executando `database/01_schema.sql` no MySQL Workbench. O seed é opcional para testar apenas a conexão.

Verifique a conexão:

```powershell
npm run db:check
```

O comando deve exibir uma mensagem de sucesso. Em caso de erro, confira se o MySQL Server está iniciado, se o schema `servece` existe e se os valores em `.env` correspondem à sua instalação.

## Autenticação e conta

Inicie a API:

```powershell
npm start
```

Com o servidor em execução, abra http://localhost:3000 para usar o site e a API na mesma origem.

Rotas implementadas:

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Público | Cadastra conta e faz login |
| `POST` | `/api/auth/login` | Público | Faz login |
| `POST` | `/api/auth/logout` | Público | Remove o cookie de sessão |
| `GET` | `/api/auth/me` | Autenticado | Retorna a conta atual |
| `GET` | `/api/users/me` | Autenticado | Retorna dados pessoais |
| `PATCH` | `/api/users/me` | Autenticado | Atualiza nome, e-mail e/ou telefone |
| `GET` | `/api/admin/me` | Administrador | Confirma acesso administrativo |

O cadastro recebe `nome`, `email` e `senha`. O perfil aceita `nome`, `email` e `telefone` (somente dígitos, com DDD). A API rejeita campos extras, incluindo `is_admin`.

As senhas são armazenadas com bcryptjs (12 rounds), nunca em texto puro. Cadastro e login têm limites de tentativas por IP. O JWT fica em cookie `HttpOnly`, `SameSite=Strict`, com validade de 15 minutos. O logout limpa o cookie do navegador; tokens já copiados continuam válidos até expirarem. O papel do usuário é sempre lido do MySQL, não aceito do cliente nem confiado a partir do JWT.

Para conceder acesso administrativo, cadastre a conta normalmente e então, no MySQL Workbench, marque somente a conta autorizada:

```sql
UPDATE usuarios SET is_admin = TRUE WHERE email = 'admin@exemplo.com';
```

Execute os testes automatizados com:

```powershell
npm test
```

## Perfil profissional

Rotas disponíveis:

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/profiles` | Autenticado | Cria o perfil profissional da conta atual |
| `GET` | `/api/profiles/me` | Autenticado | Consulta o próprio perfil |
| `PATCH` | `/api/profiles/me` | Autenticado | Edita nome, descrição ou status do próprio perfil |
| `GET` | `/api/profiles/:profileId` | Público | Consulta perfil público, serviços e reputação |

O cadastro aceita `nome_perfil` e, opcionalmente, `descricao`. A edição aceita qualquer subconjunto de `nome_perfil`, `descricao` e `status` (`ativo` ou `inativo`). Envie `descricao: null` para apagá-la. Cada conta pode ter somente um perfil; o banco aplica essa regra e a API responde `409` se já existir.

Exemplo de resposta de `GET /api/profiles/:profileId`:

```json
{
  "profile": {
    "id": 12,
    "nome_perfil": "Eletricista do Centro",
    "descricao": "Instalações residenciais",
    "status": "ativo"
  },
  "services": [
    {
      "id": 34,
      "nome": "Instalação de tomadas",
      "descricao": "Instalação residencial",
      "valor_min": 80,
      "bairro": "Centro",
      "cidade": "Sobral",
      "telefone": "88999990000",
      "criado_em": "2026-11-29T12:00:00.000Z",
      "categoria": { "id": 1, "nome": "Eletricista" }
    }
  ],
  "reputation": { "media": 4.5, "total_avaliacoes": 2 },
  "reviews": [
    {
      "id": 7,
      "nota": 5,
      "comentario": "Serviço bem feito",
      "data": "2026-11-29T12:00:00.000Z"
    }
  ]
}
```

Somente perfis ativos são públicos; apenas serviços ativos aparecem. A reputação considera as avaliações registradas para os serviços do perfil. A resposta inclui no máximo as 10 avaliações mais recentes e não expõe os dados pessoais dos avaliadores.

Para a integração web, configure `FRONTEND_ORIGIN` em `.env` com a origem exata do servidor frontend. Como a autenticação usa cookie, as chamadas do navegador devem incluir credenciais (por exemplo, `fetch(url, { credentials: 'include' })`).

## Serviços e categorias

Rotas disponíveis:

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Público | Lista categorias ativas para os formulários |
| `GET` | `/api/services` | Público | Busca serviços ativos por texto, categoria, cidade, bairro e faixa de preço, com paginação |
| `GET` | `/api/services/me` | Autenticado | Lista serviços próprios, exceto os removidos |
| `POST` | `/api/services` | Autenticado | Cadastra serviço associado a uma categoria ativa |
| `PATCH` | `/api/services/:serviceId` | Autenticado | Edita dados, categoria ou estado (`ativo`/`pausado`) |
| `DELETE` | `/api/services/:serviceId` | Autenticado | Remove o anúncio sem apagar o histórico de contratações |

O cadastro exige `nome` e `categoria_id`; `descricao`, `valor_min`, `bairro`, `cidade` e `telefone_id` são opcionais. O valor pode ser `null` para indicar preço a combinar. A cidade assume `Sobral` quando omitida. O telefone selecionado precisa pertencer à conta autenticada. Para publicar um serviço sem telefone específico, a conta deve ter um telefone principal; anúncios sem telefone de contato não aparecem no catálogo nem no perfil público.

Um serviço só pode ser cadastrado por uma conta com perfil profissional ativo. Cada proprietário só pode editar, pausar, reativar ou remover seus próprios anúncios. A remoção é lógica (`status = removido`) para preservar contratações e avaliações existentes. A busca pública retorna somente serviços, categorias, perfis e contas ativos e utiliza paginação no servidor. Os parâmetros `page` e `limit` são opcionais: a página padrão é `1`, o tamanho padrão é `12` e o tamanho máximo permitido é `50`. Valores inválidos ou fora desses limites são rejeitados. A resposta informa a página atual, o tamanho da página, a quantidade total de resultados e a quantidade total de páginas. Se for solicitada uma página maior que a última, a API retorna a última página disponível; quando não há resultados, `total_pages` é `0`.

A busca textual utiliza o parâmetro opcional `q`, com até 120 caracteres. O termo é pesquisado por correspondência parcial nos campos nome e descrição do serviço, nome do perfil profissional e nome da categoria. A busca é feita no MySQL e combina com os demais filtros; caracteres curinga `%` e `_` digitados pelo usuário são tratados como texto literal.

Os filtros de localização aceitam `cidade` e `bairro`. Os filtros de preço são `preco_min` e `preco_max`, ambos opcionais e aceitando valores não negativos com até duas casas decimais (até `99999999.99`). É permitido informar apenas um dos limites. Quando os dois são informados, o preço mínimo não pode ser maior que o máximo. Serviços sem preço definido não entram no resultado quando uma faixa de preço é aplicada. Todos os filtros são combinados na mesma consulta e também são considerados na contagem usada pela paginação.

O catálogo aceita o parâmetro opcional `ordem` com os valores `recentes`, `menor-preco`, `maior-preco` e `avaliacao`. A ordenação é aplicada antes do limite e do deslocamento da página. A resposta inclui `media_avaliacao` do perfil, que vale `null` enquanto não houver avaliações.

Exemplos de busca:

```http
GET /api/services?q=instalação&categoria_id=1&cidade=Sobral&page=1&limit=12
GET /api/services?q=instalação&categoria_id=1&cidade=Sobral&ordem=menor-preco&page=2&limit=12
GET /api/services?cidade=Sobral&bairro=Centro&preco_min=50&preco_max=250&page=1&limit=12
```

A resposta também inclui os metadados de paginação:

```json
{
  "services": [],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 0,
    "total_pages": 0
  }
}
```

Exemplo de cadastro:

```json
{
  "nome": "Instalação de tomadas",
  "categoria_id": 1,
  "descricao": "Instalação residencial",
  "valor_min": 80,
  "bairro": "Centro",
  "cidade": "Sobral"
}
```

Para pausar ou reativar um anúncio, envie `PATCH /api/services/:serviceId` com `{"status":"pausado"}` ou `{"status":"ativo"}`. O `DELETE` marca o anúncio como removido; ele deixa de aparecer na busca e no perfil público, mas suas contratações e avaliações são preservadas.

## Administração

O painel administrativo fica em `/pages/admin.html`. Todas as rotas abaixo exigem sessão válida e o papel administrativo consultado no banco; não basta ocultar a página no navegador. Contas administrativas não podem ser bloqueadas por este painel e um administrador não pode bloquear a própria conta.

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/admin/metrics` | Retorna contagens de usuários, categorias, serviços e avaliações publicadas, além da média das avaliações publicadas |
| `GET` | `/api/admin/categories` | Lista categorias ativas e inativas |
| `POST` | `/api/admin/categories` | Cria categoria (`{ "nome": "Eletricista" }`) |
| `PATCH` | `/api/admin/categories/:categoryId` | Renomeia ou ativa/desativa categoria |
| `DELETE` | `/api/admin/categories/:categoryId` | Desativa a categoria sem apagar vínculos |
| `GET` | `/api/admin/users` | Lista usuários paginados; aceita `q`, `status`, `page` e `limit` |
| `PATCH` | `/api/admin/users/:userId/status` | Bloqueia/desbloqueia conta (`{ "ativo": false }`) |
| `GET` | `/api/admin/services` | Lista anúncios paginados; aceita `q`, `status`, `page` e `limit` |
| `PATCH` | `/api/admin/services/:serviceId/status` | Modera anúncio (`ativo`, `pausado` ou `removido`) |

Desativar uma categoria preserva a categoria e seus serviços vinculados; serviços associados a categorias inativas deixam de aparecer no catálogo público até a reativação. Remover anúncio é uma mudança lógica de estado, preservando o histórico de contratações. O bloqueio de usuário define `usuarios.ativo = FALSE`, invalidando o acesso autenticado subsequente.

## Contratações e liberação de contato

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/contracts` | Autenticado | Registra uma solicitação de contratação e libera o telefone do prestador |

Envie `{ "service_id": 34 }` no corpo da requisição. O identificador do cliente é obtido exclusivamente da sessão autenticada; o cliente não pode informar outro `usuario_id` nem um telefone de destino.

A API verifica se o serviço, perfil profissional, categoria e conta do prestador continuam ativos, impede a contratação do próprio anúncio e exige que exista telefone válido do prestador. A criação é feita em transação. Se já existir uma contratação com status `contatado` para o mesmo cliente e serviço, a API reutiliza esse registro em vez de criar outro.

Somente após o commit a resposta contém o telefone do prestador, junto com o identificador e o estado da contratação. As rotas públicas de catálogo e perfil não retornam números de telefone. A interface solicita confirmação explícita, chama a rota autenticada e só então apresenta o link de WhatsApp.

Exemplo de resposta:

```json
{
  "contract": {
    "id": 51,
    "service_id": 34,
    "status": "contatado",
    "telefone": "88999990000",
    "ja_existente": false
  }
}
```

A resposta usa `401` quando não há sessão válida, `404` quando o serviço não existe e `409` quando o serviço não pode ser contratado, o usuário tenta contratar o próprio anúncio ou o prestador não tem telefone cadastrado.

### Histórico de contratações do cliente

A rota autenticada `GET /api/contracts/me` retorna o histórico de contratações da conta da sessão, incluindo serviço, categoria, perfil profissional, localização, data, status e confirmações de cliente e prestador. A consulta é restrita ao usuário autenticado no próprio SQL (`ct.usuario_id = ?`) e ordenada da mais recente para a mais antiga. Nenhum telefone é incluído nessa resposta.

Na aba **Minhas Contratações** do painel, o cliente pode pesquisar por serviço, profissional, categoria ou localização e filtrar por status (`contatado`, `atendido` e `nao_atendido`). Os indicadores mostram o total e a distribuição por status. A busca e os filtros são aplicados aos dados do histórico retornados pela API, sem alterar os registros.

## Acompanhamento e confirmação de atendimento

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/contracts/me` | Autenticado | Lista as contratações feitas pelo cliente autenticado |
| `GET` | `/api/contracts/received` | Autenticado | Lista os pedidos recebidos pelo prestador autenticado |
| `PATCH` | `/api/contracts/:contractId/confirmation` | Autenticado | Registra se o participante foi atendido |

A listagem de cliente e a listagem de prestador são separadas e sempre filtradas pelo usuário da sessão. A API não aceita um ID de usuário enviado pelo navegador para determinar a titularidade.

Para confirmar, envie `{ "foi_atendido": true }` ou `{ "foi_atendido": false }`. O backend identifica se o usuário autenticado é o cliente ou o prestador daquela contratação. Usuários que não participam da contratação recebem `404`, sem revelar dados de pedidos alheios.

Quando a resposta é positiva, a API registra somente a confirmação da parte que respondeu. A contratação permanece `contatado` enquanto faltar a confirmação da outra parte. O trigger `trg_contratacoes_concluir_com_confirmacoes` atualiza automaticamente o status para `atendido` quando ambas as confirmações estiverem registradas. Quando qualquer parte responde negativamente, o status passa para `nao_atendido`. Uma contratação marcada como `nao_atendido` não pode ser reaberta por uma confirmação positiva.

A confirmação é executada dentro de uma transação com bloqueio da linha da contratação, para evitar que respostas simultâneas sobrescrevam umas às outras. O painel mostra as contratações do cliente e os pedidos do prestador, o estado de cada confirmação e as ações correspondentes. A avaliação continua condicionada ao status `atendido` e à confirmação das duas partes.

## Avaliações pós-contratação

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/reviews` | Autenticado | Registra uma avaliação do cliente para uma contratação concluída |

Envie `{ "contract_id": 12, "nota": 5, "comentario": "Excelente atendimento." }`. A nota deve ser um inteiro de 1 a 5; o comentário é opcional e limitado a 2000 caracteres. O cliente é identificado pela sessão autenticada, nunca por um ID enviado no corpo.

Somente o cliente dono da contratação pode avaliá-la. A contratação precisa estar com status `atendido` e conter as confirmações de cliente e prestador. Cada contratação aceita uma única avaliação. A operação bloqueia a linha da contratação e grava a avaliação em transação; o índice único e o trigger do banco continuam sendo a proteção final contra duplicidade e avaliação de contratação não concluída. Tentativas inválidas retornam `404` para contratação alheia/inexistente ou `409` quando a contratação não está apta ou já foi avaliada.

A aba **Minhas Contratações** exibe o formulário de avaliação após a conclusão. Depois do envio, o histórico informa que a contratação já foi avaliada e não oferece um segundo envio.

## Uso no código

Importe `pool` de `src/config/database.js` para executar consultas com `mysql2/promise`. Use placeholders `?` para valores recebidos externamente e sempre aguarde as consultas com `await`.


### Reputação pública (média das notas)

A reputação de cada perfil profissional é calculada com a média aritmética das notas das avaliações vinculadas às contratações dos serviços daquele perfil. A API retorna a média arredondada para uma casa decimal e a quantidade de avaliações consideradas; quando não existem avaliações públicas, a média é `null` e a quantidade é `0`. O catálogo utiliza a mesma regra para exibir a nota e ordenar os serviços por avaliação.

Avaliações com moderação `publicada` ou `comentario_oculto` contam para a média. No segundo caso, a nota permanece pública, mas o comentário não é exibido. Avaliações com moderação `oculta` são excluídas tanto da média quanto da listagem pública. Assim, o total exibido corresponde exatamente às notas consideradas no cálculo.
