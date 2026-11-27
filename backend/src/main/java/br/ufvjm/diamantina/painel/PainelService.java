package br.ufvjm.diamantina.painel;

import br.ufvjm.diamantina.coleta.PontoColetaRepository;
import br.ufvjm.diamantina.coleta.RotaRepository;
import br.ufvjm.diamantina.reporte.ReporteRepository;
import br.ufvjm.diamantina.reporte.StatusReporte;
import br.ufvjm.diamantina.reporte.dto.ReporteAdminDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

/** Contadores do painel do administrador, todos com count no banco (sem carregar listas). */
@Service
public class PainelService {

    private final PontoColetaRepository pontos;
    private final RotaRepository rotas;
    private final ReporteRepository reportes;
    private final Clock relogio;

    public PainelService(PontoColetaRepository pontos, RotaRepository rotas, ReporteRepository reportes, Clock relogio) {
        this.pontos = pontos;
        this.rotas = rotas;
        this.reportes = reportes;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    public PainelDto montar() {
        // início do mês corrente no fuso do relógio (America/Sao_Paulo)
        var inicioDoMes = LocalDate.now(relogio).withDayOfMonth(1).atStartOfDay(relogio.getZone()).toOffsetDateTime();
        var ultimos = reportes.findTop5ByStatusOrderByCriadoEmDesc(StatusReporte.ABERTO).stream()
                .map(ReporteAdminDto::de).toList();
        return new PainelDto(
                pontos.countByAtivoTrue(),
                pontos.count(),
                rotas.count(),
                reportes.countByStatus(StatusReporte.ABERTO),
                reportes.countByStatusAndResolvidoEmGreaterThanEqual(StatusReporte.RESOLVIDO, inicioDoMes),
                ultimos);
    }
}
