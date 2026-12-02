USE servece;

-- Disponibilidade semanal: 1 = segunda-feira, 7 = domingo.
CREATE TABLE disponibilidades_profissionais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    perfil_id INT NOT NULL,
    dia_semana TINYINT NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fim TIME NOT NULL,

    FOREIGN KEY (perfil_id) REFERENCES perfis_profissionais(id),

    CONSTRAINT chk_disponibilidade_dia
        CHECK (dia_semana BETWEEN 1 AND 7),

    CONSTRAINT chk_disponibilidade_horario
        CHECK (
            hora_inicio >= CAST('00:00:00' AS TIME)
            AND hora_inicio < hora_fim
            AND hora_fim <= CAST('24:00:00' AS TIME)
        ),

    UNIQUE KEY uq_disponibilidade_inicio
        (perfil_id, dia_semana, hora_inicio)
);

DELIMITER $$

CREATE TRIGGER trg_disponibilidade_validar_insert
BEFORE INSERT ON disponibilidades_profissionais
FOR EACH ROW
BEGIN
    DECLARE perfil_bloqueado INT;

    SELECT id INTO perfil_bloqueado
    FROM perfis_profissionais
    WHERE id = NEW.perfil_id
    FOR UPDATE;

    IF EXISTS (
        SELECT 1
        FROM disponibilidades_profissionais AS d
        WHERE d.perfil_id = NEW.perfil_id
          AND d.dia_semana = NEW.dia_semana
          AND NEW.hora_inicio < d.hora_fim
          AND NEW.hora_fim > d.hora_inicio
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O horário se sobrepõe a uma disponibilidade existente.';
    END IF;
END$$

CREATE TRIGGER trg_disponibilidade_validar_update
BEFORE UPDATE ON disponibilidades_profissionais
FOR EACH ROW
BEGIN
    DECLARE perfil_bloqueado INT;

    SELECT id INTO perfil_bloqueado
    FROM perfis_profissionais
    WHERE id = NEW.perfil_id
    FOR UPDATE;

    IF EXISTS (
        SELECT 1
        FROM disponibilidades_profissionais AS d
        WHERE d.perfil_id = NEW.perfil_id
          AND d.dia_semana = NEW.dia_semana
          AND d.id <> OLD.id
          AND NEW.hora_inicio < d.hora_fim
          AND NEW.hora_fim > d.hora_inicio
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'O horário se sobrepõe a uma disponibilidade existente.';
    END IF;
END$$

DELIMITER ;
