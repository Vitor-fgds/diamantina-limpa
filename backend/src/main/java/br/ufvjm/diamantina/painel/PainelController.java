package br.ufvjm.diamantina.painel;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/admin/painel (só ADMIN, garantido na ConfiguracaoSeguranca). */
@RestController
public class PainelController {

    private final PainelService painel;

    public PainelController(PainelService painel) {
        this.painel = painel;
    }

    @GetMapping("/api/admin/painel")
    PainelDto painel() {
        return painel.montar();
    }
}
