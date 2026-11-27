package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.Acessibilidade;
import br.ufvjm.diamantina.coleta.HorarioPonto;
import br.ufvjm.diamantina.coleta.PontoColeta;
import br.ufvjm.diamantina.coleta.TipoColeta;

import java.util.Comparator;
import java.util.List;

/** Ponto na API. {@code tipos} = tipos distintos dos horários, na ordem do enum. */
public record PontoDto(
        Long id, String nome, String endereco, String bairro, double lat, double lng,
        List<TipoColeta> tipos, List<HorarioDto> horarios, Acessibilidade acessibilidade, boolean ativo) {

    private static final Comparator<HorarioPonto> ORDEM_HORARIOS = Comparator
            .comparing(HorarioPonto::getTipo)
            .thenComparing(HorarioPonto::getInicio)
            .thenComparing(h -> h.getId() == null ? Long.MAX_VALUE : h.getId());

    public static PontoDto de(PontoColeta p) {
        var horarios = p.getHorarios().stream().sorted(ORDEM_HORARIOS).toList();
        var tipos = horarios.stream().map(HorarioPonto::getTipo).distinct().toList();
        return new PontoDto(p.getId(), p.getNome(), p.getEndereco(), p.getBairro(), p.getLat(), p.getLng(),
                tipos, horarios.stream().map(HorarioDto::de).toList(), p.getAcessibilidade(), p.isAtivo());
    }
}
