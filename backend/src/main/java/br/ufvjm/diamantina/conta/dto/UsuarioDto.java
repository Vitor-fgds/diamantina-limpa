package br.ufvjm.diamantina.conta.dto;

import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;

public record UsuarioDto(Long id, String nome, String email, Perfil perfil) {

    public static UsuarioDto de(Usuario u) {
        return new UsuarioDto(u.getId(), u.getNome(), u.getEmail(), u.getPerfil());
    }
}
