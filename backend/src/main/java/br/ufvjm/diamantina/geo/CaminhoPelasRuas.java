package br.ufvjm.diamantina.geo;

import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.NaoEncontrado;
import br.ufvjm.diamantina.comum.ServicoIndisponivel;
import br.ufvjm.diamantina.reporte.ReporteService;
import br.ufvjm.diamantina.seguranca.LimitadorDeTentativas;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Caminho pelas ruas (a pé ou de carro) pelo OSRM da FOSSGIS, o mesmo serviço do "Como chegar" do OpenStreetMap.
 * Feito pelo servidor, como a busca de endereços: a CSP continua com connect-src 'self'.
 * A posição de quem pede não é gravada nem vai para o log; o cache guarda só coordenadas arredondadas (~10 m).
 */
@Service
public class CaminhoPelasRuas {

    private static final Logger log = LoggerFactory.getLogger(CaminhoPelasRuas.class);
    private static final int CACHE_MAXIMO = 300;
    private static final Duration CACHE_VALIDADE = Duration.ofMinutes(10);
    static final int LIMITE_POR_MINUTO = 30;
    private static final String FORA_DO_AR =
            "o serviço de rotas não respondeu agora. Tente de novo em instantes ou use \"Abrir no OpenStreetMap\".";

    /** Modo de deslocamento: perfil do OSRM da FOSSGIS. */
    public enum Modo {
        PE("routed-foot"), CARRO("routed-car");

        final String perfil;

        Modo(String perfil) {
            this.perfil = perfil;
        }

        static Modo de(String texto) {
            if (texto == null || texto.isBlank() || texto.equalsIgnoreCase("pe")) {
                return PE;
            }
            if (texto.equalsIgnoreCase("carro")) {
                return CARRO;
            }
            throw ErroDeNegocio.campo("modo", "escolha a pé ou de carro.");
        }
    }

    record Posicao(double lat, double lng) {
        /** "lat,lng" com até 5 casas (cerca de 1 m): o suficiente e nada além. */
        String osrm() {
            return String.format(Locale.ROOT, "%.5f,%.5f", lng, lat);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Geometria(List<List<Double>> coordinates) { }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RotaOsrm(double distance, double duration, Geometria geometry) { }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RespostaOsrm(String code, List<RotaOsrm> routes) { }

    private record Guardado(Caminho caminho, Instant quando) { }

    private final RestClient cliente;
    private final LimitadorDeTentativas limitador;
    private final Clock relogio;
    private final Map<String, Guardado> cache = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Guardado> maisAntigo) {
            return size() > CACHE_MAXIMO;
        }
    };

    @Autowired
    public CaminhoPelasRuas(@Value("${dl.rotas-url:https://routing.openstreetmap.de}") String url,
                            LimitadorDeTentativas limitador, Clock relogio) {
        this(RestClient.builder().requestFactory(fabrica()), url, limitador, relogio);
    }

    CaminhoPelasRuas(RestClient.Builder construtor, String url, LimitadorDeTentativas limitador, Clock relogio) {
        this.cliente = construtor.baseUrl(url)
                .defaultHeader(HttpHeaders.USER_AGENT, "DiamantinaLimpa/1.0 (projeto academico)")
                .build();
        this.limitador = limitador;
        this.relogio = relogio;
    }

    private static SimpleClientHttpRequestFactory fabrica() {
        var f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(3));
        f.setReadTimeout(Duration.ofSeconds(8));
        return f;
    }

    public Caminho tracar(String de, String para, String modo, String ip) {
        var origem = ler("de", de);
        var destino = ler("para", para);
        var m = Modo.de(modo);
        var chave = m + ":" + arredondar(origem) + ";" + arredondar(destino);
        var agora = relogio.instant();
        synchronized (cache) {
            var g = cache.get(chave);
            if (g != null && g.quando().plus(CACHE_VALIDADE).isAfter(agora)) {
                return g.caminho();
            }
        }
        var chaveIp = "caminho:" + ip;
        limitador.verificar(chaveIp, LIMITE_POR_MINUTO, Duration.ofMinutes(1),
                "muitas rotas seguidas. Espere um minuto e tente de novo.");
        limitador.registrar(chaveIp);
        var caminho = consultar(m, origem, destino);
        synchronized (cache) {
            cache.put(chave, new Guardado(caminho, agora));
        }
        return caminho;
    }

    /** "-18.2452,-43.5967" → posição dentro de Diamantina; qualquer outra coisa → 422 no campo. */
    static Posicao ler(String campo, String texto) {
        var partes = texto == null ? new String[0] : texto.strip().split("\\s*,\\s*");
        try {
            if (partes.length == 2) {
                var p = new Posicao(Double.parseDouble(partes[0]), Double.parseDouble(partes[1]));
                if (ReporteService.dentroDeDiamantina(p.lat(), p.lng())) {
                    return p;
                }
                throw ErroDeNegocio.campo(campo, "o local precisa ficar em Diamantina.");
            }
        } catch (NumberFormatException e) {
            // cai no erro de formato abaixo
        }
        throw ErroDeNegocio.campo(campo, "informe o local como latitude,longitude.");
    }

    private static String arredondar(Posicao p) {
        return String.format(Locale.ROOT, "%.4f,%.4f", p.lat(), p.lng());
    }

    private Caminho consultar(Modo modo, Posicao origem, Posicao destino) {
        RespostaOsrm r;
        try {
            // Caminho montado só com números formatados por nós: "," e ";" ficam literais, como o OSRM espera.
            var caminho = "/" + modo.perfil + "/route/v1/driving/" + origem.osrm() + ";" + destino.osrm();
            r = cliente.get()
                    .uri(u -> u.path(caminho)
                            .queryParam("overview", "full")
                            .queryParam("geometries", "geojson")
                            .build())
                    .retrieve()
                    .body(RespostaOsrm.class);
        } catch (RestClientException e) {
            log.warn("Serviço de rotas falhou: {}", e.getClass().getSimpleName());
            throw new ServicoIndisponivel(FORA_DO_AR);
        }
        if (r == null || !"Ok".equals(r.code()) || r.routes() == null || r.routes().isEmpty()
                || r.routes().getFirst().geometry() == null) {
            throw new NaoEncontrado();
        }
        return converter(r.routes().getFirst());
    }

    static Caminho converter(RotaOsrm rota) {
        var trajeto = new ArrayList<double[]>();
        for (var c : rota.geometry().coordinates()) {
            if (c != null && c.size() >= 2) {
                trajeto.add(new double[] {arred5(c.get(1)), arred5(c.get(0))});
            }
        }
        return new Caminho(Math.round(rota.distance()), Math.round(rota.duration()), List.copyOf(trajeto));
    }

    private static double arred5(double v) {
        return Math.round(v * 100_000d) / 100_000d;
    }
}
