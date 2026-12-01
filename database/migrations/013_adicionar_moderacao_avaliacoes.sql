USE servece;

ALTER TABLE avaliacoes
    ADD COLUMN moderacao
        ENUM('publicada', 'comentario_oculto', 'oculta')
        NOT NULL DEFAULT 'publicada';