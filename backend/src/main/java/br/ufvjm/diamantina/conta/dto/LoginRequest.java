package br.ufvjm.diamantina.conta.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "escreva seu e-mail.") String email,
        @NotBlank(message = "escreva sua senha.") String senha) {
}
