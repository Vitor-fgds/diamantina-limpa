package br.ufvjm.diamantina.config;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.util.Map;
import java.util.Optional;

/**
 * O Render entrega o banco como DATABASE_URL no formato postgresql://usuario:senha@host:porta/banco (o Blueprint não
 * oferece host e porta separados), e o JDBC não aceita esse formato. Aqui ele vira DB_URL=jdbc:postgresql://host:porta/banco;
 * usuário e senha continuam vindo de DB_USER e DB_PASSWORD. Se DB_URL já existe (Docker local), nada muda.
 * Registrado em META-INF/spring.factories.
 */
public class UrlDoBancoDoRender implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment ambiente, SpringApplication aplicacao) {
        if (ambiente.containsProperty("DB_URL")) {
            return;
        }
        paraJdbc(ambiente.getProperty("DATABASE_URL")).ifPresent(url -> ambiente.getPropertySources()
                .addLast(new MapPropertySource("render-database-url", Map.of("DB_URL", url))));
    }

    /** postgresql://u:s@host:5432/banco?x=y → jdbc:postgresql://host:5432/banco?x=y (sem usuário e senha). */
    static Optional<String> paraJdbc(String databaseUrl) {
        if (databaseUrl == null || databaseUrl.isBlank()) {
            return Optional.empty();
        }
        var uri = URI.create(databaseUrl.strip());
        if (!"postgresql".equals(uri.getScheme()) && !"postgres".equals(uri.getScheme())) {
            throw new IllegalStateException("DATABASE_URL precisa começar com postgresql://");
        }
        if (uri.getHost() == null || uri.getRawPath() == null || uri.getRawPath().length() < 2) {
            throw new IllegalStateException("DATABASE_URL sem host ou sem nome do banco");
        }
        var porta = uri.getPort() > 0 ? uri.getPort() : 5432;
        var consulta = uri.getRawQuery() == null ? "" : "?" + uri.getRawQuery();
        return Optional.of("jdbc:postgresql://" + uri.getHost() + ":" + porta + uri.getRawPath() + consulta);
    }
}
