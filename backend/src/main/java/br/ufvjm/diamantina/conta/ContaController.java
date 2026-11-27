package br.ufvjm.diamantina.conta;

import br.ufvjm.diamantina.conta.dto.CadastroRequest;
import br.ufvjm.diamantina.conta.dto.LoginRequest;
import br.ufvjm.diamantina.conta.dto.UsuarioDto;
import br.ufvjm.diamantina.seguranca.CookieSessao;
import br.ufvjm.diamantina.seguranca.ServicoJwt;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** /api/auth: CSRF, cadastro (já entra), login, logout e conta atual. A sessão é o cookie DL_SESSAO. */
@RestController
@RequestMapping("/api/auth")
public class ContaController {

    private final ContaService contas;
    private final ServicoJwt jwt;
    private final CookieSessao cookie;

    public ContaController(ContaService contas, ServicoJwt jwt, CookieSessao cookie) {
        this.contas = contas;
        this.jwt = jwt;
        this.cookie = cookie;
    }

    /** Ler o token faz o Spring Security gravar o cookie XSRF-TOKEN. */
    @GetMapping("/csrf")
    ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/cadastro")
    ResponseEntity<UsuarioDto> cadastrar(@Valid @RequestBody CadastroRequest req, HttpServletRequest request) {
        var usuario = contas.cadastrar(req, request.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED).header(HttpHeaders.SET_COOKIE, sessao(usuario)).body(usuario);
    }

    @PostMapping("/login")
    ResponseEntity<UsuarioDto> entrar(@Valid @RequestBody LoginRequest req, HttpServletRequest request) {
        var usuario = contas.entrar(req, request.getRemoteAddr());
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, sessao(usuario)).body(usuario);
    }

    @PostMapping("/logout")
    ResponseEntity<Void> sair() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie.apagar().toString()).build();
    }

    @GetMapping("/me")
    UsuarioDto eu(@AuthenticationPrincipal Jwt token) {
        return contas.atual(Long.valueOf(token.getSubject()));
    }

    private String sessao(UsuarioDto usuario) {
        return cookie.criar(jwt.emitir(usuario.id(), usuario.perfil())).toString();
    }
}
