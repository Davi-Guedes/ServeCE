USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_impedir_autocontratacao
BEFORE INSERT ON contratacoes
FOR EACH ROW FOLLOWS trg_contratacoes_exigir_vinculos_ativos
BEGIN
    IF EXISTS (
        SELECT 1
        FROM servicos AS s
        JOIN perfis_profissionais AS p ON p.id = s.perfil_id
        WHERE s.id = NEW.servico_id
          AND p.usuario_id = NEW.usuario_id
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Você não pode contratar o próprio anúncio.';
    END IF;
END$$

DELIMITER ;
