USE servece;

-- Listar serviços ativos, priorizando os profissionais com maior média de avaliações.
-- Em caso de empate, priorizar o menor ID de perfil
-- como aproximação da ordem de cadastro.

SELECT
    s.id AS servico_id,
    s.nome AS servico,
    s.descricao,
    c.nome AS categoria,
    p.id AS perfil_id,
    p.nome_perfil AS profissional,
    s.valor_min,
    s.bairro,
    s.cidade,
    ROUND(reputacao.media_avaliacoes, 2) AS media_avaliacoes,
    COALESCE(reputacao.total_avaliacoes, 0) AS total_avaliacoes
FROM servicos AS s
INNER JOIN categorias AS c
    ON c.id = s.categoria_id
INNER JOIN perfis_profissionais AS p
    ON p.id = s.perfil_id
INNER JOIN usuarios AS u
    ON u.id = p.usuario_id
LEFT JOIN (
    SELECT
        sv.perfil_id,
        AVG(a.nota) AS media_avaliacoes,
        COUNT(a.id) AS total_avaliacoes
    FROM servicos AS sv
    INNER JOIN contratacoes AS ct
        ON ct.servico_id = sv.id
    INNER JOIN avaliacoes AS a
        ON a.contratacao_id = ct.id
    WHERE a.moderacao <> 'oculta'
    GROUP BY sv.perfil_id
) AS reputacao
    ON reputacao.perfil_id = p.id
WHERE s.status = 'ativo'
    AND p.status = 'ativo'
    AND u.ativo = TRUE
    AND c.ativa = TRUE
ORDER BY
    reputacao.media_avaliacoes DESC,
    p.id ASC,
    s.id ASC;

    -- 2. Estatísticas de contratações por perfil profissional.
-- Inclui avaliações ocultas na contagem de registros do histórico.
SELECT
    p.id AS perfil_id,
    p.nome_perfil AS profissional,
    COUNT(ct.id) AS total_contratacoes,
    COUNT(CASE WHEN ct.status = 'contatado' THEN 1 END) AS pendentes,
    COUNT(CASE WHEN ct.status = 'atendido' THEN 1 END) AS atendidas,
    COUNT(CASE WHEN ct.status = 'nao_atendido' THEN 1 END) AS nao_atendidas,
    COUNT(a.id) AS avaliacoes_registradas
FROM perfis_profissionais AS p
LEFT JOIN servicos AS s ON s.perfil_id = p.id
LEFT JOIN contratacoes AS ct ON ct.servico_id = s.id
LEFT JOIN avaliacoes AS a ON a.contratacao_id = ct.id
GROUP BY p.id, p.nome_perfil
ORDER BY p.id;

-- 3. Situação das avaliações nas contratações de um cliente.
-- Use o ID do cliente desejado. O valor 4 é dos dados de exemplo.
SET @cliente_id = 4;

SELECT
    ct.id AS contratacao_id,
    s.nome AS servico,
    ct.status,
    a.id AS avaliacao_id,
    CASE
        WHEN a.id IS NOT NULL THEN 'ja_avaliada'
        WHEN ct.status = 'atendido'
             AND ct.conclusao_confirmada_cliente_em IS NOT NULL
             AND ct.conclusao_confirmada_prestador_em IS NOT NULL
            THEN 'pode_avaliar'
        ELSE 'indisponivel'
    END AS situacao_da_avaliacao
FROM contratacoes AS ct
JOIN servicos AS s ON s.id = ct.servico_id
LEFT JOIN avaliacoes AS a ON a.contratacao_id = ct.id
WHERE ct.usuario_id = @cliente_id
ORDER BY ct.data DESC, ct.id DESC;

-- 4. Confirmações pendentes por usuário.
SET @usuario_id = 4;

SELECT
    ct.id AS contratacao_id,
    s.nome AS servico,
    p.nome_perfil AS prestador,
    CASE
        WHEN ct.conclusao_confirmada_cliente_em IS NULL
         AND ct.conclusao_confirmada_prestador_em IS NULL
            THEN 'cliente_e_prestador'
        WHEN ct.conclusao_confirmada_cliente_em IS NULL
            THEN 'cliente'
        ELSE 'prestador'
    END AS falta_confirmar
FROM contratacoes AS ct
JOIN servicos AS s ON s.id = ct.servico_id
JOIN perfis_profissionais AS p ON p.id = s.perfil_id
WHERE (ct.usuario_id = @usuario_id OR p.usuario_id = @usuario_id)
  AND ct.status = 'contatado'
  AND (
      ct.conclusao_confirmada_cliente_em IS NULL
      OR ct.conclusao_confirmada_prestador_em IS NULL
  )
ORDER BY ct.data DESC, ct.id DESC;

-- 5. Detalhe público de um anúncio pelo ID.
SET @servico_id = 1;

SELECT
    s.id AS servico_id,
    s.nome AS servico,
    s.descricao,
    c.nome AS categoria,
    p.id AS perfil_id,
    p.nome_perfil AS profissional,
    s.valor_min,
    s.bairro,
    s.cidade
FROM servicos AS s
JOIN categorias AS c ON c.id = s.categoria_id
JOIN perfis_profissionais AS p ON p.id = s.perfil_id
JOIN usuarios AS u ON u.id = p.usuario_id
WHERE s.id = @servico_id
  AND s.status = 'ativo'
  AND c.ativa = TRUE
  AND p.status = 'ativo'
  AND u.ativo = TRUE;

  -- 6. Disponibilidade pública por perfil profissional.
SET @perfil_id = 1;

SELECT
    p.nome_perfil AS profissional,
    d.dia_semana,
    d.hora_inicio,
    d.hora_fim
FROM disponibilidades_profissionais AS d
JOIN perfis_profissionais AS p ON p.id = d.perfil_id
JOIN usuarios AS u ON u.id = p.usuario_id
WHERE p.id = @perfil_id
  AND p.status = 'ativo'
  AND u.ativo = TRUE
ORDER BY d.dia_semana, d.hora_inicio;