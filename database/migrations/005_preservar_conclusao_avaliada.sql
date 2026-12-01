USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_preservar_conclusao_avaliada
BEFORE UPDATE ON contratacoes
FOR EACH ROW
BEGIN
    IF (
        (OLD.conclusao_confirmada_cliente_em IS NOT NULL
         AND NEW.conclusao_confirmada_cliente_em IS NULL)
        OR
        (OLD.conclusao_confirmada_prestador_em IS NOT NULL
         AND NEW.conclusao_confirmada_prestador_em IS NULL)
        OR
        (OLD.status = 'atendido' AND NEW.status <> 'atendido')
    ) AND EXISTS (
        SELECT 1
        FROM avaliacoes
        WHERE contratacao_id = OLD.id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Uma contratação já avaliada não pode perder confirmações nem o status atendido.';
    END IF;
END$$

DELIMITER ;
