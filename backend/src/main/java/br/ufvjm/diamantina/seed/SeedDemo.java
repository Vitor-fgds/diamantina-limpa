package br.ufvjm.diamantina.seed;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import br.ufvjm.diamantina.reporte.ArmazenamentoDeFotos;
import br.ufvjm.diamantina.reporte.ProcessadorDeImagem;
import br.ufvjm.diamantina.reporte.Reporte;
import br.ufvjm.diamantina.reporte.ReporteRepository;
import br.ufvjm.diamantina.reporte.StatusReporte;
import br.ufvjm.diamantina.reporte.TipoReporte;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Dados de demonstração (3 cidadãos e 9 reportes de classpath:seed/demo.json), só com DL_SEED_DEMO=true.
 * Idempotente: se DL-2026-0001 já existe, só recria as fotos de demonstração que sumiram de UPLOAD_DIR (no plano
 * gratuito do Render o disco é apagado a cada reinício). Roda depois do AdminBootstrap (resolvidos ficam com o admin).
 */
@Component
@Order(2)
@ConditionalOnBooleanProperty("dl.seed-demo")
public class SeedDemo implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedDemo.class);
    static final String PRIMEIRO_PROTOCOLO = "DL-2026-0001";
    private static final Pattern SENHA_VALIDA = Pattern.compile("^(?=.*\\p{L})(?=.*\\d).{8,72}$");

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Demo(List<UsuarioDemo> usuarios, List<ReporteDemo> reportes) {
    }

    record UsuarioDemo(String nome, String email) {
    }

    record ReporteDemo(String protocolo, TipoReporte tipo, String descricao, double lat, double lng, String foto,
                       StatusReporte status, OffsetDateTime criadoEm, OffsetDateTime resolvidoEm,
                       String observacaoAdmin, String autorEmail) {
    }

    private final PropriedadesDl props;
    private final UsuarioRepository usuarios;
    private final ReporteRepository reportes;
    private final PasswordEncoder senhas;
    private final ProcessadorDeImagem processador;
    private final ArmazenamentoDeFotos fotos;
    private final JsonMapper json;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transacao;

    public SeedDemo(PropriedadesDl props, UsuarioRepository usuarios, ReporteRepository reportes, PasswordEncoder senhas,
                    ProcessadorDeImagem processador, ArmazenamentoDeFotos fotos, JsonMapper json, JdbcTemplate jdbc,
                    TransactionTemplate transacao) {
        this.props = props;
        this.usuarios = usuarios;
        this.reportes = reportes;
        this.senhas = senhas;
        this.processador = processador;
        this.fotos = fotos;
        this.json = json;
        this.jdbc = jdbc;
        this.transacao = transacao;
    }

    @Override
    public void run(ApplicationArguments args) {
        carregar();
    }

    /** Devolve true se carregou os dados agora. */
    public boolean carregar() {
        if (reportes.existsByProtocolo(PRIMEIRO_PROTOCOLO)) {
            restaurarFotos();
            return false;
        }
        if (props.demoSenha() == null || props.demoSenha().isBlank()) {
            log.warn("DL_SEED_DEMO=true, mas DEMO_SENHA está vazia: os dados de demonstração não foram criados.");
            return false;
        }
        if (!SENHA_VALIDA.matcher(props.demoSenha()).matches()) {
            // As contas de demonstração ficam num site público: senha fraca não entra (mesma regra do cadastro, RN10).
            log.warn("DEMO_SENHA precisa ter de 8 a 72 caracteres, com letras e números: os dados de demonstração não foram criados.");
            return false;
        }
        var demo = lerDemo();
        List<String> gravadas = new ArrayList<>();
        try {
            transacao.executeWithoutResult(s -> inserir(demo, gravadas));
        } catch (RuntimeException e) {
            gravadas.forEach(fotos::apagar);
            throw e;
        }
        log.info("Dados de demonstração criados: {} cidadãos e {} reportes.", demo.usuarios().size(), demo.reportes().size());
        return true;
    }

    /** Recria, com o mesmo nome do banco, as fotos de demonstração que não estão mais em UPLOAD_DIR. Devolve quantas. */
    public int restaurarFotos() {
        int restauradas = 0;
        for (var r : lerDemo().reportes()) {
            if (r.foto() == null) {
                continue;
            }
            var arquivo = reportes.findByProtocolo(r.protocolo()).map(Reporte::getFotoArquivo).orElse(null);
            if (arquivo != null && !fotos.existe(arquivo)) {
                fotos.salvarComo(arquivo, processador.processar(lerFoto(r.foto())));
                restauradas++;
            }
        }
        if (restauradas > 0) {
            log.info("Fotos de demonstração recriadas: {}.", restauradas);
        }
        return restauradas;
    }

    private void inserir(Demo demo, List<String> gravadas) {
        var admin = usuarios.buscarPorEmail(props.admin().email())
                .orElseThrow(() -> new IllegalStateException("o administrador inicial não existe"));
        var hash = senhas.encode(props.demoSenha());
        Map<String, Usuario> porEmail = new HashMap<>();
        for (var u : demo.usuarios()) {
            var usuario = usuarios.buscarPorEmail(u.email())
                    .orElseGet(() -> usuarios.save(new Usuario(u.nome(), u.email(), hash, Perfil.USUARIO)));
            porEmail.put(u.email().toLowerCase(), usuario);
        }

        long maiorNumero = 0;
        for (var r : demo.reportes()) {
            String arquivo = null;
            if (r.foto() != null) {
                arquivo = fotos.salvar(processador.processar(lerFoto(r.foto())));
                gravadas.add(arquivo);
            }
            var reporte = new Reporte(r.protocolo(), r.tipo(), r.descricao(), r.lat(), r.lng(), arquivo,
                    porEmail.get(r.autorEmail().toLowerCase()));
            reporte.definirCriadoEm(r.criadoEm());
            if (r.status() == StatusReporte.RESOLVIDO) {
                reporte.resolver(admin, r.observacaoAdmin(), r.resolvidoEm());
            }
            reportes.save(reporte);
            maiorNumero = Math.max(maiorNumero, Long.parseLong(r.protocolo().substring(r.protocolo().lastIndexOf('-') + 1)));
        }
        reportes.flush();
        // O próximo reporte de verdade continua a numeração (RN06).
        jdbc.queryForObject("select setval('reporte_numero_seq', ?)", Long.class, maiorNumero);
    }

    private Demo lerDemo() {
        try (var entrada = new ClassPathResource("seed/demo.json").getInputStream()) {
            return json.readValue(entrada, Demo.class);
        } catch (IOException e) {
            throw new UncheckedIOException("não foi possível ler seed/demo.json", e);
        }
    }

    private static byte[] lerFoto(String nome) {
        try (var entrada = new ClassPathResource("seed/fotos/" + nome).getInputStream()) {
            return entrada.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("foto de demonstração não encontrada: " + nome, e);
        }
    }
}
