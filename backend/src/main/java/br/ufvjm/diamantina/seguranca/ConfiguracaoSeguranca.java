package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.config.PropriedadesDl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.util.matcher.AndRequestMatcher;
import org.springframework.security.web.util.matcher.NegatedRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

import java.time.Clock;
import java.time.Duration;

import static org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher.pathPattern;

/**
 * Segurança da API: JWT HS256 no cookie DL_SESSAO (resource server), CSRF para SPA (XSRF-TOKEN + X-XSRF-TOKEN),
 * sem sessão no servidor, sem CORS (mesma origem), cabeçalhos e CSP. 401/403 em ProblemDetail.
 */
@Configuration
public class ConfiguracaoSeguranca {

    static final String CSP = "default-src 'self'; script-src 'self'; style-src 'self'; "
            + "img-src 'self' data: blob: https://tile.openstreetmap.org; font-src 'self'; connect-src 'self'; "
            + "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
    static final String PERMISSOES = "geolocation=(self), camera=(self), microphone=()";

    /** Rotas abertas a visitantes: nelas o cookie de sessão nem é lido. */
    static final RequestMatcher PUBLICAS = new OrRequestMatcher(
            pathPattern(HttpMethod.GET, "/api/tipos/**"),
            pathPattern(HttpMethod.GET, "/api/pontos/**"),
            pathPattern(HttpMethod.GET, "/api/rotas/**"),
            pathPattern(HttpMethod.GET, "/api/itens/**"),
            pathPattern(HttpMethod.GET, "/api/enderecos"),
            pathPattern(HttpMethod.GET, "/api/caminho"),
            pathPattern(HttpMethod.GET, "/api/auth/csrf"),
            pathPattern(HttpMethod.POST, "/api/auth/login"),
            pathPattern(HttpMethod.POST, "/api/auth/cadastro"),
            pathPattern(HttpMethod.POST, "/api/auth/logout"),
            pathPattern(HttpMethod.GET, "/actuator/health/**"));
    static final RequestMatcher PROTEGIDAS = new AndRequestMatcher(
            pathPattern("/api/**"), new NegatedRequestMatcher(PUBLICAS));

    /** BCrypt com custo 12 (RN10). */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    /** HS256 com a mesma chave do ServicoJwt; validade conferida sem tolerância (um só emissor). */
    @Bean
    JwtDecoder jwtDecoder(PropriedadesDl props, Clock relogio) {
        var decodificador = NimbusJwtDecoder.withSecretKey(ServicoJwt.chave(props)).macAlgorithm(MacAlgorithm.HS256).build();
        var validade = new JwtTimestampValidator(Duration.ZERO);
        validade.setClock(relogio);
        decodificador.setJwtValidator(validade);
        return decodificador;
    }

    /** Claim "perfil" (USUARIO/ADMIN) → ROLE_USUARIO/ROLE_ADMIN. */
    static JwtAuthenticationConverter conversorDePerfil() {
        var autoridades = new JwtGrantedAuthoritiesConverter();
        autoridades.setAuthoritiesClaimName(ServicoJwt.CLAIM_PERFIL);
        autoridades.setAuthorityPrefix("ROLE_");
        var conversor = new JwtAuthenticationConverter();
        conversor.setJwtGrantedAuthoritiesConverter(autoridades);
        return conversor;
    }

    @Bean
    @Order(2)
    SecurityFilterChain cadeiaPrincipal(HttpSecurity http, RespostasDeSeguranca respostas, ServicoJwt jwt,
                                        CookieSessao cookie) throws Exception {
        return http
                // O resource server desliga o CSRF quando acha token (pensando no cabeçalho Authorization). Como o nosso
                // token vem de cookie, isso abriria brecha: forçamos o CSRF em todo POST/PUT/PATCH/DELETE.
                .csrf(c -> c.spa().withObjectPostProcessor(new ObjectPostProcessor<CsrfFilter>() {
                    @Override
                    public <O extends CsrfFilter> O postProcess(O filtro) {
                        filtro.setRequireCsrfProtectionMatcher(CsrfFilter.DEFAULT_CSRF_MATCHER);
                        return filtro;
                    }
                }))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(a -> a
                        .requestMatchers(PUBLICAS).permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .oauth2ResourceServer(o -> o
                        .bearerTokenResolver(new ResolvedorDeTokenDoCookie(PROTEGIDAS))
                        .jwt(j -> j.jwtAuthenticationConverter(conversorDePerfil()))
                        .authenticationEntryPoint(respostas)
                        .accessDeniedHandler(respostas))
                .exceptionHandling(e -> e.authenticationEntryPoint(respostas).accessDeniedHandler(respostas))
                .headers(h -> h
                        .contentSecurityPolicy(c -> c.policyDirectives(CSP))
                        .frameOptions(f -> f.deny())
                        // Só vai em resposta HTTPS (atrás do proxy do Render, graças ao forward-headers-strategy).
                        .httpStrictTransportSecurity(t -> t.maxAgeInSeconds(31_536_000).includeSubDomains(true))
                        .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .permissionsPolicyHeader(p -> p.policy(PERMISSOES)))
                .addFilterAfter(new FiltroRenovacaoSessao(jwt, cookie), BearerTokenAuthenticationFilter.class)
                .build();
    }

    /** Só no perfil dev: o Swagger UI precisa de estilo inline; continua sem acesso a nada além da documentação. */
    @Bean
    @Order(1)
    @Profile("dev")
    SecurityFilterChain cadeiaSwagger(HttpSecurity http) throws Exception {
        return http
                .securityMatcher("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**")
                .authorizeHttpRequests(a -> a.anyRequest().permitAll())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h
                        .contentSecurityPolicy(c -> c.policyDirectives("default-src 'self'; style-src 'self' 'unsafe-inline'; "
                                + "img-src 'self' data:; frame-ancestors 'none'; object-src 'none'"))
                        .frameOptions(f -> f.deny()))
                .build();
    }
}
