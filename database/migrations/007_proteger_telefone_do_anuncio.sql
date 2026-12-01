USE servece;

DELIMITER $$

CREATE TRIGGER trg_servicos_validar_telefone_insert
BEFORE INSERT ON servicos
FOR EACH ROW
BEGIN
    IF NEW.telefone_id IS NOT NULL AND NOT EXISTS (
        SELECT 1
        FROM perfis_profissionais AS p
        JOIN telefones AS t ON t.usuario_id = p.usuario_id
        WHERE p.id = NEW.perfil_id
          AND t.id = NEW.telefone_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O telefone deve pertencer ao dono do perfil profissional.';
    END IF;
END$$

CREATE TRIGGER trg_servicos_validar_telefone_update
BEFORE UPDATE ON servicos
FOR EACH ROW
BEGIN
    IF NEW.telefone_id IS NOT NULL AND NOT EXISTS (
        SELECT 1
        FROM perfis_profissionais AS p
        JOIN telefones AS t ON t.usuario_id = p.usuario_id
        WHERE p.id = NEW.perfil_id
          AND t.id = NEW.telefone_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O telefone deve pertencer ao dono do perfil profissional.';
    END IF;
END$$

CREATE TRIGGER trg_telefones_preservar_dono
BEFORE UPDATE ON telefones
FOR EACH ROW
BEGIN
    IF NEW.usuario_id <> OLD.usuario_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O dono de um telefone cadastrado não pode ser alterado.';
    END IF;
END$$

CREATE TRIGGER trg_perfis_preservar_dono
BEFORE UPDATE ON perfis_profissionais
FOR EACH ROW
BEGIN
    IF NEW.usuario_id <> OLD.usuario_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O dono de um perfil profissional não pode ser alterado.';
    END IF;
END$$

DELIMITER ;
