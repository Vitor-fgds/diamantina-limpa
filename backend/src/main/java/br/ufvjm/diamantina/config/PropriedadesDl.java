package br.ufvjm.diamantina.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.nio.charset.StandardCharsets;

/**
 * Configuração própria do Diamantina Limpa (prefixo "dl"), vinda de variáveis de ambiente.
 * Validada na subida: se faltar algo, a aplicação não sobe e diz qual variável corrigir.
 */
@Validated
@ConfigurationProperties("dl")
public record PropriedadesDl(
        @NotBlank(message = "defina JWT_SECRET no .env (openssl rand -base64 48)") String jwtSecret,
        boolean cookieSeguro,
        @NotBlank(message = "defina UPLOAD_DIR") String uploadDir,
        boolean seedDemo,
        String demoSenha,
        @Valid @NotNull Admin admin) {

    public record Admin(
            @NotBlank(message = "defina ADMIN_NOME") String nome,
            @NotBlank(message = "defina ADMIN_EMAIL") @Email(message = "ADMIN_EMAIL não é um e-mail válido") String email,
            @NotBlank(message = "defina ADMIN_SENHA") String senha) {
    }

    public PropriedadesDl {
        if (jwtSecret != null && !jwtSecret.isBlank()
                && jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET precisa ter pelo menos 32 bytes (openssl rand -base64 48)");
        }
    }
}
