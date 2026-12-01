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

## Uso no código

Importe `pool` de `src/config/database.js` para executar consultas com `mysql2/promise`. Use placeholders `?` para valores recebidos externamente e sempre aguarde as consultas com `await`.
