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

## Uso no código

Importe `pool` de `src/config/database.js` para executar consultas com `mysql2/promise`. Use placeholders `?` para valores recebidos externamente e sempre aguarde as consultas com `await`.
