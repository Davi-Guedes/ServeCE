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

## Uso no código

Importe `pool` de `src/config/database.js` para executar consultas com `mysql2/promise`. Use placeholders `?` para valores recebidos externamente e sempre aguarde as consultas com `await`.
