package br.ufvjm.diamantina.coleta;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Rotas sempre com o trajeto na mesma consulta (sem N+1). */
public interface RotaRepository extends JpaRepository<Rota, Long> {

    @EntityGraph(attributePaths = "trajeto")
    List<Rota> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = "trajeto")
    Optional<Rota> findComTrajetoById(Long id);
}
