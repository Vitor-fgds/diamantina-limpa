package br.ufvjm.diamantina.comum;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TratadorDeErrosTests {

    record Corpo(@Size(min = 10, message = "conte um pouco mais: pelo menos 10 letras.") String descricao) {
    }

    @RestController
    static class Falhas {
        @PostMapping("/valida")
        void valida(@Valid @RequestBody Corpo corpo) {
        }

        @GetMapping("/negocio")
        void negocio() {
            throw new ErroDeNegocio(Map.of("horarios.vidro", "inclua pelo menos um horário de Vidro."));
        }

        @GetMapping("/sumiu")
        void sumiu() {
            throw new NaoEncontrado();
        }

        @GetMapping("/conflito")
        void conflito() {
            throw new Conflito("este reporte já foi resolvido.");
        }

        @GetMapping("/limite")
        void limite() {
            throw new LimiteExcedido("muitas tentativas. Espere 1 minuto e tente de novo.", Duration.ofSeconds(42));
        }

        @GetMapping("/foto")
        void foto() {
            throw ArquivoInvalido.pesadoDemais(7_759_462);
        }

        @GetMapping("/quebrou")
        void quebrou() {
            throw new IllegalStateException("senha=segredo");
        }
    }

    MockMvc mvc;

    @BeforeEach
    void montar() {
        mvc = MockMvcBuilders.standaloneSetup(new Falhas()).setControllerAdvice(new TratadorDeErros()).build();
    }

    @Test
    void validacaoDevolve422ComErrosPorCampo() throws Exception {
        mvc.perform(post("/valida").contentType(MediaType.APPLICATION_JSON).content("{\"descricao\":\"curta\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.title").value("Dados inválidos"))
                .andExpect(jsonPath("$.detail").value("Corrija os campos marcados."))
                .andExpect(jsonPath("$.errors.descricao").value("conte um pouco mais: pelo menos 10 letras."));
    }

    @Test
    void jsonMalformadoDevolve400() throws Exception {
        mvc.perform(post("/valida").contentType(MediaType.APPLICATION_JSON).content("{quebrado"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Não entendemos os dados enviados."));
    }

    @Test
    void regraDeNegocioDevolve422() throws Exception {
        mvc.perform(get("/negocio"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors['horarios.vidro']").value("inclua pelo menos um horário de Vidro."));
    }

    @Test
    void naoEncontradoConflitoLimiteEArquivo() throws Exception {
        mvc.perform(get("/sumiu")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Não encontramos o que você procurou."));
        mvc.perform(get("/conflito")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("este reporte já foi resolvido."));
        mvc.perform(get("/limite")).andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "42"));
        mvc.perform(get("/foto")).andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.detail").value("a foto tem 7,4 MB. O tamanho máximo é 5 MB."));
    }

    @Test
    void erroInesperadoNaoVazaDetalhes() throws Exception {
        mvc.perform(get("/quebrou"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("Algo deu errado do nosso lado. Tente de novo em instantes."))
                .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("segredo"))));
    }
}
