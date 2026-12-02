package br.ufvjm.diamantina.geo;

import java.util.List;

/** Caminho pelas ruas entre dois lugares: distância (m), tempo estimado (s) e o trajeto em [lat, lng]. */
public record Caminho(long metros, long segundos, List<double[]> trajeto) {
}
