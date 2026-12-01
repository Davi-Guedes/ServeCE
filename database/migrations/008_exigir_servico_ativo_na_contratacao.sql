USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_exigir_servico_ativo
BEFORE INSERT ON contratacoes
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM servicos
        WHERE id = NEW.servico_id
          AND status = 'ativo'
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Só é possível contratar um serviço ativo.';
    END IF;
END$$

DELIMITER ;
