package br.ufvjm.diamantina.seed;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import br.ufvjm.diamantina.reporte.ArmazenamentoDeFotos;
import br.ufvjm.diamantina.reporte.ProcessadorDeImagem;
import br.ufvjm.diamantina.reporte.ReporteRepository;
import br.ufvjm.diamantina.reporte.StatusReporte;
import br.ufvjm.diamantina.seguranca.AdminBootstrap;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SeedEBootstrapTests {

    @Autowired PropriedadesDl props;
    @Autowired AdminBootstrap bootstrap;
    @Autowired UsuarioRepository usuarios;
    @Autowired ReporteRepository reportes;
    @Autowired PasswordEncoder senhas;
    @Autowired ProcessadorDeImagem processador;
    @Autowired JsonMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate transacao;

    @TempDir Path uploads;

    @Test
    void bootstrapNaoDuplicaOAdmin() {
        assertThat(bootstrap.criarSeFaltar()).isFalse(); // já criado quando o contexto subiu
        assertThat(bootstrap.criarSeFaltar()).isFalse();
        var email = props.admin().email();
        assertThat(jdbc.queryForObject("select count(*) from usuario where lower(email) = lower(?)", Long.class, email))
                .isEqualTo(1);
        var admin = usuarios.buscarPorEmail(email.toUpperCase()).orElseThrow();
        assertThat(admin.isAdmin()).isTrue();
        assertThat(senhas.matches(props.admin().senha(), admin.getSenhaHash())).isTrue();
    }

    @Test
    void seedDemoCarregaUmaVezSo() throws IOException {
        var seed = novoSeed("senha1234");

        assertThat(seed.carregar()).isTrue();
        assertThat(seed.carregar()).isFalse();

        assertThat(reportes.count()).isEqualTo(9);
        assertThat(usuarios.buscarPorEmail("MARIA.SOUZA@exemplo.com")).isPresent();
        assertThat(jdbc.queryForObject("select count(*) from usuario where perfil = 'USUARIO'", Long.class)).isEqualTo(3);

        var resolvido = reportes.listarParaAdmin(StatusReporte.RESOLVIDO, null, null);
        assertThat(resolvido).hasSize(3).allSatisfy(r -> {
            assertThat(r.getResolvidoPor().getEmail()).isEqualToIgnoringCase(props.admin().email());
            assertThat(r.getResolvidoEm()).isNotNull();
        });

        try (var arquivos = Files.list(uploads.resolve("reportes"))) {
            var nomes = arquivos.map(p -> p.getFileName().toString()).toList();
            assertThat(nomes).hasSize(4).allMatch(n -> n.matches("[0-9a-f-]{36}\\.jpg"));
        }
        var comFoto = jdbc.queryForList("select foto_arquivo from reporte where foto_arquivo is not null", String.class);
        assertThat(comFoto).hasSize(4).noneMatch(n -> n.startsWith("exemplo"));

        assertThat(reportes.proximoNumero()).isGreaterThan(9);
    }

    @Test
    void seedRecriaAsFotosQueSumiram() throws IOException {
        var seed = novoSeed("senha1234");
        assertThat(seed.carregar()).isTrue();
        var pasta = uploads.resolve("reportes");
        try (var arquivos = Files.list(pasta)) {
            for (var f : arquivos.toList()) {
                Files.delete(f); // o disco do Render foi apagado no reinício
            }
        }

        assertThat(seed.carregar()).isFalse();

        var comFoto = jdbc.queryForList("select foto_arquivo from reporte where foto_arquivo is not null", String.class);
        assertThat(comFoto).hasSize(4).allMatch(n -> Files.isRegularFile(pasta.resolve(n)));
        assertThat(seed.restaurarFotos()).isZero();
    }

    @Test
    void seedSemDemoSenhaNaoCriaNada() {
        assertThat(novoSeed("").carregar()).isFalse();
        assertThat(novoSeed("1234").carregar()).isFalse();
        assertThat(novoSeed("senhasemnumero").carregar()).isFalse();
        assertThat(reportes.count()).isZero();
    }

    private SeedDemo novoSeed(String demoSenha) {
        var p = new PropriedadesDl(props.jwtSecret(), false, uploads.toString(), true, demoSenha, props.admin());
        return new SeedDemo(p, usuarios, reportes, senhas, processador, new ArmazenamentoDeFotos(p), json, jdbc, transacao);
    }
}
