package br.ufvjm.diamantina.geo;

import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.LimiteExcedido;
import br.ufvjm.diamantina.comum.NaoEncontrado;
import br.ufvjm.diamantina.comum.ServicoIndisponivel;
import br.ufvjm.diamantina.seguranca.LimitadorDeTentativas;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** Caminho pelas ruas sem rede: o OSRM é simulado pelo MockRestServiceServer. */
class CaminhoPelasRuasTests {

    private final Clock relogio = Clock.fixed(Instant.parse("2026-12-02T12:00:00Z"), ZoneId.of("America/Sao_Paulo"));
    private MockRestServiceServer osrm;
    private CaminhoPelasRuas caminhos;

    private static final String DE = "-18.24526,-43.59673";
    private static final String PARA = "-18.24657,-43.6013";
    private static final String RESPOSTA = """
            {"code": "Ok", "routes": [{"distance": 789.7, "duration": 631.7, "weight": 74.6,
              "geometry": {"type": "LineString", "coordinates": [[-43.596346, -18.243858], [-43.5964654, -18.2437211], [-43.6013, -18.24657]]}}],
             "waypoints": []}
            """;

    @BeforeEach
    void preparar() {
        var construtor = RestClient.builder();
        osrm = MockRestServiceServer.bindTo(construtor).build();
        caminhos = new CaminhoPelasRuas(construtor, "https://osrm.exemplo", new LimitadorDeTentativas(relogio), relogio);
    }

    @Test
    void caminhoAPeComTrajetoEmLatLngECache() {
        osrm.expect(once(), requestTo(startsWith("https://osrm.exemplo/routed-foot/route/v1/driving/-43.59673,-18.24526;-43.60130,-18.24657")))
                .andExpect(method(HttpMethod.GET))
                .andExpect(queryParam("geometries", "geojson"))
                .andExpect(header("User-Agent", "DiamantinaLimpa/1.0 (projeto academico)"))
                .andRespond(withSuccess(RESPOSTA, MediaType.APPLICATION_JSON));

        var c = caminhos.tracar(DE, PARA, "pe", "1.1.1.1");
        assertThat(c.metros()).isEqualTo(790);
        assertThat(c.segundos()).isEqualTo(632);
        assertThat(c.trajeto()).hasSize(3);
        assertThat(c.trajeto().get(1)).containsExactly(-18.24372, -43.59647);
        // Mesmo caminho (posição a menos de 10 m): vem do cache, sem nova consulta.
        assertThat(caminhos.tracar("-18.245262,-43.596731", PARA, "", "2.2.2.2")).isSameAs(c);
        osrm.verify();
    }

    @Test
    void deCarroUsaOutroPerfil() {
        osrm.expect(once(), requestTo(startsWith("https://osrm.exemplo/routed-car/route/v1/driving/")))
                .andRespond(withSuccess(RESPOSTA, MediaType.APPLICATION_JSON));
        assertThat(caminhos.tracar(DE, PARA, "carro", "1.1.1.1").metros()).isEqualTo(790);
        osrm.verify();
    }

    @Test
    void localForaDoFormatoOuDeDiamantinaDa422() {
        assertThatThrownBy(() -> caminhos.tracar("abc", PARA, "pe", "1.1.1.1"))
                .isInstanceOf(ErroDeNegocio.class)
                .satisfies(e -> assertThat(((ErroDeNegocio) e).erros()).containsKey("de"));
        assertThatThrownBy(() -> caminhos.tracar(DE, "-19.92,-43.94", "pe", "1.1.1.1"))
                .isInstanceOf(ErroDeNegocio.class)
                .satisfies(e -> assertThat(((ErroDeNegocio) e).erros()).containsEntry("para", "o local precisa ficar em Diamantina."));
        assertThatThrownBy(() -> caminhos.tracar(DE, PARA, "bicicleta", "1.1.1.1")).isInstanceOf(ErroDeNegocio.class);
    }

    @Test
    void semCaminhoDa404() {
        osrm.expect(requestTo(startsWith("https://osrm.exemplo/"))).andRespond(withSuccess("{\"code\": \"NoRoute\", \"routes\": []}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> caminhos.tracar(DE, PARA, "pe", "1.1.1.1")).isInstanceOf(NaoEncontrado.class);
    }

    @Test
    void osrmForaDoArDa503() {
        osrm.expect(requestTo(startsWith("https://osrm.exemplo/"))).andRespond(withServerError());
        assertThatThrownBy(() -> caminhos.tracar(DE, PARA, "pe", "1.1.1.1"))
                .isInstanceOf(ServicoIndisponivel.class)
                .hasMessageContaining("Abrir no OpenStreetMap");
    }

    @Test
    void limitePorIp() {
        osrm.expect(ExpectedCount.manyTimes(), requestTo(startsWith("https://osrm.exemplo/")))
                .andRespond(withSuccess(RESPOSTA, MediaType.APPLICATION_JSON));
        for (int i = 0; i < CaminhoPelasRuas.LIMITE_POR_MINUTO; i++) {
            caminhos.tracar(String.format(java.util.Locale.ROOT, "-18.24%03d,-43.597", i * 10), PARA, "pe", "3.3.3.3");
        }
        assertThatThrownBy(() -> caminhos.tracar("-18.2300,-43.597", PARA, "pe", "3.3.3.3")).isInstanceOf(LimiteExcedido.class);
    }
}
