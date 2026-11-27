package br.ufvjm.diamantina.conta.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** RN10: nome ≥ 2, e-mail válido, senha ≥ 8 com letras e números. */
public record CadastroRequest(
        @NotBlank(message = "escreva seu nome.") @Size(min = 2, max = 120, message = "o nome precisa ter de 2 a 120 letras.") String nome,
        @NotBlank(message = "escreva seu e-mail.") @Email(message = "confira o e-mail: falta algo como nome@exemplo.com.") @Size(max = 254) String email,
        @NotBlank(message = "crie uma senha.") @Size(min = 8, max = 72, message = "a senha precisa ter pelo menos 8 caracteres.")
        @Pattern(regexp = "^(?=.*\\p{L})(?=.*\\d).+$", message = "use letras e números na senha.") String senha) {
}
