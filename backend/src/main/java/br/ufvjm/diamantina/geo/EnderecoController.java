package br.ufvjm.diamantina.geo;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

/** Busca de endereços em Diamantina para o mapa (público). O navegador só fala com a nossa API. */
@RestController
public class EnderecoController {

    private final BuscaDeEnderecos busca;

    public EnderecoController(BuscaDeEnderecos busca) {
        this.busca = busca;
    }

    @GetMapping("/api/enderecos")
    ResponseEntity<List<Endereco>> buscar(@RequestParam(defaultValue = "") String q, HttpServletRequest request) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                .body(busca.buscar(q, request.getRemoteAddr()));
    }
}
