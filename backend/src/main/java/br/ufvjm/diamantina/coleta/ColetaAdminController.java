package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.PontoDto;
import br.ufvjm.diamantina.coleta.dto.PontoRequest;
import br.ufvjm.diamantina.coleta.dto.RotaDto;
import br.ufvjm.diamantina.coleta.dto.RotaRequest;
import br.ufvjm.diamantina.coleta.dto.SituacaoRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Manutenção de pontos e rotas (só ADMIN, garantido na ConfiguracaoSeguranca). */
@RestController
@RequestMapping("/api/admin")
public class ColetaAdminController {

    private final PontoService pontos;
    private final RotaService rotas;

    public ColetaAdminController(PontoService pontos, RotaService rotas) {
        this.pontos = pontos;
        this.rotas = rotas;
    }

    @PostMapping("/pontos")
    @ResponseStatus(HttpStatus.CREATED)
    PontoDto criarPonto(@Valid @RequestBody PontoRequest req, @AuthenticationPrincipal Jwt admin) {
        return pontos.criar(req, admin.getSubject());
    }

    @PutMapping("/pontos/{id}")
    PontoDto editarPonto(@PathVariable Long id, @Valid @RequestBody PontoRequest req, @AuthenticationPrincipal Jwt admin) {
        return pontos.editar(id, req, admin.getSubject());
    }

    @PatchMapping("/pontos/{id}/situacao")
    PontoDto mudarSituacao(@PathVariable Long id, @Valid @RequestBody SituacaoRequest req, @AuthenticationPrincipal Jwt admin) {
        return pontos.mudarSituacao(id, req.ativo(), admin.getSubject());
    }

    @DeleteMapping("/pontos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluirPonto(@PathVariable Long id, @AuthenticationPrincipal Jwt admin) {
        pontos.excluir(id, admin.getSubject());
    }

    @PostMapping("/rotas")
    @ResponseStatus(HttpStatus.CREATED)
    RotaDto criarRota(@Valid @RequestBody RotaRequest req, @AuthenticationPrincipal Jwt admin) {
        return rotas.criar(req, admin.getSubject());
    }

    @PutMapping("/rotas/{id}")
    RotaDto editarRota(@PathVariable Long id, @Valid @RequestBody RotaRequest req, @AuthenticationPrincipal Jwt admin) {
        return rotas.editar(id, req, admin.getSubject());
    }

    @DeleteMapping("/rotas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluirRota(@PathVariable Long id, @AuthenticationPrincipal Jwt admin) {
        rotas.excluir(id, admin.getSubject());
    }
}
