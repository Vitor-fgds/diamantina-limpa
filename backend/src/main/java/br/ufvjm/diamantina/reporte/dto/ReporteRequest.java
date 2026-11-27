package br.ufvjm.diamantina.reporte.dto;

import br.ufvjm.diamantina.reporte.TipoReporte;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Parte "dados" do multipart de POST /api/reportes. A distância do centro (RN04) fica no service. */
public record ReporteRequest(
        @NotNull(message = "escolha o tipo de problema.") TipoReporte tipo,
        @NotBlank(message = "conte um pouco mais: pelo menos 10 letras.")
        @Size(min = 10, max = 500, message = "conte um pouco mais: pelo menos 10 letras.") String descricao,
        @NotNull(message = "marque o local no mapa.") Double lat,
        @NotNull(message = "marque o local no mapa.") Double lng) {
}
