package br.ufvjm.diamantina.comum;

/** Conflito com o estado atual (409): e-mail em uso, reporte já resolvido. A mensagem vai para a tela. */
public class Conflito extends RuntimeException {
    public Conflito(String mensagem) {
        super(mensagem);
    }
}
