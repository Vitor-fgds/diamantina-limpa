package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.conta.Perfil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/** RN13 (renovação deslizante): token válido emitido há mais de 15 min → novo cookie de 60 min. */
class FiltroRenovacaoSessao extends OncePerRequestFilter {

    private final ServicoJwt jwt;
    private final CookieSessao cookie;

    FiltroRenovacaoSessao(ServicoJwt jwt, CookieSessao cookie) {
        this.jwt = jwt;
        this.cookie = cookie;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var autenticacao = SecurityContextHolder.getContextHolderStrategy().getContext().getAuthentication();
        if (autenticacao instanceof JwtAuthenticationToken token && jwt.precisaRenovar(token.getToken().getIssuedAt())) {
            var atual = token.getToken();
            var perfil = Perfil.valueOf(atual.getClaimAsString(ServicoJwt.CLAIM_PERFIL));
            var novo = jwt.emitir(Long.valueOf(atual.getSubject()), perfil);
            response.addHeader(HttpHeaders.SET_COOKIE, cookie.criar(novo).toString());
        }
        chain.doFilter(request, response);
    }
}
