package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import br.ufvjm.diamantina.seguranca.CookieSessao;
import br.ufvjm.diamantina.seguranca.ServicoJwt;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ColetaApiTests {

    static final String PONTO_OK = """
            { "nome": "Ecoponto Teste", "endereco": "Rua da Glória, 10", "bairro": "Centro",
              "lat": -18.2480, "lng": -43.6010, "acessibilidade": "RAMPA", "ativo": true,
              "horarios": [
                { "tipo": "vidro", "dias": ["SEX", "SEG"], "inicio": "08:00", "fim": "12:00" },
                { "tipo": "comum", "dias": ["TER"], "inicio": "07:30", "fim": "09:00" } ] }""";

    static final String ROTA_OK = """
            { "nome": "Rota teste", "tipo": "reciclavel", "dias": ["QUA", "SEG"], "inicio": "08:00", "fim": "11:00",
              "bairros": ["Centro", "Palha"], "trajeto": [[-18.2501, -43.6002], [-18.2480, -43.6010]] }""";

    @Autowired MockMvc mvc;
    @Autowired ServicoJwt jwt;
    @Autowired UsuarioRepository usuarios;
    @Autowired PropriedadesDl props;
    @Autowired JdbcTemplate jdbc;

    // ---------- público ----------

    @Test
    void tiposNaOrdemComCacheDeCincoMinutos() throws Exception {
        mvc.perform(get("/api/tipos"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=300, public"))
                .andExpect(jsonPath("$[*].id", contains("comum", "reciclavel", "vidro", "eletronico")))
                .andExpect(jsonPath("$[0].nome").value("Comum"))
                .andExpect(jsonPath("$[0].resumo").isNotEmpty());
    }

    @Test
    void pontoUmIgualAoContrato() throws Exception {
        mvc.perform(get("/api/pontos/1"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=300, public"))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.nome").value("Ecoponto Mercado Velho"))
                .andExpect(jsonPath("$.bairro").value("Centro"))
                .andExpect(jsonPath("$.lat").value(-18.24398))
                .andExpect(jsonPath("$.tipos", contains("reciclavel", "vidro")))
                .andExpect(jsonPath("$.horarios[0].tipo").value("reciclavel"))
                .andExpect(jsonPath("$.horarios[0].dias", contains("SEG", "TER", "QUA", "QUI", "SEX", "SAB")))
                .andExpect(jsonPath("$.horarios[0].inicio").value("07:00"))
                .andExpect(jsonPath("$.horarios[0].fim").value("19:00"))
                .andExpect(jsonPath("$.acessibilidade").value("PLANO"))
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.criadoEm").doesNotExist());
    }

    @Test
    void listasPublicas() throws Exception {
        mvc.perform(get("/api/pontos")).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(10)))
                .andExpect(jsonPath("$[?(@.ativo == false)]", hasSize(1)));
        mvc.perform(get("/api/rotas")).andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=300, public"))
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[2].id").value(3))
                .andExpect(jsonPath("$[2].tipo").value("vidro"))
                .andExpect(jsonPath("$[2].inicio").value("13:00"))
                .andExpect(jsonPath("$[2].trajeto[0]", hasSize(2)));
        mvc.perform(get("/api/itens")).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(26)))
                .andExpect(jsonPath("$[?(@.nome == 'Pilha')].tipo", contains("eletronico")));
        // Busca de endereços é pública (sem login); texto curto nem sai para o Nominatim.
        mvc.perform(get("/api/enderecos").param("q", "ab")).andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.q").value("digite pelo menos 3 letras do endereço."));
    }

    @Test
    void pontoInexistenteDa404() throws Exception {
        mvc.perform(get("/api/pontos/9999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Não encontramos o que você procurou."));
    }

    // ---------- acesso ----------

    @Test
    void cidadaoLeva403NoAdmin() throws Exception {
        var cidadao = usuarios.save(new Usuario("Bruno Lima", "bruno@exemplo.com", "x", Perfil.USUARIO));
        var sessao = new Cookie(CookieSessao.NOME, jwt.emitir(cidadao.getId(), Perfil.USUARIO));
        mvc.perform(post("/api/admin/pontos").cookie(sessao).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(PONTO_OK))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/admin/pontos/1/situacao").cookie(sessao).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":false}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/rotas/1").cookie(sessao).with(csrf()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/painel").cookie(sessao))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/rotas/1").with(csrf()))
                .andExpect(status().isUnauthorized());
    }

    // ---------- pontos ----------

    @Test
    void criaPontoComTiposDosHorariosEmOrdem() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.tipos", contains("comum", "vidro")))
                .andExpect(jsonPath("$.horarios[1].dias", contains("SEG", "SEX")))
                .andExpect(jsonPath("$.horarios[0].inicio").value("07:30"))
                .andExpect(jsonPath("$.acessibilidade").value("RAMPA"));
    }

    @Test
    void excluiPontoDefinitivamenteComOsHorarios() throws Exception {
        var resposta = mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(resposta.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));
        mvc.perform(comoAdmin(delete("/api/admin/pontos/" + id), null)).andExpect(status().isNoContent());
        mvc.perform(get("/api/pontos/" + id)).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select count(*) from horario_ponto where ponto_id = ?", Integer.class, id)).isZero();
        mvc.perform(comoAdmin(delete("/api/admin/pontos/" + id), null)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/admin/pontos/" + id).with(csrf())).andExpect(status().isUnauthorized());
    }

    @Test
    void editaPontoTrocaHorariosEMudaAtualizadoEm() throws Exception {
        jdbc.update("update ponto_coleta set atualizado_em = '2020-01-01T00:00:00Z' where id = 1");
        mvc.perform(comoAdmin(put("/api/admin/pontos/1"), PONTO_OK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.nome").value("Ecoponto Teste"))
                .andExpect(jsonPath("$.horarios", hasSize(2)));
        assertThat(atualizadoEm("ponto_coleta", 1)).isAfter(OffsetDateTime.parse("2025-01-01T00:00:00Z"));
        assertThat(jdbc.queryForObject("select count(*) from horario_ponto where ponto_id = 1", Integer.class)).isEqualTo(2);
    }

    @Test
    void editarPontoInexistenteDa404() throws Exception {
        mvc.perform(comoAdmin(put("/api/admin/pontos/9999"), PONTO_OK)).andExpect(status().isNotFound());
    }

    @Test
    void inativaEReativaSemApagar() throws Exception {
        jdbc.update("update ponto_coleta set atualizado_em = '2020-01-01T00:00:00Z' where id = 2");
        mvc.perform(comoAdmin(patch("/api/admin/pontos/2/situacao"), "{\"ativo\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(false));
        assertThat(atualizadoEm("ponto_coleta", 2)).isAfter(OffsetDateTime.parse("2025-01-01T00:00:00Z"));
        mvc.perform(get("/api/pontos/2")).andExpect(jsonPath("$.ativo").value(false));
        // Lista: ativos primeiro, inativos no fim.
        mvc.perform(get("/api/pontos")).andExpect(jsonPath("$[0].ativo").value(true)).andExpect(jsonPath("$[9].ativo").value(false));
        mvc.perform(comoAdmin(patch("/api/admin/pontos/2/situacao"), "{\"ativo\":true}"))
                .andExpect(jsonPath("$.ativo").value(true));
        assertThat(jdbc.queryForObject("select count(*) from ponto_coleta", Integer.class)).isEqualTo(10);
        mvc.perform(comoAdmin(patch("/api/admin/pontos/2/situacao"), "{}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.ativo").exists());
    }

    @Test
    void rn01SemHorarioDa422() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK.replaceAll("(?s)\"horarios\": \\[.*]", "\"horarios\": []")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Corrija os campos marcados."))
                .andExpect(jsonPath("$.errors.horarios").value("escolha pelo menos um tipo de coleta."));
    }

    @Test
    void rn01HorarioSemDiasOuFimAntesDoInicioDa422NoTipo() throws Exception {
        var corpo = PONTO_OK.replace("[\"SEX\", \"SEG\"]", "[]").replace("\"07:30\", \"fim\": \"09:00\"", "\"09:00\", \"fim\": \"09:00\"");
        mvc.perform(comoAdmin(post("/api/admin/pontos"), corpo))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors['horarios.vidro']").value(startsWith("inclua pelo menos um horário de Vidro")))
                .andExpect(jsonPath("$.errors['horarios.comum']").value("o fim precisa ser depois do início."));
    }

    @Test
    void rn01DiaInvalidoDa422() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK.replace("\"SEX\"", "\"FERIADO\"")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors['horarios.vidro']").value("escolha dias de segunda a domingo."));
    }

    @Test
    void rn02NomeEnderecoELocalDa422() throws Exception {
        var corpo = PONTO_OK.replace("\"Ecoponto Teste\"", "\"  ab  \"").replace("\"lat\": -18.2480,", "");
        mvc.perform(comoAdmin(post("/api/admin/pontos"), corpo))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.lat").value("marque o local do ponto no mapa."));
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK.replace("\"Ecoponto Teste\"", "\"  ab  \"")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.nome").value("escreva o nome do ponto."));
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK.replace("\"Ecoponto Teste\"", "\"\"")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.nome").exists());
    }

    @Test
    void jsonMalformadoOuTipoDesconhecidoDa400() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/pontos"), PONTO_OK.replace("\"vidro\"", "\"plastico\"")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Não entendemos os dados enviados."));
    }

    // ---------- rotas ----------

    @Test
    void criaEditaEExcluiRota() throws Exception {
        var resposta = mvc.perform(comoAdmin(post("/api/admin/rotas"), ROTA_OK))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("reciclavel"))
                .andExpect(jsonPath("$.dias", contains("SEG", "QUA")))
                .andExpect(jsonPath("$.inicio").value("08:00"))
                .andExpect(jsonPath("$.trajeto", hasSize(2)))
                .andExpect(jsonPath("$.trajeto[0][0]").value(-18.2501))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(resposta.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));

        jdbc.update("update rota set atualizado_em = '2020-01-01T00:00:00Z' where id = ?", id);
        var editada = ROTA_OK.replace("[[-18.2501, -43.6002], [-18.2480, -43.6010]]",
                "[[-18.2501, -43.6002], [-18.2490, -43.6005], [-18.2480, -43.6010]]");
        mvc.perform(comoAdmin(put("/api/admin/rotas/" + id), editada))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trajeto", hasSize(3)))
                .andExpect(jsonPath("$.trajeto[1][1]").value(-43.6005));
        assertThat(atualizadoEm("rota", id)).isAfter(OffsetDateTime.parse("2025-01-01T00:00:00Z"));

        mvc.perform(comoAdmin(delete("/api/admin/rotas/" + id), null)).andExpect(status().isNoContent());
        mvc.perform(comoAdmin(delete("/api/admin/rotas/" + id), null)).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select count(*) from rota_trajeto where rota_id = ?", Integer.class, id)).isZero();
    }

    @Test
    void rn03TrajetoCurtoDa422() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/rotas"), ROTA_OK.replace(", [-18.2480, -43.6010]]", "]")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.trajeto").value("desenhe o trajeto no mapa: toque em pelo menos 2 pontos."));
        mvc.perform(comoAdmin(post("/api/admin/rotas"), ROTA_OK.replace("[-18.2480, -43.6010]", "[-18.2480]")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.trajeto").value("desenhe o trajeto no mapa: toque em pelo menos 2 pontos."));
    }

    @Test
    void rn03FimAntesDoInicioSemDiasESemBairrosDa422() throws Exception {
        mvc.perform(comoAdmin(post("/api/admin/rotas"), ROTA_OK.replace("\"fim\": \"11:00\"", "\"fim\": \"07:00\"")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.fim").value("o fim precisa ser depois do início."));
        var corpo = ROTA_OK.replace("[\"QUA\", \"SEG\"]", "[]").replace("[\"Centro\", \"Palha\"]", "[]").replace("\"Rota teste\"", "\"R\"");
        mvc.perform(comoAdmin(post("/api/admin/rotas"), corpo))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.dias").value("escolha pelo menos um dia."))
                .andExpect(jsonPath("$.errors.bairros").value("escolha pelo menos um bairro."))
                .andExpect(jsonPath("$.errors.nome").exists());
    }

    @Test
    void semCsrfDa403() throws Exception {
        mvc.perform(post("/api/admin/rotas").cookie(sessaoAdmin()).contentType(MediaType.APPLICATION_JSON).content(ROTA_OK))
                .andExpect(status().isForbidden());
    }

    // ---------- painel ----------

    @Test
    void painelContaPontosERotas() throws Exception {
        mvc.perform(get("/api/admin/painel").cookie(sessaoAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pontosAtivos").value(9))
                .andExpect(jsonPath("$.pontosTotal").value(10))
                .andExpect(jsonPath("$.rotas").value(4))
                .andExpect(jsonPath("$.reportesAbertos").isNumber())
                .andExpect(jsonPath("$.resolvidosNoMes").isNumber())
                .andExpect(jsonPath("$.ultimosAbertos").isArray());
    }

    // ---------- apoio ----------

    private MockHttpServletRequestBuilder comoAdmin(MockHttpServletRequestBuilder req, String corpo) {
        req.cookie(sessaoAdmin()).with(csrf());
        return corpo == null ? req : req.contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    private Cookie sessaoAdmin() {
        var admin = usuarios.buscarPorEmail(props.admin().email()).orElseThrow();
        return new Cookie(CookieSessao.NOME, jwt.emitir(admin.getId(), Perfil.ADMIN));
    }

    private OffsetDateTime atualizadoEm(String tabela, long id) {
        return jdbc.queryForObject("select atualizado_em from " + tabela + " where id = ?", OffsetDateTime.class, id);
    }
}
