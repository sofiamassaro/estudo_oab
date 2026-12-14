-- ============================================================
-- Estudo OAB - estrutura do banco (PostgreSQL)
-- Rode este arquivo uma vez no pgAdmin (ou psql) para criar as tabelas.
-- ============================================================

CREATE TABLE IF NOT EXISTS questoes (
  id          SERIAL PRIMARY KEY,
  tema        TEXT        NOT NULL,
  exame       TEXT        NOT NULL DEFAULT '',
  enunciado   TEXT        NOT NULL,
  alternativas JSONB      NOT NULL,          -- [{ "letra": "A", "texto": "..." }, ...]
  correta     TEXT        NOT NULL,          -- "A" | "B" | "C" | "D"
  comentario  TEXT        NOT NULL DEFAULT '',
  criada_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Uma resposta corrente por questao (a ultima escolha vale).
CREATE TABLE IF NOT EXISTS respostas (
  questao_id  INTEGER     PRIMARY KEY REFERENCES questoes(id) ON DELETE CASCADE,
  escolhida   TEXT        NOT NULL,
  acertou     BOOLEAN     NOT NULL,
  em          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notas (
  id          SERIAL      PRIMARY KEY,
  texto       TEXT        NOT NULL,
  tema        TEXT        NOT NULL DEFAULT '',
  exame       TEXT        NOT NULL DEFAULT '',
  questao_id  INTEGER     REFERENCES questoes(id) ON DELETE SET NULL,
  resolvida   BOOLEAN     NOT NULL DEFAULT false,
  criada_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_questoes_tema ON questoes(tema);
CREATE INDEX IF NOT EXISTS idx_notas_resolvida ON notas(resolvida);

-- Número da questão na prova (usado na ordenação e para identificar a
-- questão vinculada a uma dúvida). Já existe no banco em produção.
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS numero INTEGER;

-- Onde você parou em cada filtro (tema ou edição).
CREATE TABLE IF NOT EXISTS posicoes (
  eixo    TEXT        NOT NULL,
  valor   TEXT        NOT NULL,
  indice  INTEGER     NOT NULL DEFAULT 0,
  em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (eixo, valor)
);

-- Cronômetro: cada sessão de estudo encerrada.
CREATE TABLE IF NOT EXISTS sessoes_estudo (
  id        SERIAL      PRIMARY KEY,
  inicio    TIMESTAMPTZ NOT NULL,
  fim       TIMESTAMPTZ NOT NULL,
  segundos  INTEGER     NOT NULL CHECK (segundos > 0),
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessoes_inicio ON sessoes_estudo(inicio);
CREATE INDEX IF NOT EXISTS idx_notas_questao ON notas(questao_id);
