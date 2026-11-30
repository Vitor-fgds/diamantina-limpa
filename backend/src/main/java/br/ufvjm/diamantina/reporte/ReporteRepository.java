package br.ufvjm.diamantina.reporte;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface ReporteRepository extends JpaRepository<Reporte, Long> {

    boolean existsByProtocolo(String protocolo);

    Optional<Reporte> findByProtocolo(String protocolo);

    /** Cidadão: só o próprio (de outro → vazio → 404, RN09). */
    Optional<Reporte> findByIdAndAutorId(Long id, Long autorId);

    List<Reporte> findByAutorIdOrderByCriadoEmDesc(Long autorId);

    /** Admin: com o autor na mesma consulta (sem N+1). Filtros opcionais; `exceto` tira um status da lista. */
    @Query("""
            select r from Reporte r join fetch r.autor
            where (:status is null or r.status = :status) and (:tipo is null or r.tipo = :tipo)
              and (:exceto is null or r.status <> :exceto)
            order by r.criadoEm desc""")
    List<Reporte> listarParaAdmin(StatusReporte status, TipoReporte tipo, StatusReporte exceto);

    @Query("select r from Reporte r join fetch r.autor where r.id = :id")
    Optional<Reporte> buscarComAutor(Long id);

    /** Painel: os 5 abertos mais recentes, com o autor (sem N+1). */
    @EntityGraph(attributePaths = "autor")
    List<Reporte> findTop5ByStatusOrderByCriadoEmDesc(StatusReporte status);

    long countByStatus(StatusReporte status);

    long countByStatusAndResolvidoEmGreaterThanEqual(StatusReporte status, OffsetDateTime desde);

    long countByAutorIdAndCriadoEmGreaterThanEqual(Long autorId, OffsetDateTime desde);

    @Query(value = "select nextval('reporte_numero_seq')", nativeQuery = true)
    long proximoNumero();
}
