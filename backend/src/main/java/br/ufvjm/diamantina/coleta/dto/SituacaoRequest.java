package br.ufvjm.diamantina.coleta.dto;

import jakarta.validation.constraints.NotNull;

/** PATCH /api/admin/pontos/{id}/situacao: inativar ou reativar (RN07). */
public record SituacaoRequest(@NotNull(message = "informe se o ponto fica ativo.") Boolean ativo) {
}
