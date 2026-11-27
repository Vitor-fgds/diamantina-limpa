package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.ItemDescarte;
import br.ufvjm.diamantina.coleta.TipoColeta;

import java.util.List;

public record ItemDescarteDto(Long id, String nome, List<String> sinonimos, TipoColeta tipo, String dica, boolean destaque) {

    public static ItemDescarteDto de(ItemDescarte i) {
        return new ItemDescarteDto(i.getId(), i.getNome(), List.copyOf(i.getSinonimos()), i.getTipo(), i.getDica(), i.isDestaque());
    }
}
