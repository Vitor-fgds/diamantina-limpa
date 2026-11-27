package br.ufvjm.diamantina.seguranca;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.net.CookieManager;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * CSRF de ponta a ponta num servidor de verdade (o MockMvc troca o repositório de cookie por um de sessão):
 * o app pede /api/auth/csrf, lê o cookie XSRF-TOKEN e devolve o valor no cabeçalho X-XSRF-TOKEN.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CsrfHttpRealTests {

    @LocalServerPort int porta;

    @Test
    void cookieXsrfLegivelPeloScriptEConferidoNoCabecalho() throws Exception {
        var cookies = new CookieManager();
        var cliente = HttpClient.newBuilder().cookieHandler(cookies).build();

        var csrf = cliente.send(HttpRequest.newBuilder(uri("/api/auth/csrf")).GET().build(), HttpResponse.BodyHandlers.discarding());
        assertThat(csrf.statusCode()).isEqualTo(204);
        HttpCookie xsrf = cookies.getCookieStore().getCookies().stream()
                .filter(c -> c.getName().equals("XSRF-TOKEN")).findFirst().orElseThrow();
        assertThat(xsrf.isHttpOnly()).isFalse();

        var corpo = HttpRequest.BodyPublishers.ofString("{\"email\":\"ninguem@exemplo.com\",\"senha\":\"errada123\"}");
        var semCabecalho = cliente.send(HttpRequest.newBuilder(uri("/api/auth/login"))
                .header("Content-Type", "application/json").POST(corpo).build(), HttpResponse.BodyHandlers.ofString());
        assertThat(semCabecalho.statusCode()).isEqualTo(403);

        var comCabecalho = cliente.send(HttpRequest.newBuilder(uri("/api/auth/login"))
                .header("Content-Type", "application/json").header("X-XSRF-TOKEN", xsrf.getValue())
                .POST(corpo).build(), HttpResponse.BodyHandlers.ofString());
        assertThat(comCabecalho.statusCode()).isEqualTo(401); // passou do CSRF; só o login está errado
    }

    private URI uri(String caminho) {
        return URI.create("http://localhost:" + porta + caminho);
    }
}
