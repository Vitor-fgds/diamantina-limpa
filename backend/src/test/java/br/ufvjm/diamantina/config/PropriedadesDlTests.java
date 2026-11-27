package br.ufvjm.diamantina.config;

import jakarta.validation.Validation;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

/** ADMIN_SENHA segue a mesma regra do cadastro (RN10): sem isso a aplicação não sobe. */
class PropriedadesDlTests {

    private static final jakarta.validation.Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {"a", "1234567", "somenteletras", "12345678"})
    void senhaFracaDoAdminEhRecusada(String senha) {
        assertThat(VALIDADOR.validate(new PropriedadesDl.Admin("Admin", "admin@exemplo.com", senha))).isNotEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin1234", "Senh4Forte!"})
    void senhaComLetrasENumerosEhAceita(String senha) {
        assertThat(VALIDADOR.validate(new PropriedadesDl.Admin("Admin", "admin@exemplo.com", senha))).isEmpty();
    }
}
