-- ============================================================
-- Migração dez/2026: cronômetro de estudo
-- Rode UMA vez no SQL Editor do Neon. É segura para rodar de novo
-- (IF NOT EXISTS) e não altera nenhuma tabela existente.
-- ============================================================

CREATE TABLE IF NOT EXISTS sessoes_estudo (
  id        SERIAL      PRIMARY KEY,
  inicio    TIMESTAMPTZ NOT NULL,
  fim       TIMESTAMPTZ NOT NULL,
  segundos  INTEGER     NOT NULL CHECK (segundos > 0),   -- tempo efetivo, sem pausas
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessoes_inicio ON sessoes_estudo(inicio);

-- Conferência (deve listar id, inicio, fim, segundos, criada_em):
-- SELECT column_name, data_type FROM information_schema.columns
-- WHERE table_name = 'sessoes_estudo';
