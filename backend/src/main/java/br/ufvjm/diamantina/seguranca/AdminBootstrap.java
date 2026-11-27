package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria o administrador inicial a partir de ADMIN_* se o e-mail ainda não existe. Nunca altera conta existente. */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final PropriedadesDl props;
    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;

    public AdminBootstrap(PropriedadesDl props, UsuarioRepository usuarios, PasswordEncoder senhas) {
        this.props = props;
        this.usuarios = usuarios;
        this.senhas = senhas;
    }

    @Override
    public void run(ApplicationArguments args) {
        criarSeFaltar();
    }

    /** Devolve true se criou a conta. */
    public boolean criarSeFaltar() {
        var admin = props.admin();
        var existente = usuarios.buscarPorEmail(admin.email());
        if (existente.isPresent()) {
            if (!existente.get().isAdmin()) {
                log.warn("ADMIN_EMAIL pertence a uma conta de cidadão; nenhum administrador foi criado.");
            }
            return false;
        }
        var criado = usuarios.save(new Usuario(admin.nome(), admin.email(), senhas.encode(admin.senha()), Perfil.ADMIN));
        log.info("Administrador inicial criado (id {}).", criado.getId());
        return true;
    }
}
