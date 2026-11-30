-- =====================================================================
-- Diamantina Limpa · reporte DESCARTADO (Fase 14)
-- Vira backend/src/main/resources/db/migration/V4__reporte_descartado.sql.
-- O administrador descarta reportes falsos, golpes ou fake news: saem da lista
-- padrão, a foto é apagada e o motivo fica em observacao_admin.
-- resolvido_em / resolvido_por_id passam a guardar quando e quem ENCERROU o reporte
-- (resolveu ou descartou).
-- =====================================================================

ALTER TABLE reporte DROP CONSTRAINT reporte_status_check;
ALTER TABLE reporte DROP CONSTRAINT reporte_check;

ALTER TABLE reporte
  ADD CONSTRAINT reporte_status_check CHECK (status IN ('ABERTO', 'RESOLVIDO', 'DESCARTADO')),
  ADD CONSTRAINT reporte_encerrado_check CHECK ((status <> 'ABERTO') = (resolvido_em IS NOT NULL)),
  ADD CONSTRAINT reporte_motivo_descarte_check CHECK (status <> 'DESCARTADO' OR length(btrim(observacao_admin)) > 0);
