USE servece;

DELIMITER $$

CREATE TRIGGER trg_servicos_preservar_perfil
BEFORE UPDATE ON servicos
FOR EACH ROW
BEGIN
    IF NEW.perfil_id <> OLD.perfil_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Um anúncio cadastrado não pode ser transferido para outro perfil.';
    END IF;
END$$

DELIMITER ;
