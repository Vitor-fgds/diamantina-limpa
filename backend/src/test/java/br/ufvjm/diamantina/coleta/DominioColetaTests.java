package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.ItemDescarteDto;
import br.ufvjm.diamantina.coleta.dto.PontoDto;
import br.ufvjm.diamantina.coleta.dto.RotaDto;
import br.ufvjm.diamantina.coleta.dto.TipoColetaDto;
import jakarta.persistence.EntityManager;
import org.hibernate.SessionFactory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DominioColetaTests {

    @Autowired Environment env;
    @Autowired TipoColetaRepository tipos;
    @Autowired ItemDescarteRepository itens;
    @Autowired PontoColetaRepository pontos;
    @Autowired RotaRepository rotas;
    @Autowired EntityManager em;
    @Autowired JdbcTemplate jdbc;
    @Autowired JsonMapper json;

    @Test
    void contextoSobeValidandoOSchema() {
        assertThat(env.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("validate");
    }

    @Test
    void quatroTiposNaOrdemFixa() {
        var lista = tipos.findAllByOrderByOrdemAsc().stream().map(TipoColetaDto::de).toList();
        assertThat(lista).extracting(TipoColetaDto::id)
                .containsExactly(TipoColeta.COMUM, TipoColeta.RECICLAVEL, TipoColeta.VIDRO, TipoColeta.ELETRONICO);
        assertThat(lista.get(1).nome()).isEqualTo("Reciclável");
    }

    @Test
    void vinteESeisItens() {
        var lista = itens.findAllByOrderByNomeAsc().stream().map(ItemDescarteDto::de).toList();
        assertThat(lista).hasSize(26);
        assertThat(lista).filteredOn(i -> i.nome().equals("Pilha")).singleElement()
                .satisfies(i -> {
                    assertThat(i.tipo()).isEqualTo(TipoColeta.ELETRONICO);
                    assertThat(i.sinonimos()).contains("pilha AA");
                    assertThat(i.destaque()).isTrue();
                });
    }

    @Test
    void dezPontosEQuatroRotas() {
        assertThat(pontos.findAllByOrderByAtivoDescIdAsc()).hasSize(10);
        assertThat(pontos.countByAtivoTrue()).isEqualTo(9);
        assertThat(rotas.findAllByOrderByIdAsc()).hasSize(4);
    }

    @Test
    void pontoUmTemReciclavelEVidro() {
        var dto = PontoDto.de(pontos.findComHorariosById(1L).orElseThrow());
        assertThat(dto.tipos()).containsExactly(TipoColeta.RECICLAVEL, TipoColeta.VIDRO);
        assertThat(dto.horarios().getFirst().dias()).containsExactly("SEG", "TER", "QUA", "QUI", "SEX", "SAB");
        assertThat(dto.horarios().getFirst().inicio()).isEqualTo(LocalTime.of(7, 0));
        assertThat(dto.acessibilidade()).isEqualTo(Acessibilidade.PLANO);
    }

    @Test
    void rotaTresTemOitoPontosEmOrdem() {
        var esperado = jdbc.query("select lat, lng from rota_trajeto where rota_id = 3 order by ordem",
                (rs, i) -> List.of(rs.getDouble("lat"), rs.getDouble("lng")));
        var dto = RotaDto.de(rotas.findComTrajetoById(3L).orElseThrow());
        assertThat(dto.trajeto()).hasSize(8);
        assertThat(dto.trajeto().stream().map(c -> List.of(c[0], c[1])).toList()).isEqualTo(esperado);
        assertThat(dto.tipo()).isEqualTo(TipoColeta.VIDRO);
    }

    @Test
    void listarPontosERotasSemNMaisUm() {
        var estatisticas = em.getEntityManagerFactory().unwrap(SessionFactory.class).getStatistics();
        em.clear();
        estatisticas.clear();
        pontos.findAllByOrderByAtivoDescIdAsc().forEach(PontoDto::de);
        assertThat(estatisticas.getPrepareStatementCount()).isEqualTo(1);

        em.clear();
        estatisticas.clear();
        rotas.findAllByOrderByIdAsc().forEach(RotaDto::de);
        assertThat(estatisticas.getPrepareStatementCount()).isEqualTo(1);
    }

    @Test
    void jsonDoPontoEDaRotaSegueOContrato() {
        var ponto = json.readTree(json.writeValueAsString(PontoDto.de(pontos.findComHorariosById(1L).orElseThrow())));
        assertThat(ponto.get("tipos").toString()).isEqualTo("[\"reciclavel\",\"vidro\"]");
        assertThat(ponto.get("horarios").get(0).get("inicio").asString()).isEqualTo("07:00");
        assertThat(ponto.get("horarios").get(0).get("tipo").asString()).isEqualTo("reciclavel");

        var rota = json.readTree(json.writeValueAsString(RotaDto.de(rotas.findComTrajetoById(3L).orElseThrow())));
        assertThat(rota.get("tipo").asString()).isEqualTo("vidro");
        assertThat(rota.get("fim").asString()).matches("\\d{2}:\\d{2}");
        assertThat(rota.get("trajeto").get(0).isArray()).isTrue();
        assertThat(rota.get("trajeto").get(0).size()).isEqualTo(2);
    }

    @Test
    void salvarPontoOrdenaOsDiasEGravaHorarios() {
        var p = new PontoColeta();
        p.setNome("Ponto de teste");
        p.setEndereco("Rua de teste, 1");
        p.setBairro("Centro");
        p.setLat(-18.25);
        p.setLng(-43.60);
        p.setAcessibilidade(Acessibilidade.RAMPA);
        p.adicionarHorario(new HorarioPonto(TipoColeta.VIDRO, List.of("SEX", "SEG", "SEX"), LocalTime.of(8, 0), LocalTime.of(12, 0)));
        p.adicionarHorario(new HorarioPonto(TipoColeta.COMUM, List.of("DOM"), LocalTime.of(6, 0), LocalTime.of(7, 0)));
        var id = pontos.saveAndFlush(p).getId();
        em.clear();

        var dto = PontoDto.de(pontos.findComHorariosById(id).orElseThrow());
        assertThat(id).isGreaterThan(10);
        assertThat(dto.tipos()).containsExactly(TipoColeta.COMUM, TipoColeta.VIDRO);
        assertThat(dto.horarios().get(1).dias()).containsExactly("SEG", "SEX");
    }
}
