USE servece;

ALTER TABLE telefones
    ADD COLUMN usuario_principal_id INT
        GENERATED ALWAYS AS (
            CASE WHEN principal = TRUE THEN usuario_id ELSE NULL END
        ) STORED,
    ADD UNIQUE KEY uq_telefones_um_principal (usuario_principal_id);