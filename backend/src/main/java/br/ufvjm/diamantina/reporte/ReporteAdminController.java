package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.reporte.dto.ReporteAdminDto;
import br.ufvjm.diamantina.reporte.dto.DescartarRequest;
import br.ufvjm.diamantina.reporte.dto.ResolverRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Reportes vistos pelo administrador (/api/admin/** só ADMIN; ver ConfiguracaoSeguranca). */
@RestController
@RequestMapping("/api/admin/reportes")
public class ReporteAdminController {

    private final ReporteService reportes;

    public ReporteAdminController(ReporteService reportes) {
        this.reportes = reportes;
    }

    @GetMapping
    List<ReporteAdminDto> listar(@RequestParam(required = false) StatusReporte status,
                                 @RequestParam(required = false) TipoReporte tipo) {
        return reportes.listar(status, tipo);
    }

    @GetMapping("/{id}")
    ReporteAdminDto buscar(@PathVariable Long id) {
        return reportes.buscarAdmin(id);
    }

    @PatchMapping("/{id}/resolver")
    ReporteAdminDto resolver(@PathVariable Long id, @Valid @RequestBody(required = false) ResolverRequest req,
                             @AuthenticationPrincipal Jwt admin) {
        return reportes.resolver(id, req == null ? null : req.observacao(), Long.valueOf(admin.getSubject()));
    }

    @PatchMapping("/{id}/descartar")
    ReporteAdminDto descartar(@PathVariable Long id, @Valid @RequestBody DescartarRequest req, @AuthenticationPrincipal Jwt admin) {
        return reportes.descartar(id, req.motivo(), Long.valueOf(admin.getSubject()));
    }
}
