package br.ufvjm.diamantina.geo;

import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.LimiteExcedido;
import br.ufvjm.diamantina.comum.ServicoIndisponivel;
import br.ufvjm.diamantina.seguranca.LimitadorDeTentativas;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.hamcrest.Matchers.startsWith;

/** Busca de endereços sem rede: o Nominatim é simulado pelo MockRestServiceServer. */
class BuscaDeEnderecosTests {

    // Relógio parado: a espera de 1 s entre consultas não acontece nos testes.
    private final Clock relogio = Clock.fixed(Instant.parse("2026-11-30T12:00:00Z"), ZoneId.of("America/Sao_Paulo"));
    private MockRestServiceServer nominatim;
    private BuscaDeEnderecos busca;

    private static final String RESPOSTA = """
            [{"place_id": 1, "display_name": "Rua da Quitanda, Centro, Diamantina, Região Geográfica Imediata de Diamantina, Minas Gerais, Região Sudeste, 39100-000, Brasil",
              "lat": "-18.2489", "lon": "-43.6008", "type": "residential"},
             {"display_name": "Rua da Quitanda, Belo Horizonte, Minas Gerais, Brasil", "lat": "-19.92", "lon": "-43.94"}]
            """;

    @BeforeEach
    void preparar() {
        var construtor = RestClient.builder();
        nominatim = MockRestServiceServer.bindTo(construtor).build();
        busca = new BuscaDeEnderecos(construtor, "https://nominatim.exemplo", new LimitadorDeTentativas(relogio), relogio);
    }

    @Test
    void buscaSoEmDiamantinaComNomeCurtoECache() {
        nominatim.expect(once(), requestTo(startsWith("https://nominatim.exemplo/search")))
                .andExpect(method(HttpMethod.GET))
                .andExpect(queryParam("bounded", "1"))
                .andExpect(queryParam("viewbox", BuscaDeEnderecos.CAIXA))
                .andExpect(header("User-Agent", "DiamantinaLimpa/1.0 (projeto academico)"))
                .andRespond(withSuccess(RESPOSTA, MediaType.APPLICATION_JSON));

        var r = busca.buscar("  Rua da   Quitanda ", "1.1.1.1");
        assertThat(r).containsExactly(new Endereco("Rua da Quitanda, Centro, Diamantina", -18.2489, -43.6008));
        // Mesma busca (outra caixa e espaços): vem do cache, sem nova consulta.
        assertThat(busca.buscar("rua da quitanda", "2.2.2.2")).isEqualTo(r);
        nominatim.verify();
    }

    @Test
    void textoCurtoOuLongoDa422() {
        assertThatThrownBy(() -> busca.buscar("ab", "1.1.1.1")).isInstanceOf(ErroDeNegocio.class);
        assertThatThrownBy(() -> busca.buscar("a".repeat(121), "1.1.1.1")).isInstanceOf(ErroDeNegocio.class);
    }

    @Test
    void nominatimForaDoArDa503() {
        nominatim.expect(requestTo(startsWith("https://nominatim.exemplo/search"))).andRespond(withServerError());
        assertThatThrownBy(() -> busca.buscar("Rua do Bonfim", "1.1.1.1"))
                .isInstanceOf(ServicoIndisponivel.class)
                .hasMessageContaining("marque o local no mapa");
    }

    @Test
    void limitePorIp() {
        nominatim.expect(org.springframework.test.web.client.ExpectedCount.manyTimes(), requestTo(startsWith("https://nominatim.exemplo/search")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        for (int i = 0; i < 20; i++) {
            busca.buscar("Rua " + i + " do teste", "3.3.3.3");
        }
        assertThatThrownBy(() -> busca.buscar("Rua 99 do teste", "3.3.3.3")).isInstanceOf(LimiteExcedido.class);
    }
}
