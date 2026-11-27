package br.ufvjm.diamantina.comum;

import java.time.Duration;

/** Limite de tentativas estourado (429, RN11 e RN12). {@code espera} vira o cabeçalho Retry-After. */
public class LimiteExcedido extends RuntimeException {

    private final Duration espera;

    public LimiteExcedido(String mensagem, Duration espera) {
        super(mensagem);
        this.espera = espera;
    }

    public Duration espera() {
        return espera;
    }
}
