package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.config.PropriedadesDl;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;
import org.springframework.web.util.WebUtils;

import java.time.Duration;

/** Cookie DL_SESSAO com o JWT: HttpOnly, SameSite=Lax, Secure em produção, 60 min. */
@Component
public class CookieSessao {

    public static final String NOME = "DL_SESSAO";

    private final boolean seguro;

    public CookieSessao(PropriedadesDl props) {
        this.seguro = props.cookieSeguro();
    }

    public ResponseCookie criar(String jwt) {
        return base(jwt, ServicoJwt.VALIDADE);
    }

    /** Mesmo cookie com Max-Age=0: o navegador apaga. */
    public ResponseCookie apagar() {
        return base("", Duration.ZERO);
    }

    public static String ler(HttpServletRequest request) {
        var cookie = WebUtils.getCookie(request, NOME);
        return cookie == null || cookie.getValue().isBlank() ? null : cookie.getValue();
    }

    private ResponseCookie base(String valor, Duration duracao) {
        return ResponseCookie.from(NOME, valor)
                .httpOnly(true)
                .secure(seguro)
                .sameSite("Lax")
                .path("/")
                .maxAge(duracao)
                .build();
    }
}
