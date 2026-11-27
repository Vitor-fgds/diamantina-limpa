package br.ufvjm.diamantina.coleta;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** Os 4 tipos de coleta. A ordem do enum é a ordem de exibição: comum, reciclável, vidro, eletrônico. */
public enum TipoColeta {
    COMUM("comum", "Comum"),
    RECICLAVEL("reciclavel", "Reciclável"),
    VIDRO("vidro", "Vidro"),
    ELETRONICO("eletronico", "Eletrônico");

    private final String codigo;
    private final String nome;

    TipoColeta(String codigo, String nome) {
        this.codigo = codigo;
        this.nome = nome;
    }

    @JsonValue
    public String codigo() {
        return codigo;
    }

    public String nome() {
        return nome;
    }

    @JsonCreator
    public static TipoColeta deCodigo(String codigo) {
        for (var tipo : values()) {
            if (tipo.codigo.equals(codigo)) {
                return tipo;
            }
        }
        throw new IllegalArgumentException("tipo de coleta desconhecido: " + codigo);
    }
}
