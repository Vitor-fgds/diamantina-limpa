package br.ufvjm.diamantina.comum;

/** Serviço de fora (ex.: busca de endereços) não respondeu: 503 com a mensagem para a pessoa. */
public class ServicoIndisponivel extends RuntimeException {

    public ServicoIndisponivel(String mensagem) {
        super(mensagem);
    }
}
