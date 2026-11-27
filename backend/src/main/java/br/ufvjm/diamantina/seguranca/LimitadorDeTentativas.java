package br.ufvjm.diamantina.seguranca;

import br.ufvjm.diamantina.comum.LimiteExcedido;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limites de tentativa em memória (RN11 e RN12) com janela deslizante.
 * Cada chave guarda uma lista imutável de instantes, trocada de forma atômica pelo ConcurrentHashMap.
 */
@Component
public class LimitadorDeTentativas {

    /** Maior janela em uso (cadastro: 1 hora); a limpeza descarta o que ficou mais velho que isso. */
    static final Duration MAIOR_JANELA = Duration.ofHours(1);

    private final Map<String, List<Instant>> tentativas = new ConcurrentHashMap<>();
    private final Clock relogio;

    public LimitadorDeTentativas(Clock relogio) {
        this.relogio = relogio;
    }

    /** Lança {@link LimiteExcedido} se a chave já tem {@code limite} tentativas dentro da janela. */
    public void verificar(String chave, int limite, Duration janela, String mensagem) {
        var agora = relogio.instant();
        var corte = agora.minus(janela);
        var maisAntiga = new Instant[1];
        tentativas.computeIfPresent(chave, (k, lista) -> {
            var recentes = lista.stream().filter(t -> t.isAfter(corte)).toList();
            if (recentes.size() >= limite) {
                maisAntiga[0] = recentes.getFirst();
            }
            return recentes.isEmpty() ? null : recentes;
        });
        if (maisAntiga[0] != null) {
            throw new LimiteExcedido(mensagem, Duration.between(agora, maisAntiga[0].plus(janela)));
        }
    }

    public void registrar(String chave) {
        var agora = relogio.instant();
        tentativas.merge(chave, List.of(agora), (atual, nova) -> {
            var junta = new ArrayList<>(atual);
            junta.addAll(nova);
            return List.copyOf(junta);
        });
    }

    public void zerar(String chave) {
        tentativas.remove(chave);
    }

    /** Para os testes. */
    public void limpar() {
        tentativas.clear();
    }

    @Scheduled(fixedDelay = 10, timeUnit = java.util.concurrent.TimeUnit.MINUTES)
    void descartarVencidas() {
        var corte = relogio.instant().minus(MAIOR_JANELA);
        tentativas.keySet().forEach(chave ->
                tentativas.computeIfPresent(chave, (k, lista) -> lista.getLast().isAfter(corte) ? lista : null));
    }
}
