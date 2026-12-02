package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.HorarioDto;
import br.ufvjm.diamantina.coleta.dto.PontoDto;
import br.ufvjm.diamantina.coleta.dto.PontoRequest;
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
import java.util.Objects;

/** Pontos de coleta: leitura pública e manutenção do administrador (RN01, RN02, RN07). */
@Service
public class PontoService {

    private static final Logger log = LoggerFactory.getLogger(PontoService.class);

    private final PontoColetaRepository pontos;
    private final Clock relogio;

    public PontoService(PontoColetaRepository pontos, Clock relogio) {
        this.pontos = pontos;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    public List<PontoDto> listar() {
        return pontos.findAllByOrderByAtivoDescIdAsc().stream().map(PontoDto::de).toList();
    }

    @Transactional(readOnly = true)
    public PontoDto buscar(Long id) {
        return PontoDto.de(carregar(id));
    }

    @Transactional
    public PontoDto criar(PontoRequest req, String adminId) {
        var ponto = new PontoColeta();
        aplicar(ponto, req);
        pontos.saveAndFlush(ponto);
        log.info("Admin {} criou o ponto {}", adminId, ponto.getId());
        return PontoDto.de(ponto);
    }

    @Transactional
    public PontoDto editar(Long id, PontoRequest req, String adminId) {
        var ponto = carregar(id);
        aplicar(ponto, req);
        ponto.marcarAtualizado(OffsetDateTime.now(relogio));
        pontos.saveAndFlush(ponto);
        log.info("Admin {} editou o ponto {}", adminId, id);
        return PontoDto.de(ponto);
    }

    /** RN07: inativar tira o ponto do uso sem apagar (pode voltar a qualquer momento). */
    @Transactional
    public PontoDto mudarSituacao(Long id, boolean ativo, String adminId) {
        var ponto = carregar(id);
        ponto.setAtivo(ativo);
        ponto.marcarAtualizado(OffsetDateTime.now(relogio));
        pontos.saveAndFlush(ponto);
        log.info("Admin {} {} o ponto {}", adminId, ativo ? "reativou" : "inativou", id);
        return PontoDto.de(ponto);
    }

    /**
     * RN07 (Fase 15): exclusão definitiva, para ponto cadastrado por engano ou que deixou de existir.
     * Os horários saem junto (ON DELETE CASCADE); reportes não apontam para pontos, então nada mais é afetado.
     */
    @Transactional
    public void excluir(Long id, String adminId) {
        var ponto = pontos.findById(id).orElseThrow(NaoEncontrado::new);
        pontos.delete(ponto);
        pontos.flush();
        log.info("Admin {} excluiu definitivamente o ponto {}", adminId, id);
    }

    private PontoColeta carregar(Long id) {
        return pontos.findComHorariosById(id).orElseThrow(NaoEncontrado::new);
    }

    private static void aplicar(PontoColeta ponto, PontoRequest req) {
        validar(req);
        ponto.setNome(req.nome().strip());
        ponto.setEndereco(req.endereco().strip());
        ponto.setBairro(req.bairro().strip());
        ponto.setLat(req.lat());
        ponto.setLng(req.lng());
        ponto.setAcessibilidade(req.acessibilidade());
        ponto.setAtivo(req.ativo());
        ponto.substituirHorarios(req.horarios().stream().filter(Objects::nonNull)
                .map(h -> new HorarioPonto(h.tipo(), h.dias(), h.inicio(), h.fim()))
                .toList());
    }

    /** Regras entre campos que a anotação não cobre. Chaves = nomes do JSON (horarios.vidro, nome...). */
    private static void validar(PontoRequest req) {
        Map<String, String> erros = new LinkedHashMap<>();
        if (req.nome().strip().length() < 3) {
            erros.put("nome", "escreva o nome do ponto.");
        }
        if (req.endereco().strip().length() < 3) {
            erros.put("endereco", "escreva o endereço.");
        }
        if (!Coordenadas.validas(req.lat(), req.lng())) {
            erros.put("lat", "marque o local do ponto no mapa.");
        }
        var horarios = req.horarios().stream().filter(Objects::nonNull).toList();
        if (horarios.isEmpty() || horarios.stream().allMatch(h -> h.tipo() == null)) {
            erros.put("horarios", "escolha pelo menos um tipo de coleta.");
        }
        for (HorarioDto h : horarios) {
            if (h.tipo() == null) {
                erros.putIfAbsent("horarios", "escolha o tipo de coleta de cada horário.");
                continue;
            }
            var mensagem = erroDoHorario(h);
            if (mensagem != null) {
                erros.putIfAbsent("horarios." + h.tipo().codigo(), mensagem);
            }
        }
        if (!erros.isEmpty()) {
            throw new ErroDeNegocio(erros);
        }
    }

    private static String erroDoHorario(HorarioDto h) {
        var nomeTipo = h.tipo().nome();
        if (h.dias() == null || h.dias().isEmpty() || h.inicio() == null || h.fim() == null) {
            return "inclua pelo menos um horário de " + nomeTipo + ": dias, início e fim.";
        }
        if (!Dias.ORDEM.containsAll(h.dias())) {
            return "escolha dias de segunda a domingo.";
        }
        if (!h.fim().isAfter(h.inicio())) {
            return "o fim precisa ser depois do início.";
        }
        return null;
    }
}
