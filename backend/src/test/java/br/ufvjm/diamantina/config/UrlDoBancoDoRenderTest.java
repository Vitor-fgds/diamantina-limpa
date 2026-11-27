package br.ufvjm.diamantina.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.mock.env.MockEnvironment;

import static br.ufvjm.diamantina.config.UrlDoBancoDoRender.paraJdbc;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UrlDoBancoDoRenderTest {

    @Test
    void converteAUrlDoRenderSemUsuarioESenha() {
        assertThat(paraJdbc("postgresql://diamantina:s3nh4@dpg-abc123-a:5432/diamantina"))
                .contains("jdbc:postgresql://dpg-abc123-a:5432/diamantina");
        assertThat(paraJdbc("postgres://u:s@host/banco?sslmode=require"))
                .contains("jdbc:postgresql://host:5432/banco?sslmode=require");
        assertThat(paraJdbc(null)).isEmpty();
        assertThat(paraJdbc(" ")).isEmpty();
    }

    @Test
    void urlInvalidaParaASubida() {
        assertThatThrownBy(() -> paraJdbc("mysql://h/b")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> paraJdbc("postgresql://u:s@host:5432/")).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void dbUrlDefinidaTemPrioridade() {
        var ambiente = new MockEnvironment().withProperty("DB_URL", "jdbc:postgresql://db:5432/local")
                .withProperty("DATABASE_URL", "postgresql://u:s@outro:5432/render");
        new UrlDoBancoDoRender().postProcessEnvironment(ambiente, new SpringApplication());
        assertThat(ambiente.getProperty("DB_URL")).isEqualTo("jdbc:postgresql://db:5432/local");

        var render = new MockEnvironment().withProperty("DATABASE_URL", "postgresql://u:s@dpg-x:5432/diamantina");
        new UrlDoBancoDoRender().postProcessEnvironment(render, new SpringApplication());
        assertThat(render.getProperty("DB_URL")).isEqualTo("jdbc:postgresql://dpg-x:5432/diamantina");
    }
}
