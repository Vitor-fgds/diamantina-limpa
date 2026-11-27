package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.TipoColeta;
import br.ufvjm.diamantina.coleta.TipoColetaRegistro;

public record TipoColetaDto(TipoColeta id, String nome, String resumo) {

    public static TipoColetaDto de(TipoColetaRegistro t) {
        return new TipoColetaDto(t.getTipo(), t.getNome(), t.getResumo());
    }
}
