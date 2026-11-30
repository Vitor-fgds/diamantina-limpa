package br.ufvjm.diamantina.reporte.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** PATCH /api/admin/reportes/{id}/descartar: o motivo é obrigatório (o cidadão vê). */
public record DescartarRequest(
        @NotBlank(message = "escreva o motivo do descarte.")
        @Size(max = 500, message = "o motivo pode ter até 500 caracteres.") String motivo) {
}
