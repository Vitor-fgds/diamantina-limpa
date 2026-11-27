package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.HorarioPonto;
import br.ufvjm.diamantina.coleta.TipoColeta;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;
import java.util.List;

/** Horário de um tipo num ponto. Serve de resposta e de parte do PontoRequest. */
public record HorarioDto(
        @NotNull(message = "escolha o tipo de coleta.") TipoColeta tipo,
        @NotEmpty(message = "escolha pelo menos um dia.") List<@NotNull String> dias,
        @NotNull(message = "informe o horário de início.") @JsonFormat(pattern = "HH:mm") LocalTime inicio,
        @NotNull(message = "informe o horário de fim.") @JsonFormat(pattern = "HH:mm") LocalTime fim) {

    public static HorarioDto de(HorarioPonto h) {
        return new HorarioDto(h.getTipo(), List.copyOf(h.getDias()), h.getInicio(), h.getFim());
    }
}
