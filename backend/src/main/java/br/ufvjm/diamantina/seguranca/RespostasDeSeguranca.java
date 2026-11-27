package br.ufvjm.diamantina.seguranca;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;

/** 401 e 403 do Spring Security no mesmo formato ProblemDetail do resto da API. */
@Component
class RespostasDeSeguranca implements AuthenticationEntryPoint, AccessDeniedHandler {

    static final String SEM_SESSAO = "Entre na sua conta para continuar.";
    static final String SESSAO_EXPIROU = "Sua sessão expirou. Entre de novo.";
    static final String CSRF = "Sua sessão de segurança expirou. Recarregue a página.";
    static final String SEM_PERMISSAO = "Você não tem permissão para fazer isso.";

    private final JsonMapper json;
    private final CookieSessao cookie;

    RespostasDeSeguranca(JsonMapper json, CookieSessao cookie) {
        this.json = json;
        this.cookie = cookie;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException ex)
            throws IOException {
        if (ex instanceof OAuth2AuthenticationException) { // token vencido, adulterado ou ilegível
            response.addHeader(HttpHeaders.SET_COOKIE, cookie.apagar().toString());
            escrever(request, response, HttpStatus.UNAUTHORIZED, "Não autenticado", SESSAO_EXPIROU);
        } else {
            escrever(request, response, HttpStatus.UNAUTHORIZED, "Não autenticado", SEM_SESSAO);
        }
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException ex)
            throws IOException {
        var detalhe = ex instanceof CsrfException ? CSRF : SEM_PERMISSAO;
        escrever(request, response, HttpStatus.FORBIDDEN, "Acesso negado", detalhe);
    }

    private void escrever(HttpServletRequest request, HttpServletResponse response, HttpStatus status,
                          String titulo, String detalhe) throws IOException {
        var corpo = new LinkedHashMap<String, Object>();
        corpo.put("type", "about:blank");
        corpo.put("title", titulo);
        corpo.put("status", status.value());
        corpo.put("detail", detalhe);
        corpo.put("instance", request.getRequestURI());
        response.setStatus(status.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(response.getOutputStream(), corpo);
    }
}
