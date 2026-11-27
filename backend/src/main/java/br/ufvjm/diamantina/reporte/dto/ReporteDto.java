package br.ufvjm.diamantina.reporte.dto;

import br.ufvjm.diamantina.reporte.Reporte;
import br.ufvjm.diamantina.reporte.StatusReporte;
import br.ufvjm.diamantina.reporte.TipoReporte;

import java.time.OffsetDateTime;

/** Reporte visto pelo autor: nunca traz dados de quem reportou (RN09). */
public record ReporteDto(
        Long id, String protocolo, TipoReporte tipo, String descricao, double lat, double lng, String fotoUrl,
        StatusReporte status, OffsetDateTime criadoEm, OffsetDateTime resolvidoEm, String observacaoAdmin) {

    public static ReporteDto de(Reporte r) {
        return new ReporteDto(r.getId(), r.getProtocolo(), r.getTipo(), r.getDescricao(), r.getLat(), r.getLng(),
                fotoUrl(r), r.getStatus(), r.getCriadoEm(), r.getResolvidoEm(), r.getObservacaoAdmin());
    }

    static String fotoUrl(Reporte r) {
        return r.getFotoArquivo() == null ? null : "/api/reportes/" + r.getId() + "/foto";
    }
}
