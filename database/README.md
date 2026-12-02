# Banco de dados do ServeCE

O projeto usa MySQL 8+. Escolha o procedimento de acordo com o estado do seu banco.

## Criar um banco do zero

1. No MySQL Workbench, abra e execute `01_schema.sql`.
2. Para inserir dados fictícios, execute `02_seed.sql` uma vez no banco recém-criado.
3. Execute `03_Consultas.sql` se quiser conferir os dados.

O schema atualizado cria 8 tabelas e 15 gatilhos. O `01_schema.sql` apaga e recria as tabelas do ServeCE. Em um banco com dados que precisam ser preservados, siga o procedimento de atualização.

## Atualizar um banco existente

1. Faça um backup e confira quais migrações já foram aplicadas.
2. Teste as migrações pendentes em uma cópia do banco.
3. Aplique as pendentes em ordem numérica. Confira o banco indicado no `USE` antes de executar cada arquivo.
4. Confira os dados existentes e execute `03_Consultas.sql`.

Se as duas colunas de confirmação já existem em `contratacoes`, a alteração da migração `001` já está presente. No teste com o schema anterior ao PR #57, aplicamos as migrações `002` a `014` e preservamos as contratações e avaliações do povoamento.

Se uma migração falhar, confira quais comandos foram aplicados antes de tentar novamente.

## Conferência com os dados de exemplo

- Catálogo com 4 anúncios. Eletro Silva aparece com média 4,50 e 2 avaliações.
- Histórico com 4 contratações e 2 avaliações.
- Disponibilidade sem registros. O povoamento não inclui horários.

Faça mudanças de estrutura nos scripts do projeto e envie para revisão por Pull Request. Use apenas dados fictícios nos arquivos versionados.