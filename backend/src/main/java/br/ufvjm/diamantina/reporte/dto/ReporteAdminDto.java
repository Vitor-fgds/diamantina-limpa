package br.ufvjm.diamantina.reporte.dto;

import br.ufvjm.diamantina.reporte.Reporte;
import br.ufvjm.diamantina.reporte.StatusReporte;
import br.ufvjm.diamantina.reporte.TipoReporte;

import java.time.OffsetDateTime;

/** Reporte visto pelo administrador: inclui o autor. Carregue com join fetch (ReporteRepository). */
public record ReporteAdminDto(
        Long id, String protocolo, TipoReporte tipo, String descricao, double lat, double lng, String fotoUrl,
        StatusReporte status, OffsetDateTime criadoEm, OffsetDateTime resolvidoEm, String observacaoAdmin,
        Autor autor) {

    public record Autor(String nome, String email) {
    }

    public static ReporteAdminDto de(Reporte r) {
        return new ReporteAdminDto(r.getId(), r.getProtocolo(), r.getTipo(), r.getDescricao(), r.getLat(), r.getLng(),
                ReporteDto.fotoUrl(r), r.getStatus(), r.getCriadoEm(), r.getResolvidoEm(), r.getObservacaoAdmin(),
                new Autor(r.getAutor().getNome(), r.getAutor().getEmail()));
    }
}
