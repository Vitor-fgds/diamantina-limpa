package br.ufvjm.diamantina.geo;

/** Resultado da busca de endereços: nome curto ("Rua da Quitanda, Centro, Diamantina") e posição. */
public record Endereco(String nome, double lat, double lng) {
}
