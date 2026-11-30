package br.ufvjm.diamantina.geo;

import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.ServicoIndisponivel;
import br.ufvjm.diamantina.reporte.ReporteService;
import br.ufvjm.diamantina.seguranca.LimitadorDeTentativas;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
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
 * Busca de endereços pelo Nominatim (OpenStreetMap), feita pelo servidor:
 * a CSP continua com connect-src 'self' e o IP de quem usa o site não vai para fora.
 * Respeita a política de uso do Nominatim: no máximo 1 consulta por segundo, User-Agent próprio,
 * cache das respostas e busca só ao enviar (nada de autocompletar a cada letra).
 */
@Service
public class BuscaDeEnderecos {

    private static final Logger log = LoggerFactory.getLogger(BuscaDeEnderecos.class);
    /** Caixa de ~15 km em volta do centro de Diamantina (lng1,lat1,lng2,lat2). */
    static final String CAIXA = "-43.74,-18.11,-43.46,-18.39";
    static final int MAXIMO = 5;
    private static final int CACHE_MAXIMO = 200;
    private static final Duration CACHE_VALIDADE = Duration.ofHours(24);
    private static final Duration INTERVALO = Duration.ofSeconds(1);
    private static final String FORA_DO_AR =
            "a busca de endereços não respondeu agora. Tente de novo em instantes ou marque o local no mapa.";

    private record Guardado(List<Endereco> resultado, Instant quando) { }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Bruto(@JsonProperty("display_name") String nome, String lat, String lon) { }

    private final RestClient cliente;
    private final LimitadorDeTentativas limitador;
    private final Clock relogio;
    private final Map<String, Guardado> cache = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Guardado> maisAntigo) {
            return size() > CACHE_MAXIMO;
        }
    };
    private Instant ultimaConsulta = Instant.EPOCH;

    @Autowired
    public BuscaDeEnderecos(@Value("${dl.nominatim-url:https://nominatim.openstreetmap.org}") String url,
                            LimitadorDeTentativas limitador, Clock relogio) {
        this(RestClient.builder().requestFactory(fabrica()), url, limitador, relogio);
    }

    BuscaDeEnderecos(RestClient.Builder construtor, String url, LimitadorDeTentativas limitador, Clock relogio) {
        this.cliente = construtor.baseUrl(url)
                .defaultHeader(HttpHeaders.USER_AGENT, "DiamantinaLimpa/1.0 (projeto academico)")
                .defaultHeader(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                .build();
        this.limitador = limitador;
        this.relogio = relogio;
    }

    private static SimpleClientHttpRequestFactory fabrica() {
        var f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(3));
        f.setReadTimeout(Duration.ofSeconds(5));
        return f;
    }

    public List<Endereco> buscar(String texto, String ip) {
        var q = texto == null ? "" : texto.strip().replaceAll("\\s+", " ");
        if (q.length() < 3) {
            throw ErroDeNegocio.campo("q", "digite pelo menos 3 letras do endereço.");
        }
        if (q.length() > 120) {
            throw ErroDeNegocio.campo("q", "o endereço pode ter até 120 caracteres.");
        }
        var chave = q.toLowerCase(Locale.ROOT);
        var agora = relogio.instant();
        synchronized (cache) {
            var g = cache.get(chave);
            if (g != null && g.quando().plus(CACHE_VALIDADE).isAfter(agora)) {
                return g.resultado();
            }
        }
        var chaveIp = "endereco:" + ip;
        limitador.verificar(chaveIp, 20, Duration.ofMinutes(1),
                "muitas buscas seguidas. Espere um minuto e tente de novo.");
        limitador.registrar(chaveIp);
        var resultado = consultar(q);
        synchronized (cache) {
            cache.put(chave, new Guardado(resultado, agora));
        }
        return resultado;
    }

    /** Uma consulta por vez e no máximo uma por segundo (política do Nominatim). */
    private synchronized List<Endereco> consultar(String q) {
        esperarAVez();
        try {
            Bruto[] brutos = cliente.get()
                    .uri(u -> u.path("/search")
                            .queryParam("q", q)
                            .queryParam("format", "jsonv2")
                            .queryParam("countrycodes", "br")
                            .queryParam("viewbox", CAIXA)
                            .queryParam("bounded", 1)
                            .queryParam("limit", MAXIMO)
                            .build())
                    .retrieve()
                    .body(Bruto[].class);
            return converter(brutos);
        } catch (RestClientException e) {
            log.warn("Busca de endereços falhou: {}", e.getMessage());
            throw new ServicoIndisponivel(FORA_DO_AR);
        } finally {
            ultimaConsulta = relogio.instant();
        }
    }

    private void esperarAVez() {
        var falta = Duration.between(relogio.instant(), ultimaConsulta.plus(INTERVALO));
        if (!falta.isNegative() && !falta.isZero()) {
            try {
                Thread.sleep(falta);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new ServicoIndisponivel(FORA_DO_AR);
            }
        }
    }

    static List<Endereco> converter(Bruto[] brutos) {
        var lista = new ArrayList<Endereco>();
        if (brutos == null) {
            return lista;
        }
        for (var b : brutos) {
            try {
                double lat = Double.parseDouble(b.lat());
                double lng = Double.parseDouble(b.lon());
                if (b.nome() != null && ReporteService.dentroDeDiamantina(lat, lng)) {
                    lista.add(new Endereco(nomeCurto(b.nome()), lat, lng));
                }
            } catch (NumberFormatException | NullPointerException e) {
                // resultado sem posição: ignora
            }
        }
        return lista;
    }

    /** "Rua da Quitanda, Centro, Diamantina, Região ..., Minas Gerais, ..., Brasil" → "Rua da Quitanda, Centro, Diamantina". */
    static String nomeCurto(String completo) {
        var partes = completo.split(",\\s*");
        var curto = new ArrayList<String>();
        for (var p : partes) {
            if (p.equalsIgnoreCase("Diamantina") || p.startsWith("Região") || p.equals("Minas Gerais")) {
                break;
            }
            if (curto.size() < 3) {
                curto.add(p);
            }
        }
        curto.add("Diamantina");
        return String.join(", ", curto);
    }
}
