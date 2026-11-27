package br.ufvjm.diamantina.conta;

import br.ufvjm.diamantina.comum.Conflito;
import br.ufvjm.diamantina.comum.NaoAutenticado;
import br.ufvjm.diamantina.conta.dto.CadastroRequest;
import br.ufvjm.diamantina.conta.dto.LoginRequest;
import br.ufvjm.diamantina.conta.dto.UsuarioDto;
import br.ufvjm.diamantina.seguranca.LimitadorDeTentativas;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.Locale;
import java.util.UUID;

/** Cadastro, login e conta atual (RN10, RN11 e o limite de contas da RN12). */
@Service
public class ContaService {

    private static final Logger log = LoggerFactory.getLogger(ContaService.class);

    static final String EMAIL_EM_USO = "já existe uma conta com este e-mail.";
    static final String LOGIN_INCORRETO = "E-mail ou senha incorretos.";
    static final String MUITAS_TENTATIVAS = "muitas tentativas. Espere 1 minuto e tente de novo.";
    static final String MUITAS_CONTAS = "muitas contas criadas por aqui. Espere 1 hora e tente de novo.";

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final LimitadorDeTentativas limitador;
    /** Hash de uma senha que ninguém conhece: e-mail inexistente custa o mesmo tempo que senha errada. */
    private final String hashFalso;

    public ContaService(UsuarioRepository usuarios, PasswordEncoder senhas, LimitadorDeTentativas limitador) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.limitador = limitador;
        this.hashFalso = senhas.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public UsuarioDto cadastrar(CadastroRequest req, String ip) {
        var chave = "cadastro:" + ip;
        limitador.verificar(chave, 5, Duration.ofHours(1), MUITAS_CONTAS);
        if (usuarios.existeEmail(req.email().strip())) {
            throw new Conflito(EMAIL_EM_USO);
        }
        try {
            var novo = usuarios.save(new Usuario(req.nome(), req.email(), senhas.encode(req.senha()), Perfil.USUARIO));
            limitador.registrar(chave);
            return UsuarioDto.de(novo);
        } catch (DataIntegrityViolationException e) { // dois cadastros simultâneos com o mesmo e-mail
            throw new Conflito(EMAIL_EM_USO);
        }
    }

    @Transactional(readOnly = true)
    public UsuarioDto entrar(LoginRequest req, String ip) {
        var email = req.email().strip();
        var chave = "login:" + ip + "|" + email.toLowerCase(Locale.ROOT);
        limitador.verificar(chave, 5, Duration.ofMinutes(1), MUITAS_TENTATIVAS);
        var usuario = usuarios.buscarPorEmail(email);
        var hash = usuario.map(Usuario::getSenhaHash).orElse(hashFalso);
        if (!senhas.matches(req.senha(), hash) || usuario.isEmpty()) {
            limitador.registrar(chave);
            log.warn("Login recusado para {} (IP {}).", mascarar(email), ip);
            throw new NaoAutenticado(LOGIN_INCORRETO);
        }
        limitador.zerar(chave);
        return UsuarioDto.de(usuario.get());
    }

    @Transactional(readOnly = true)
    public UsuarioDto atual(Long id) {
        return usuarios.findById(id).map(UsuarioDto::de)
                .orElseThrow(() -> new NaoAutenticado("Sua sessão expirou. Entre de novo."));
    }

    /** "carla.mendes@exemplo.com" → "c***@exemplo.com". */
    static String mascarar(String email) {
        var arroba = email.indexOf('@');
        return arroba <= 0 ? "***" : email.charAt(0) + "***" + email.substring(arroba);
    }
}
