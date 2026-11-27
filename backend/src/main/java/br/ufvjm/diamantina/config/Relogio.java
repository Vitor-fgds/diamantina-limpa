package br.ufvjm.diamantina.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.time.Clock;
import java.time.ZoneId;

/** Relógio único da aplicação (fuso de Brasília), injetável para os testes; liga as tarefas agendadas. */
@Configuration
@EnableScheduling
public class Relogio {

    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    @Bean
    Clock clock() {
        return Clock.system(FUSO);
    }
}
