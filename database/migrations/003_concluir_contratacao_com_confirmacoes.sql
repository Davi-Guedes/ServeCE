-- Requer as colunas de confirmação criadas pela migração 001.
USE servece;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_concluir_com_confirmacoes
BEFORE UPDATE ON contratacoes
FOR EACH ROW
BEGIN
    IF OLD.status = 'contatado'
       AND NEW.status = 'contatado'
       AND NEW.conclusao_confirmada_cliente_em IS NOT NULL
       AND NEW.conclusao_confirmada_prestador_em IS NOT NULL
    THEN
        SET NEW.status = 'atendido';
    END IF;
END$$

DELIMITER ;
