package br.ufvjm.diamantina.comum;

import java.util.LinkedHashMap;
import java.util.Map;

/** Regra de negócio violada (422), com a mensagem de cada campo: { "horarios.vidro": "inclua pelo menos um horário de Vidro." }. */
public class ErroDeNegocio extends RuntimeException {

    private final Map<String, String> erros;

    public ErroDeNegocio(Map<String, String> erros) {
        super("Corrija os campos marcados.");
        this.erros = java.util.Collections.unmodifiableMap(new LinkedHashMap<>(erros));
    }

    public static ErroDeNegocio campo(String campo, String mensagem) {
        return new ErroDeNegocio(Map.of(campo, mensagem));
    }

    public Map<String, String> erros() {
        return erros;
    }
}
