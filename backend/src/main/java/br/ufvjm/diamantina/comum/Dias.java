package br.ufvjm.diamantina.comum;

import java.util.Comparator;
import java.util.List;

/** Dias da semana como a API e o banco usam ("SEG".."DOM"), sempre nessa ordem. */
public final class Dias {

    public static final List<String> ORDEM = List.of("SEG", "TER", "QUA", "QUI", "SEX", "SAB", "DOM");

    private Dias() {
    }

    /** Lista sem repetição, na ordem SEG→DOM. Dias desconhecidos ficam no fim (o CHECK do banco e a validação barram). */
    public static List<String> ordenar(List<String> dias) {
        return dias.stream()
                .distinct()
                .sorted(Comparator.comparingInt(d -> ORDEM.indexOf(d) < 0 ? Integer.MAX_VALUE : ORDEM.indexOf(d)))
                .toList();
    }
}
