package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SegurancaEContaTests {

    static final String SENHA = "segredo123";

    @Autowired MockMvc mvc;
    @Autowired ServicoJwt jwt;
    @Autowired LimitadorDeTentativas limitador;
    @Autowired UsuarioRepository usuarios;
    @Autowired PasswordEncoder senhas;
    @Autowired PropriedadesDl props;

    @BeforeEach
    void zerarLimites() {
        limitador.limpar();
    }

    // ---------- cadastro ----------

    @Test
    void cadastroCria201EJaEntra() throws Exception {
        var r = mvc.perform(cadastro("Ana Souza", "ana@exemplo.com", SENHA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("ana@exemplo.com"))
                .andExpect(jsonPath("$.perfil").value("USUARIO"))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andReturn();
        var setCookie = cookieDeSessao(r).orElseThrow();
        assertThat(setCookie).contains("HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=3600");

        mvc.perform(get("/api/auth/me").cookie(new Cookie(CookieSessao.NOME, valor(setCookie))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Ana Souza"));
    }

    @Test
    void emailRepetidoSemDiferenciarMaiusculasDa409() throws Exception {
        mvc.perform(cadastro("Ana", "ana@exemplo.com", SENHA)).andExpect(status().isCreated());
        mvc.perform(cadastro("Outra Ana", "ANA@Exemplo.COM", SENHA))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("já existe uma conta com este e-mail."));
    }

    @Test
    void senhaFracaDa422NoCampoSenha() throws Exception {
        mvc.perform(cadastro("Ana", "ana@exemplo.com", "sosletras"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.senha").value("use letras e números na senha."));
        mvc.perform(cadastro("Ana", "ana@exemplo.com", "a1"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.senha").exists());
    }

    @Test
    void sextoCadastroDoMesmoIpNaHoraDa429() throws Exception {
        for (int i = 1; i <= 5; i++) {
            mvc.perform(cadastro("Pessoa " + i, "p" + i + "@exemplo.com", SENHA)).andExpect(status().isCreated());
        }
        mvc.perform(cadastro("Pessoa 6", "p6@exemplo.com", SENHA))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.detail").value("muitas contas criadas por aqui. Espere 1 hora e tente de novo."));
    }

    // ---------- login ----------

    @Test
    void loginCertoDevolveUsuarioECookie() throws Exception {
        var cidadao = cidadao();
        var r = mvc.perform(login(" " + cidadao.getEmail().toUpperCase(), SENHA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(cidadao.getId()))
                .andReturn();
        assertThat(cookieDeSessao(r)).isPresent();
    }

    @Test
    void loginErradoTemMensagemGenerica() throws Exception {
        var cidadao = cidadao();
        mvc.perform(login(cidadao.getEmail(), "outra123"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("E-mail ou senha incorretos."))
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
        mvc.perform(login("ninguem@exemplo.com", SENHA))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("E-mail ou senha incorretos."));
    }

    @Test
    void sextaTentativaNoMinutoDa429MesmoComSenhaCerta() throws Exception {
        var cidadao = cidadao();
        for (int i = 0; i < 5; i++) {
            mvc.perform(login(cidadao.getEmail(), "errada123")).andExpect(status().isUnauthorized());
        }
        mvc.perform(login(cidadao.getEmail(), SENHA))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.detail").value("muitas tentativas. Espere 1 minuto e tente de novo."));
    }

    // ---------- acesso ----------

    @Test
    void semCookieDa401EmProblemDetail() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value("Entre na sua conta para continuar."));
        mvc.perform(get("/api/reportes/meus")).andExpect(status().isUnauthorized());
    }

    @Test
    void postSemCsrfDa403() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"a@exemplo.com\",\"senha\":\"x\"}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Sua sessão de segurança expirou. Recarregue a página."));
    }

    @Test
    void cidadaoNaoEntraNoAdminEAdminPassa() throws Exception {
        var cidadao = cidadao();
        mvc.perform(get("/api/admin/painel").cookie(sessao(cidadao.getId(), Perfil.USUARIO, Instant.now())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Você não tem permissão para fazer isso."));
        var admin = usuarios.buscarPorEmail(props.admin().email()).orElseThrow();
        var status = mvc.perform(get("/api/admin/painel").cookie(sessao(admin.getId(), Perfil.ADMIN, Instant.now())))
                .andReturn().getResponse().getStatus();
        assertThat(status).isNotIn(401, 403);
    }

    @Test
    void getsPublicosNaoPedemLogin() throws Exception {
        var status = mvc.perform(get("/api/tipos")).andReturn().getResponse().getStatus();
        assertThat(status).isNotIn(401, 403);
    }

    // ---------- sessão ----------

    @Test
    void logoutApagaOCookie() throws Exception {
        var r = mvc.perform(post("/api/auth/logout").with(csrf()))
                .andExpect(status().isNoContent())
                .andReturn();
        assertThat(cookieDeSessao(r).orElseThrow()).startsWith(CookieSessao.NOME + "=;").contains("Max-Age=0");
    }

    @Test
    void tokenComMaisDe15MinutosEReemitido() throws Exception {
        var cidadao = cidadao();
        var r = mvc.perform(get("/api/auth/me")
                        .cookie(sessao(cidadao.getId(), Perfil.USUARIO, Instant.now().minus(Duration.ofMinutes(20)))))
                .andExpect(status().isOk())
                .andReturn();
        var novo = cookieDeSessao(r).orElseThrow();
        assertThat(novo).contains("Max-Age=3600");
        mvc.perform(get("/api/auth/me").cookie(new Cookie(CookieSessao.NOME, valor(novo)))).andExpect(status().isOk());
    }

    @Test
    void tokenRecenteNaoEReemitido() throws Exception {
        var cidadao = cidadao();
        var r = mvc.perform(get("/api/auth/me")
                        .cookie(sessao(cidadao.getId(), Perfil.USUARIO, Instant.now().minus(Duration.ofMinutes(5)))))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(cookieDeSessao(r)).isEmpty();
    }

    @Test
    void tokenVencidoDa401EApagaOCookieMasNaoAtrapalhaRotaPublica() throws Exception {
        var cidadao = cidadao();
        var vencido = sessao(cidadao.getId(), Perfil.USUARIO, Instant.now().minus(Duration.ofMinutes(61)));
        var r = mvc.perform(get("/api/auth/me").cookie(vencido))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Sua sessão expirou. Entre de novo."))
                .andReturn();
        assertThat(cookieDeSessao(r).orElseThrow()).contains("Max-Age=0");

        mvc.perform(get("/api/auth/csrf").cookie(vencido)).andExpect(status().isNoContent());
        mvc.perform(login(cidadao.getEmail(), SENHA).cookie(vencido)).andExpect(status().isOk());
    }

    @Test
    void tokenAdulteradoDa401() throws Exception {
        var cidadao = cidadao();
        var token = jwt.emitir(cidadao.getId(), Perfil.USUARIO);
        var adulterado = token.substring(0, token.length() - 2) + (token.endsWith("A") ? "BB" : "AA");
        mvc.perform(get("/api/auth/me").cookie(new Cookie(CookieSessao.NOME, adulterado)))
                .andExpect(status().isUnauthorized());
        // o cabeçalho Authorization é ignorado: só vale o cookie
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    // ---------- cabeçalhos ----------

    @Test
    void cabecalhosDeSeguranca() throws Exception {
        mvc.perform(get("/api/auth/csrf"))
                .andExpect(header().string("Content-Security-Policy", ConfiguracaoSeguranca.CSP))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy", ConfiguracaoSeguranca.PERMISSOES))
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    // ---------- apoio ----------

    private Usuario cidadao() {
        return usuarios.save(new Usuario("Bruno Lima", "bruno@exemplo.com", senhas.encode(SENHA), Perfil.USUARIO));
    }

    private Cookie sessao(Long id, Perfil perfil, Instant emitidoEm) {
        return new Cookie(CookieSessao.NOME, jwt.emitir(id, perfil, emitidoEm));
    }

    private static MockHttpServletRequestBuilder cadastro(String nome, String email, String senha) {
        return post("/api/auth/cadastro").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"%s\",\"email\":\"%s\",\"senha\":\"%s\"}".formatted(nome, email, senha));
    }

    private static MockHttpServletRequestBuilder login(String email, String senha) {
        return post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha));
    }

    private static Optional<String> cookieDeSessao(MvcResult r) {
        return r.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(c -> c.startsWith(CookieSessao.NOME + "=")).findFirst();
    }

    private static String valor(String setCookie) {
        return setCookie.substring(CookieSessao.NOME.length() + 1, setCookie.indexOf(';'));
    }
}
