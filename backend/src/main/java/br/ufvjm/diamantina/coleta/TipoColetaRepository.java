package br.ufvjm.diamantina.coleta;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TipoColetaRepository extends JpaRepository<TipoColetaRegistro, String> {
    List<TipoColetaRegistro> findAllByOrderByOrdemAsc();
}
