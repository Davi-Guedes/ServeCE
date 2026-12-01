-- Requer as colunas de confirmação criadas pela migração 001 ou pelo schema atual.
USE servece;

DROP TRIGGER IF EXISTS trg_avaliacoes_exigir_confirmacoes;

DELIMITER $$

CREATE TRIGGER trg_avaliacoes_exigir_confirmacoes
BEFORE INSERT ON avaliacoes
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM contratacoes AS c
        WHERE c.id = NEW.contratacao_id
          AND c.status = 'atendido'
          AND c.conclusao_confirmada_cliente_em IS NOT NULL
          AND c.conclusao_confirmada_prestador_em IS NOT NULL
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'A avaliação exige uma contratação atendida e confirmada pelas duas partes.';
    END IF;
END$$

DELIMITER ;