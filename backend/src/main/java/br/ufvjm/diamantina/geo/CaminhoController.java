package br.ufvjm.diamantina.geo;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Caminho pelas ruas até um ponto de coleta (público). A resposta não vai para caches compartilhados. */
@RestController
public class CaminhoController {

    private final CaminhoPelasRuas caminhos;

    public CaminhoController(CaminhoPelasRuas caminhos) {
        this.caminhos = caminhos;
    }

    @GetMapping("/api/caminho")
    ResponseEntity<Caminho> tracar(@RequestParam(defaultValue = "") String de, @RequestParam(defaultValue = "") String para,
                                   @RequestParam(defaultValue = "pe") String modo, HttpServletRequest request) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(caminhos.tracar(de, para, modo, request.getRemoteAddr()));
    }
}
