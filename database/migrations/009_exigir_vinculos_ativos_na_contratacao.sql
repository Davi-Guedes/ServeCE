USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_exigir_vinculos_ativos
BEFORE INSERT ON contratacoes
FOR EACH ROW FOLLOWS trg_contratacoes_exigir_servico_ativo
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM servicos AS s
        JOIN perfis_profissionais AS p ON p.id = s.perfil_id
        JOIN usuarios AS prestador ON prestador.id = p.usuario_id
        JOIN categorias AS cat ON cat.id = s.categoria_id
        JOIN usuarios AS cliente ON cliente.id = NEW.usuario_id
        WHERE s.id = NEW.servico_id
          AND p.status = 'ativo'
          AND prestador.ativo = TRUE
          AND cat.ativa = TRUE
          AND cliente.ativo = TRUE
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'A contratação exige perfil, categoria e contas de cliente e prestador ativos.';
    END IF;
END$$

DELIMITER ;
