package br.ufvjm.diamantina.config;

import org.junit.jupiter.api.Test;

import static br.ufvjm.diamantina.config.ConfiguracaoWeb.FallbackDaSpa.eRotaDaSpa;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ConfiguracaoWebTest {

    @Test
    void rotasDoReactCaemNoIndex() {
        assertTrue(eRotaDaSpa(""));
        assertTrue(eRotaDaSpa("mapa"));
        assertTrue(eRotaDaSpa("meus-reportes/12"));
        assertTrue(eRotaDaSpa("admin/pontos/novo"));
        assertTrue(eRotaDaSpa("apis-da-cidade"));
    }

    @Test
    void apiActuatorEArquivosNaoCaemNoIndex() {
        assertFalse(eRotaDaSpa("api"));
        assertFalse(eRotaDaSpa("api/nao-existe"));
        assertFalse(eRotaDaSpa("actuator/env"));
        assertFalse(eRotaDaSpa("assets/inexistente.js"));
        assertFalse(eRotaDaSpa("favicon.ico"));
    }
}
