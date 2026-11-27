package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.TipoColeta;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalTime;
import java.util.List;

/** Criar ou editar rota (RN03). {@code trajeto} = [[lat, lng], ...]; "fim depois do início" fica no service. */
public record RotaRequest(
        @NotBlank(message = "escreva o nome da rota.") @Size(min = 3, max = 120, message = "o nome precisa ter de 3 a 120 letras.") String nome,
        @NotNull(message = "escolha o tipo de coleta.") TipoColeta tipo,
        @NotEmpty(message = "escolha pelo menos um dia.") List<@NotNull(message = "escolha pelo menos um dia.") String> dias,
        @NotNull(message = "informe o horário de início.") @JsonFormat(pattern = "HH:mm") LocalTime inicio,
        @NotNull(message = "informe o horário de fim.") @JsonFormat(pattern = "HH:mm") LocalTime fim,
        @NotEmpty(message = "escolha pelo menos um bairro.") List<@NotBlank(message = "escolha pelo menos um bairro.") String> bairros,
        @NotNull(message = "desenhe o trajeto no mapa: toque em pelo menos 2 pontos.")
        @Size(min = 2, message = "desenhe o trajeto no mapa: toque em pelo menos 2 pontos.") List<@NotNull(message = "desenhe o trajeto no mapa: toque em pelo menos 2 pontos.") double[]> trajeto) {
}
