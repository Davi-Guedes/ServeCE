-- =====================================================
-- ServeCE - Schema do banco de dados (MySQL 8+)
-- Rode este arquivo inteiro. Ele pode ser executado de novo:
-- as tabelas são apagadas e recriadas (APAGA OS DADOS!).
-- =====================================================

CREATE DATABASE IF NOT EXISTS servece
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE servece;

-- Apaga na ordem inversa das dependências (filhas antes das pais)
DROP TABLE IF EXISTS avaliacoes;
DROP TABLE IF EXISTS contratacoes;
DROP TABLE IF EXISTS servicos;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS disponibilidades_profissionais;
DROP TABLE IF EXISTS perfis_profissionais;
DROP TABLE IF EXISTS telefones;
DROP TABLE IF EXISTS usuarios;

-- 1. Usuários (conta única: cliente e/ou profissional)
CREATE TABLE usuarios (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  is_admin   BOOLEAN NOT NULL DEFAULT FALSE,
  ativo      BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Telefones (atributo multivalorado de usuário: 1 usuário -> N telefones)
CREATE TABLE telefones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  numero     VARCHAR(15) NOT NULL,   -- só dígitos, com DDD
  principal  BOOLEAN NOT NULL DEFAULT FALSE,
  usuario_principal_id INT GENERATED ALWAYS AS (
    CASE WHEN principal = TRUE THEN usuario_id ELSE NULL END
  ) STORED,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  UNIQUE (usuario_id, numero),
  UNIQUE KEY uq_telefones_um_principal (usuario_principal_id)
);

-- 3. Perfis profissionais (no máximo 1 por usuário)
CREATE TABLE perfis_profissionais (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT NOT NULL UNIQUE,
  nome_perfil VARCHAR(100) NOT NULL,
  descricao   TEXT,
  status      ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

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

-- 4. Categorias
CREATE TABLE categorias (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  nome  VARCHAR(80) NOT NULL UNIQUE,
  ativa BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. Serviços (os anúncios)
CREATE TABLE servicos (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id    INT NOT NULL,
  categoria_id INT NOT NULL,
  telefone_id  INT NULL,             -- NULL: usa o telefone principal do dono
  nome         VARCHAR(120) NOT NULL,
  descricao    TEXT,
  valor_min    DECIMAL(10,2) NULL,   -- NULL = "a combinar"
  bairro       VARCHAR(80),
  cidade       VARCHAR(80) NOT NULL DEFAULT 'Sobral',
  status       ENUM('ativo','pausado','removido') NOT NULL DEFAULT 'ativo',
  criado_em    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (perfil_id)    REFERENCES perfis_profissionais(id),
  FOREIGN KEY (categoria_id) REFERENCES categorias(id),
  FOREIGN KEY (telefone_id)  REFERENCES telefones(id),
  CHECK (valor_min IS NULL OR valor_min >= 0)
);

-- 6. Contratações (cliente confirmou interesse em um serviço)
CREATE TABLE contratacoes (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  servico_id INT NOT NULL,
  data       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status     ENUM('contatado','atendido','nao_atendido') NOT NULL DEFAULT 'contatado',
  conclusao_confirmada_cliente_em   DATETIME NULL,
  conclusao_confirmada_prestador_em DATETIME NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (servico_id) REFERENCES servicos(id)
);

-- 7. Avaliações (no máximo 1 por contratação)
CREATE TABLE avaliacoes (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  contratacao_id INT NOT NULL UNIQUE,
  nota           TINYINT NOT NULL,
  comentario     TEXT,
  moderacao ENUM('publicada', 'comentario_oculto', 'oculta') NOT NULL DEFAULT 'publicada',
  data           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (contratacao_id) REFERENCES contratacoes(id),
  CHECK (nota BETWEEN 1 AND 5)
);

-- Índices extras para busca (as FKs já criam índice automaticamente)
CREATE INDEX idx_servicos_status_cidade ON servicos (status, cidade);
CREATE INDEX idx_contratacoes_usuario_status ON contratacoes (usuario_id, status);

DELIMITER $$

CREATE TRIGGER trg_avaliacoes_exigir_confirmacoes
BEFORE INSERT ON avaliacoes
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM contratacoes
        WHERE id = NEW.contratacao_id
          AND status = 'atendido'
          AND conclusao_confirmada_cliente_em IS NOT NULL
          AND conclusao_confirmada_prestador_em IS NOT NULL
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'A avaliação exige uma contratação atendida e confirmada pelas duas partes.';
    END IF;
END$$

DELIMITER ;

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

DELIMITER $$

CREATE TRIGGER trg_contratacoes_exigir_servico_ativo
BEFORE INSERT ON contratacoes
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM servicos
        WHERE id = NEW.servico_id
          AND status = 'ativo'
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Só é possível contratar um serviço ativo.';
    END IF;
END$$

DELIMITER ;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_exigir_vinculos_ativos
BEFORE INSERT ON contratacoes
FOR EACH ROW FOLLOWS trg_contratacoes_exigir_servico_ativo
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM servicos AS s
        JOIN perfis_profissionais AS p ON p.id = s.perfil_id
        JOIN usuarios AS prestador ON prestador.id = p.usuario_id
        JOIN categorias AS cat ON cat.id = s.categoria_id
        JOIN usuarios AS cliente ON cliente.id = NEW.usuario_id
        WHERE s.id = NEW.servico_id
          AND p.status = 'ativo'
          AND prestador.ativo = TRUE
          AND cat.ativa = TRUE
          AND cliente.ativo = TRUE
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'A contratação exige perfil, categoria e contas de cliente e prestador ativos.';
    END IF;
END$$

DELIMITER ;

DELIMITER $$

CREATE TRIGGER trg_contratacoes_impedir_autocontratacao
BEFORE INSERT ON contratacoes
FOR EACH ROW FOLLOWS trg_contratacoes_exigir_vinculos_ativos
BEGIN
    IF EXISTS (
        SELECT 1
        FROM servicos AS s
        JOIN perfis_profissionais AS p ON p.id = s.perfil_id
        WHERE s.id = NEW.servico_id
          AND p.usuario_id = NEW.usuario_id
        FOR SHARE
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Você não pode contratar o próprio anúncio.';
    END IF;
END$$

DELIMITER ;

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
