package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.reporte.dto.ReporteDto;
import br.ufvjm.diamantina.reporte.dto.ReporteRequest;
import br.ufvjm.diamantina.seguranca.ServicoJwt;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

/** Reportes da pessoa logada (/api/reportes/** exige sessão; ver ConfiguracaoSeguranca). */
@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final ReporteService reportes;

    public ReporteController(ReporteService reportes) {
        this.reportes = reportes;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    ReporteDto criar(@Valid @RequestPart("dados") ReporteRequest dados,
                     @RequestPart(name = "foto", required = false) MultipartFile foto,
                     @AuthenticationPrincipal Jwt token) {
        return reportes.criar(dados, foto, id(token));
    }

    @GetMapping("/meus")
    List<ReporteDto> meus(@AuthenticationPrincipal Jwt token) {
        return reportes.meus(id(token));
    }

    @GetMapping("/{id}")
    ReporteDto buscar(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        return reportes.buscar(id, id(token), admin(token));
    }

    @GetMapping("/{id}/foto")
    ResponseEntity<Resource> foto(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        var caminho = reportes.foto(id, id(token), admin(token));
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().build().toString())
                .body(new FileSystemResource(caminho));
    }

    private static Long id(Jwt token) {
        return Long.valueOf(token.getSubject());
    }

    private static boolean admin(Jwt token) {
        return Perfil.ADMIN.name().equals(token.getClaimAsString(ServicoJwt.CLAIM_PERFIL));
    }
}
