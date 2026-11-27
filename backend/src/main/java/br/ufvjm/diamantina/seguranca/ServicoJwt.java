package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/** Emite o JWT da sessão (HS256): sub = id do usuário, perfil, iat e exp = iat + 60 min. */
@Component
public class ServicoJwt {

    public static final Duration VALIDADE = Duration.ofMinutes(60);
    /** RN13: token com mais de 15 min é reemitido a cada requisição autenticada. */
    public static final Duration RENOVAR_APOS = Duration.ofMinutes(15);
    public static final String CLAIM_PERFIL = "perfil";

    private final JwtEncoder codificador;
    private final Clock relogio;

    public ServicoJwt(PropriedadesDl props, Clock relogio) {
        this.codificador = NimbusJwtEncoder.withSecretKey(chave(props)).algorithm(MacAlgorithm.HS256).build();
        this.relogio = relogio;
    }

    static SecretKey chave(PropriedadesDl props) {
        return new SecretKeySpec(props.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    public String emitir(Long usuarioId, Perfil perfil) {
        return emitir(usuarioId, perfil, relogio.instant());
    }

    /** Emissão com instante explícito (os testes simulam tokens antigos e vencidos). */
    public String emitir(Long usuarioId, Perfil perfil, Instant emitidoEm) {
        var claims = JwtClaimsSet.builder()
                .subject(String.valueOf(usuarioId))
                .claim(CLAIM_PERFIL, perfil.name())
                .issuedAt(emitidoEm)
                .expiresAt(emitidoEm.plus(VALIDADE))
                .build();
        var cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();
        return codificador.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();
    }

    public boolean precisaRenovar(Instant emitidoEm) {
        return emitidoEm != null && emitidoEm.plus(RENOVAR_APOS).isBefore(relogio.instant());
    }
}
