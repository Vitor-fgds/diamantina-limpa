package br.ufvjm.diamantina.seguranca;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * Lê o JWT só do cookie DL_SESSAO (nunca do cabeçalho Authorization).
 * Em rotas públicas e fora de /api o cookie é ignorado: sessão vencida não atrapalha o mapa, o login nem o logout.
 */
class ResolvedorDeTokenDoCookie implements BearerTokenResolver {

    private final RequestMatcher protegidas;

    ResolvedorDeTokenDoCookie(RequestMatcher protegidas) {
        this.protegidas = protegidas;
    }

    @Override
    public String resolve(HttpServletRequest request) {
        return protegidas.matches(request) ? CookieSessao.ler(request) : null;
    }
}
