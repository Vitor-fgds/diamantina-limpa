package br.ufvjm.diamantina.comum;

/** Sem sessão válida ou login recusado (401). A mensagem vai para a tela. */
public class NaoAutenticado extends RuntimeException {
    public NaoAutenticado(String mensagem) {
        super(mensagem);
    }
}
