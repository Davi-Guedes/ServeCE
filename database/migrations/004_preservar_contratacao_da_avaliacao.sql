USE servece;

DELIMITER $$

CREATE TRIGGER trg_avaliacoes_preservar_contratacao
BEFORE UPDATE ON avaliacoes
FOR EACH ROW
BEGIN
    IF NEW.contratacao_id <> OLD.contratacao_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Uma avaliação não pode ser transferida para outra contratação.';
    END IF;
END$$

DELIMITER ;
