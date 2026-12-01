USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_preservar_vinculos
BEFORE UPDATE ON contratacoes
FOR EACH ROW
BEGIN
    IF NEW.usuario_id <> OLD.usuario_id
       OR NEW.servico_id <> OLD.servico_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O cliente e o serviço de uma contratação cadastrada não podem ser alterados.';
    END IF;
END$$

DELIMITER ;
