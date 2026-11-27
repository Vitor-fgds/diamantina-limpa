package br.ufvjm.diamantina.painel;

import br.ufvjm.diamantina.reporte.dto.ReporteAdminDto;

import java.util.List;

public record PainelDto(long pontosAtivos, long pontosTotal, long rotas, long reportesAbertos, long resolvidosNoMes,
                        List<ReporteAdminDto> ultimosAbertos) {
}
