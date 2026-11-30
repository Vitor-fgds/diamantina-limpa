package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.config.PropriedadesDl;
import br.ufvjm.diamantina.conta.Perfil;
import br.ufvjm.diamantina.conta.Usuario;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import br.ufvjm.diamantina.seguranca.CookieSessao;
import br.ufvjm.diamantina.seguranca.ServicoJwt;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Year;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ReporteApiTests {

    static final String DADOS_OK = """
            { "tipo": "LIXO_ACUMULADO", "descricao": "Sacos de lixo acumulados na esquina.",
              "lat": -18.24812, "lng": -43.60224 }""";

    /** WebP 4×4 (VP8 com perdas), gerado uma vez com Pillow. */
    static final byte[] WEBP = Base64.getDecoder().decode(
            "UklGRjoAAABXRUJQVlA4IC4AAACwAQCdASoEAAQAAUAmJaACdLoABDAAAP7x3I/4DdfFtMv/vYL/3YL/3YL/WwAA");

    @TempDir static Path uploads;

    @DynamicPropertySource
    static void pastaDeFotos(DynamicPropertyRegistry registro) {
        registro.add("dl.upload-dir", uploads::toString);
    }

    @Autowired MockMvc mvc;
    @Autowired ServicoJwt jwt;
    @Autowired UsuarioRepository usuarios;
    @Autowired ReporteRepository reportes;
    @Autowired PropriedadesDl props;

    Usuario ana;
    Usuario bruno;

    @BeforeEach
    void cidadaos() {
        ana = usuarios.save(new Usuario("Ana Teste", "ana.teste@exemplo.com", "x", Perfil.USUARIO));
        bruno = usuarios.save(new Usuario("Bruno Teste", "bruno.teste@exemplo.com", "x", Perfil.USUARIO));
    }

    // ---------- criar ----------

    @Test
    void jpegComExifViraJpegSemMetadados() throws Exception {
        var foto = comExif(imagem("jpeg"));
        assertThat(new String(foto, StandardCharsets.ISO_8859_1)).contains("Exif").contains("GPS-SECRETO");

        var json = mvc.perform(novo(ana, DADOS_OK, foto, "foto.jpg"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.protocolo").value(org.hamcrest.Matchers.matchesPattern("DL-" + Year.now(br.ufvjm.diamantina.config.Relogio.FUSO).getValue() + "-\\d{4}")))
                .andExpect(jsonPath("$.status").value("ABERTO"))
                .andExpect(jsonPath("$.tipo").value("LIXO_ACUMULADO"))
                .andExpect(jsonPath("$.resolvidoEm").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.autor").doesNotExist())
                .andReturn().getResponse().getContentAsString();

        long id = ((Number) JsonPath.read(json, "$.id")).longValue();
        assertThat((String) JsonPath.read(json, "$.fotoUrl")).isEqualTo("/api/reportes/" + id + "/foto");
        var gravada = Files.readAllBytes(arquivoDaFoto(id));
        assertThat(ProcessadorDeImagem.formato(gravada)).isEqualTo("jpeg");
        var texto = new String(gravada, StandardCharsets.ISO_8859_1);
        assertThat(texto).doesNotContain("Exif").doesNotContain("GPS-SECRETO");
    }

    @Test
    void pngEWebpSaoAceitosERegravadosComoJpeg() throws Exception {
        for (var foto : new byte[][] {imagem("png"), WEBP}) {
            var json = mvc.perform(novo(ana, DADOS_OK, foto, "qualquer.bin"))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
            long id = ((Number) JsonPath.read(json, "$.id")).longValue();
            assertThat(ProcessadorDeImagem.formato(Files.readAllBytes(arquivoDaFoto(id)))).isEqualTo("jpeg");
        }
    }

    @Test
    void semFotoTambemVale() throws Exception {
        mvc.perform(multipart("/api/reportes").file(dados(DADOS_OK)).cookie(sessao(ana)).with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fotoUrl").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void gifRenomeadoParaJpgDa415() throws Exception {
        mvc.perform(novo(ana, DADOS_OK, imagem("gif"), "foto.jpg"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.detail").value("o arquivo não é JPG, PNG ou WebP. Escolha outra foto."));
        assertThat(reportes.findByAutorIdOrderByCriadoEmDesc(ana.getId())).isEmpty();
    }

    @Test
    void fotoDe6MbDa413() throws Exception {
        var grande = new byte[6 * 1024 * 1024];
        System.arraycopy(imagem("jpeg"), 0, grande, 0, 3);
        mvc.perform(novo(ana, DADOS_OK, grande, "foto.jpg"))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.detail").value("a foto tem 6,0 MB. O tamanho máximo é 5 MB."));
    }

    @Test
    void descricaoCurtaDa422() throws Exception {
        var curta = DADOS_OK.replace("Sacos de lixo acumulados na esquina.", "Lixo");
        mvc.perform(novo(ana, curta, null, null))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.descricao").value("conte um pouco mais: pelo menos 10 letras."));

        var soEspacos = DADOS_OK.replace("Sacos de lixo acumulados na esquina.", "          a");
        mvc.perform(novo(ana, soEspacos, null, null))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.descricao").exists());
    }

    @Test
    void localEmBeloHorizonteDa422() throws Exception {
        var bh = DADOS_OK.replace("-18.24812", "-19.9167").replace("-43.60224", "-43.9345");
        mvc.perform(novo(ana, bh, imagem("png"), "foto.png"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.local").value("o local precisa ficar em Diamantina."));
    }

    @Test
    void decimoPrimeiroReporteDoDiaDa429() throws Exception {
        for (int i = 0; i < 10; i++) {
            mvc.perform(novo(ana, DADOS_OK, null, null)).andExpect(status().isCreated());
        }
        mvc.perform(novo(ana, DADOS_OK, null, null))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.detail").value("você já enviou 10 reportes hoje. Tente de novo amanhã."));
        // o limite é por pessoa
        mvc.perform(novo(bruno, DADOS_OK, null, null)).andExpect(status().isCreated());
    }

    // ---------- acesso ----------

    @Test
    void semSessaoDa401ESemCsrfDa403() throws Exception {
        mvc.perform(multipart("/api/reportes").file(dados(DADOS_OK)).with(csrf()))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/reportes").file(dados(DADOS_OK)).cookie(sessao(ana)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/reportes/meus")).andExpect(status().isUnauthorized());
    }

    @Test
    void cidadaoSoVeOsProprios() throws Exception {
        long daAna = criar(ana, imagem("png"));
        long doBruno = criar(bruno, imagem("png"));

        mvc.perform(get("/api/reportes/" + doBruno).cookie(sessao(ana))).andExpect(status().isNotFound());
        mvc.perform(get("/api/reportes/" + doBruno + "/foto").cookie(sessao(ana))).andExpect(status().isNotFound());

        mvc.perform(get("/api/reportes/" + daAna).cookie(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.autor").doesNotExist());
        mvc.perform(get("/api/reportes/" + daAna + "/foto").cookie(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=3600, private"))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "inline"));
    }

    @Test
    void meusDoMaisRecenteParaOMaisAntigo() throws Exception {
        long primeiro = criar(ana, null);
        long segundo = criar(ana, null);
        criar(bruno, null);

        mvc.perform(get("/api/reportes/meus").cookie(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].id", contains((int) segundo, (int) primeiro)))
                .andExpect(jsonPath("$[*].autor").isEmpty());
    }

    @Test
    void reporteSemFotoDa404NaFoto() throws Exception {
        long id = criar(ana, null);
        mvc.perform(get("/api/reportes/" + id + "/foto").cookie(sessao(ana))).andExpect(status().isNotFound());
    }

    @Test
    void cidadaoLeva403NosReportesDoAdmin() throws Exception {
        mvc.perform(get("/api/admin/reportes").cookie(sessao(ana))).andExpect(status().isForbidden());
        mvc.perform(patch("/api/admin/reportes/1/resolver").cookie(sessao(ana)).with(csrf()))
                .andExpect(status().isForbidden());
    }

    // ---------- administrador ----------

    @Test
    void adminVeAutorEFotoDeQualquerUm() throws Exception {
        long id = criar(bruno, imagem("png"));

        mvc.perform(get("/api/admin/reportes/" + id).cookie(sessaoAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.autor.nome").value("Bruno Teste"))
                .andExpect(jsonPath("$.autor.email").value("bruno.teste@exemplo.com"));
        mvc.perform(get("/api/reportes/" + id + "/foto").cookie(sessaoAdmin()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));
        mvc.perform(get("/api/admin/reportes/999999").cookie(sessaoAdmin())).andExpect(status().isNotFound());
    }

    @Test
    void adminFiltraPorStatusETipo() throws Exception {
        criar(ana, null);
        var cheio = DADOS_OK.replace("LIXO_ACUMULADO", "PONTO_CHEIO");
        mvc.perform(novo(bruno, cheio, null, null)).andExpect(status().isCreated());

        mvc.perform(get("/api/admin/reportes").param("status", "ABERTO").param("tipo", "PONTO_CHEIO").cookie(sessaoAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].tipo", everyItem(is("PONTO_CHEIO"))))
                .andExpect(jsonPath("$[*].status", everyItem(is("ABERTO"))))
                .andExpect(jsonPath("$[0].autor.email").value("bruno.teste@exemplo.com"));
        mvc.perform(get("/api/admin/reportes").param("status", "QUALQUER").cookie(sessaoAdmin()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Não entendemos os dados enviados."));
    }

    @Test
    void resolverUmaVezSoEPainelAcompanha() throws Exception {
        long id = criar(ana, null);
        var antes = mvc.perform(get("/api/admin/painel").cookie(sessaoAdmin())).andReturn().getResponse().getContentAsString();
        int abertos = JsonPath.read(antes, "$.reportesAbertos");
        int resolvidos = JsonPath.read(antes, "$.resolvidosNoMes");

        mvc.perform(patch("/api/admin/reportes/" + id + "/resolver").cookie(sessaoAdmin()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"observacao\":\"Equipe retirou os sacos.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVIDO"))
                .andExpect(jsonPath("$.resolvidoEm").isNotEmpty())
                .andExpect(jsonPath("$.observacaoAdmin").value("Equipe retirou os sacos."))
                .andExpect(jsonPath("$.autor.nome").value("Ana Teste"));

        mvc.perform(patch("/api/admin/reportes/" + id + "/resolver").cookie(sessaoAdmin()).with(csrf()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("este reporte já foi resolvido."));

        mvc.perform(get("/api/admin/painel").cookie(sessaoAdmin()))
                .andExpect(jsonPath("$.reportesAbertos").value(abertos - 1))
                .andExpect(jsonPath("$.resolvidosNoMes").value(resolvidos + 1));

        // o cidadão vê a resolução, sem saber quem resolveu
        mvc.perform(get("/api/reportes/" + id).cookie(sessao(ana)))
                .andExpect(jsonPath("$.status").value("RESOLVIDO"))
                .andExpect(jsonPath("$.resolvidoPor").doesNotExist());
    }

    @Test
    void descartarReporteFalsoTiraDaListaEApagaAFotoDoReporte() throws Exception {
        long id = criar(bruno, imagem("png"));
        mvc.perform(patch("/api/admin/reportes/" + id + "/descartar").cookie(sessaoAdmin()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"motivo\":\"  \"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.motivo").value("escreva o motivo do descarte."));
        mvc.perform(patch("/api/admin/reportes/" + id + "/descartar").cookie(sessao(bruno)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"motivo\":\"Foto de outra cidade.\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(patch("/api/admin/reportes/" + id + "/descartar").cookie(sessaoAdmin()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"motivo\":\" Foto de outra cidade. \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DESCARTADO"))
                .andExpect(jsonPath("$.observacaoAdmin").value("Foto de outra cidade."))
                .andExpect(jsonPath("$.resolvidoEm").isNotEmpty())
                .andExpect(jsonPath("$.fotoUrl").doesNotExist());

        mvc.perform(patch("/api/admin/reportes/" + id + "/descartar").cookie(sessaoAdmin()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"motivo\":\"De novo.\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("este reporte já foi descartado."));
        mvc.perform(patch("/api/admin/reportes/" + id + "/resolver").cookie(sessaoAdmin()).with(csrf()))
                .andExpect(status().isConflict());

        // Some da lista padrão; aparece só pedindo DESCARTADO.
        mvc.perform(get("/api/admin/reportes").cookie(sessaoAdmin()))
                .andExpect(jsonPath("$[*].id", not(hasItem((int) id))));
        mvc.perform(get("/api/admin/reportes").param("status", "DESCARTADO").cookie(sessaoAdmin()))
                .andExpect(jsonPath("$[*].id", hasItem((int) id)));
        mvc.perform(get("/api/reportes/" + id + "/foto").cookie(sessao(bruno))).andExpect(status().isNotFound());
        // O autor vê o descarte e o motivo.
        mvc.perform(get("/api/reportes/" + id).cookie(sessao(bruno)))
                .andExpect(jsonPath("$.status").value("DESCARTADO"))
                .andExpect(jsonPath("$.observacaoAdmin").value("Foto de outra cidade."));
    }

    @Test
    void observacaoLongaDa422() throws Exception {
        long id = criar(ana, null);
        mvc.perform(patch("/api/admin/reportes/" + id + "/resolver").cookie(sessaoAdmin()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"observacao\":\"" + "a".repeat(501) + "\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.observacao").exists());
    }

    // ---------- apoio ----------

    private long criar(Usuario autor, byte[] foto) throws Exception {
        var json = mvc.perform(novo(autor, DADOS_OK, foto, "foto"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.id")).longValue();
    }

    private MockMultipartHttpServletRequestBuilder novo(Usuario autor, String dados, byte[] foto, String nome) {
        var req = multipart("/api/reportes").file(dados(dados));
        if (foto != null) {
            req.file(new MockMultipartFile("foto", nome, MediaType.IMAGE_JPEG_VALUE, foto));
        }
        req.cookie(sessao(autor)).with(csrf());
        return req;
    }

    private static MockMultipartFile dados(String json) {
        return new MockMultipartFile("dados", "", MediaType.APPLICATION_JSON_VALUE, json.getBytes(StandardCharsets.UTF_8));
    }

    private Cookie sessao(Usuario u) {
        return new Cookie(CookieSessao.NOME, jwt.emitir(u.getId(), Perfil.USUARIO));
    }

    private Cookie sessaoAdmin() {
        var admin = usuarios.buscarPorEmail(props.admin().email()).orElseThrow();
        return new Cookie(CookieSessao.NOME, jwt.emitir(admin.getId(), Perfil.ADMIN));
    }

    private Path arquivoDaFoto(long id) {
        return uploads.resolve("reportes").resolve(reportes.findById(id).orElseThrow().getFotoArquivo());
    }

    private static byte[] imagem(String formato) throws IOException {
        var img = new BufferedImage(40, 30, BufferedImage.TYPE_INT_RGB);
        var saida = new ByteArrayOutputStream();
        assertThat(ImageIO.write(img, formato, saida)).isTrue();
        return saida.toByteArray();
    }

    /** Põe um segmento APP1 "Exif" (TIFF mínimo + texto marcador) logo depois do FF D8 do JPEG. */
    private static byte[] comExif(byte[] jpeg) {
        var tiff = "II*\0\b\0\0\0\0\0GPS-SECRETO".getBytes(StandardCharsets.ISO_8859_1);
        var exif = new ByteArrayOutputStream();
        exif.writeBytes("Exif\0\0".getBytes(StandardCharsets.ISO_8859_1));
        exif.writeBytes(tiff);
        int tamanho = exif.size() + 2;
        var saida = new ByteArrayOutputStream();
        saida.write(0xFF);
        saida.write(0xD8);
        saida.write(0xFF);
        saida.write(0xE1);
        saida.write(tamanho >> 8);
        saida.write(tamanho & 0xFF);
        saida.writeBytes(exif.toByteArray());
        saida.write(jpeg, 2, jpeg.length - 2);
        return saida.toByteArray();
    }
}
