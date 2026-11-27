package br.ufvjm.diamantina.reporte.dto;

import jakarta.validation.constraints.Size;

/** PATCH /api/admin/reportes/{id}/resolver (corpo opcional). */
public record ResolverRequest(@Size(max = 500, message = "a observação pode ter até 500 caracteres.") String observacao) {
}
