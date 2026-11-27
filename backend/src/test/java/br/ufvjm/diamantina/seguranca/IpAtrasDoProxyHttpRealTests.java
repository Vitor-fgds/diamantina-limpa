package br.ufvjm.diamantina.seguranca;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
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
 * Perfil prod num Tomcat de verdade (o MockMvc não passa pela RemoteIpValve): o IP do limite de tentativas é o que o
 * proxy acrescentou no fim do X-Forwarded-For, não o primeiro valor, que o cliente escolhe.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles({"test", "prod"})
class IpAtrasDoProxyHttpRealTests {

    private static final String EMAIL = "forcabruta@exemplo.com";

    @LocalServerPort int porta;
    @Autowired LimitadorDeTentativas limitador;

    private final CookieManager cookies = new CookieManager();
    private final HttpClient cliente = HttpClient.newBuilder().cookieHandler(cookies).build();
    private String xsrf;

    @BeforeEach
    void preparar() throws Exception {
        limitador.limpar();
        cliente.send(HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/auth/csrf")).GET().build(),
                HttpResponse.BodyHandlers.discarding());
        xsrf = cookies.getCookieStore().getCookies().stream()
                .filter(c -> c.getName().equals("XSRF-TOKEN")).map(HttpCookie::getValue).findFirst().orElseThrow();
    }

    @Test
    void trocarOPrimeiroIpDoXForwardedForNaoFuraOLimiteDeLogin() throws Exception {
        for (int i = 1; i <= 5; i++) {
            assertThat(login("198.51.100." + i + ", 203.0.113.7")).isEqualTo(401);
        }
        assertThat(login("198.51.100.99, 203.0.113.7")).isEqualTo(429);
        // Outro cliente de verdade (outro IP acrescentado pelo proxy) não fica preso no mesmo limite.
        assertThat(login("198.51.100.99, 203.0.113.8")).isEqualTo(401);
    }

    private int login(String xForwardedFor) throws Exception {
        var corpo = HttpRequest.BodyPublishers.ofString("{\"email\":\"" + EMAIL + "\",\"senha\":\"errada123\"}");
        var requisicao = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/auth/login"))
                .header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", xsrf)
                .header("X-Forwarded-For", xForwardedFor)
                .POST(corpo).build();
        return cliente.send(requisicao, HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
