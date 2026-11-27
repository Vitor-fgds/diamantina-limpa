package br.ufvjm.diamantina.coleta;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItemDescarteRepository extends JpaRepository<ItemDescarte, Long> {
    List<ItemDescarte> findAllByOrderByNomeAsc();
}
