package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.ItemDescarteDto;
import br.ufvjm.diamantina.coleta.dto.PontoDto;
import br.ufvjm.diamantina.coleta.dto.RotaDto;
import br.ufvjm.diamantina.coleta.dto.TipoColetaDto;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

/** Leitura pública (sem login). Mudam pouco: cache de 5 minutos no navegador. */
@RestController
@RequestMapping("/api")
public class ColetaPublicaController {

    static final CacheControl CINCO_MINUTOS = CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic();

    private final CatalogoService catalogo;
    private final PontoService pontos;
    private final RotaService rotas;

    public ColetaPublicaController(CatalogoService catalogo, PontoService pontos, RotaService rotas) {
        this.catalogo = catalogo;
        this.pontos = pontos;
        this.rotas = rotas;
    }

    @GetMapping("/tipos")
    ResponseEntity<List<TipoColetaDto>> tipos() {
        return comCache(catalogo.tipos());
    }

    @GetMapping("/pontos")
    ResponseEntity<List<PontoDto>> pontos() {
        return comCache(pontos.listar());
    }

    @GetMapping("/pontos/{id}")
    ResponseEntity<PontoDto> ponto(@PathVariable Long id) {
        return comCache(pontos.buscar(id));
    }

    @GetMapping("/rotas")
    ResponseEntity<List<RotaDto>> rotas() {
        return comCache(rotas.listar());
    }

    @GetMapping("/itens")
    ResponseEntity<List<ItemDescarteDto>> itens() {
        return comCache(catalogo.itens());
    }

    private static <T> ResponseEntity<T> comCache(T corpo) {
        return ResponseEntity.ok().cacheControl(CINCO_MINUTOS).body(corpo);
    }
}
