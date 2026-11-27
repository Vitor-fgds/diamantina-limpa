package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.Rota;
import br.ufvjm.diamantina.coleta.TipoColeta;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalTime;
import java.util.List;

/** Rota na API. {@code trajeto} = [[lat, lng], ...] na ordem em que o caminhão passa. */
public record RotaDto(
        Long id, String nome, TipoColeta tipo, List<String> dias,
        @JsonFormat(pattern = "HH:mm") LocalTime inicio,
        @JsonFormat(pattern = "HH:mm") LocalTime fim,
        List<String> bairros, List<double[]> trajeto) {

    public static RotaDto de(Rota r) {
        var trajeto = r.getTrajeto().stream().map(c -> new double[] {c.lat(), c.lng()}).toList();
        return new RotaDto(r.getId(), r.getNome(), r.getTipo(), List.copyOf(r.getDias()), r.getInicio(), r.getFim(),
                List.copyOf(r.getBairros()), trajeto);
    }
}
