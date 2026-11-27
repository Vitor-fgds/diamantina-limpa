package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.RotaDto;
import br.ufvjm.diamantina.coleta.dto.RotaRequest;
import br.ufvjm.diamantina.comum.Dias;
import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.NaoEncontrado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Rotas dos caminhões: leitura pública e manutenção do administrador (RN03). */
@Service
public class RotaService {

    private static final Logger log = LoggerFactory.getLogger(RotaService.class);
    static final String TRAJETO = "desenhe o trajeto no mapa: toque em pelo menos 2 pontos.";

    private final RotaRepository rotas;
    private final Clock relogio;

    public RotaService(RotaRepository rotas, Clock relogio) {
        this.rotas = rotas;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    public List<RotaDto> listar() {
        return rotas.findAllByOrderByIdAsc().stream().map(RotaDto::de).toList();
    }

    @Transactional
    public RotaDto criar(RotaRequest req, String adminId) {
        var rota = new Rota();
        aplicar(rota, req);
        rotas.saveAndFlush(rota);
        log.info("Admin {} criou a rota {}", adminId, rota.getId());
        return RotaDto.de(rota);
    }

    @Transactional
    public RotaDto editar(Long id, RotaRequest req, String adminId) {
        var rota = rotas.findComTrajetoById(id).orElseThrow(NaoEncontrado::new);
        aplicar(rota, req);
        rota.marcarAtualizado(OffsetDateTime.now(relogio));
        rotas.saveAndFlush(rota);
        log.info("Admin {} editou a rota {}", adminId, id);
        return RotaDto.de(rota);
    }

    @Transactional
    public void excluir(Long id, String adminId) {
        var rota = rotas.findById(id).orElseThrow(NaoEncontrado::new);
        rotas.delete(rota);
        rotas.flush();
        log.info("Admin {} excluiu a rota {}", adminId, id);
    }

    private static void aplicar(Rota rota, RotaRequest req) {
        validar(req);
        rota.setNome(req.nome().strip());
        rota.setTipo(req.tipo());
        rota.setDias(req.dias());
        rota.setInicio(req.inicio());
        rota.setFim(req.fim());
        rota.setBairros(req.bairros().stream().map(String::strip).distinct().toList());
        rota.setTrajeto(req.trajeto().stream().map(c -> new Coordenada(c[0], c[1])).toList());
    }

    private static void validar(RotaRequest req) {
        Map<String, String> erros = new LinkedHashMap<>();
        if (req.nome().strip().length() < 3) {
            erros.put("nome", "escreva o nome da rota.");
        }
        if (!Dias.ORDEM.containsAll(req.dias())) {
            erros.put("dias", "escolha dias de segunda a domingo.");
        }
        if (!req.fim().isAfter(req.inicio())) {
            erros.put("fim", "o fim precisa ser depois do início.");
        }
        if (req.trajeto().stream().anyMatch(c -> c.length != 2 || !Coordenadas.validas(c[0], c[1]))) {
            erros.put("trajeto", TRAJETO);
        }
        if (!erros.isEmpty()) {
            throw new ErroDeNegocio(erros);
        }
    }
}
