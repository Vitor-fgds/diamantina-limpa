package br.ufvjm.diamantina.coleta;

import jakarta.persistence.Embeddable;

/** Um ponto do trajeto de uma rota. Na API vira [lat, lng]. */
@Embeddable
public record Coordenada(double lat, double lng) {
}
