package br.ufvjm.diamantina.comum;

/** O recurso não existe ou não pertence a quem pediu (404, RN09). */
public class NaoEncontrado extends RuntimeException {
    public NaoEncontrado() {
        super("Não encontramos o que você procurou.");
    }
}
