package br.ufvjm.diamantina.coleta.dto;

import br.ufvjm.diamantina.coleta.Acessibilidade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Criar ou editar ponto. Os tipos do ponto saem dos horários (RN01); as regras entre campos ficam no service. */
public record PontoRequest(
        @NotBlank(message = "escreva o nome do ponto.") @Size(min = 3, max = 120, message = "o nome precisa ter de 3 a 120 letras.") String nome,
        @NotBlank(message = "escreva o endereço.") @Size(min = 3, max = 160, message = "o endereço precisa ter de 3 a 160 letras.") String endereco,
        @NotBlank(message = "escolha o bairro.") @Size(max = 80) String bairro,
        @NotNull(message = "marque o local do ponto no mapa.") Double lat,
        @NotNull(message = "marque o local do ponto no mapa.") Double lng,
        @NotNull(message = "escolha a acessibilidade.") Acessibilidade acessibilidade,
        boolean ativo,
        @NotEmpty(message = "escolha pelo menos um tipo de coleta.") List<@Valid @NotNull HorarioDto> horarios) {
}
