# Avaliação 3 — Testes unitários individuais (Matheus)

## Módulo escolhido

Autenticação do ServeCE, com foco na camada de serviço em `src/auth/auth.service.js`.

Os testes isolam o serviço substituindo os métodos do repositório por mocks. Assim, verificam as regras de registro e login sem depender de uma conexão real com o MySQL.

## Ferramenta utilizada

- Node.js — executor nativo `node:test`.
- `node:assert/strict` — verificações.
- `t.mock.method` — simulação das dependências do repositório.
- `bcryptjs` e `jsonwebtoken` — conferência de hash e conteúdo do token.

## Como executar

1. Instale o Node.js (versão compatível com as dependências do projeto).
2. Clone o repositório, caso ainda não tenha uma cópia local:
   ```bash
   git clone https://github.com/Davi-Guedes/ServeCE.git
   cd ServeCE
   ```
3. Entre na branch individual:
   ```bash
   git checkout testes_unitario_Matheus
   ```
4. Instale as dependências do backend:
   ```bash
   cd backend
   npm install
   ```
5. Execute somente os testes individuais de autenticação:
   ```bash
   node --test tests/auth-service-matheus.test.js
   ```
6. Para executar toda a suíte automatizada do backend:
   ```bash
   npm test
   ```

## Casos cobertos

1. Registro cria usuário, armazena hash e retorna usuário público/token.
2. Registro falha se não conseguir recarregar a conta criada.
3. Registro propaga erro do repositório sem tentar buscar usuário.
4. Login válido retorna usuário e token com claims esperadas.
5. Login rejeita e-mail inexistente.
6. Login rejeita conta inativa mesmo com senha correta.
7. Login rejeita senha incorreta.
8. Login usa hash fictício quando o e-mail não existe.
9. Login rejeita usuário que não pode mais ser carregado como ativo.
10. Login propaga falhas inesperadas do repositório.

## Observação

Os testes usam mocks para isolar a camada de serviço; não exigem banco de dados configurado. O comando `npm test` executa também os demais testes do projeto, alguns dos quais podem ter pré-requisitos próprios. A execução dos testes individuais deve ser feita pelo comando específico acima.
