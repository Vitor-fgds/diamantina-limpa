package br.ufvjm.diamantina.coleta;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Pontos sempre com os horários na mesma consulta (sem N+1). */
public interface PontoColetaRepository extends JpaRepository<PontoColeta, Long> {

    @EntityGraph(attributePaths = "horarios")
    List<PontoColeta> findAllByOrderByAtivoDescIdAsc();

    @EntityGraph(attributePaths = "horarios")
    Optional<PontoColeta> findComHorariosById(Long id);

    long countByAtivoTrue();
}
