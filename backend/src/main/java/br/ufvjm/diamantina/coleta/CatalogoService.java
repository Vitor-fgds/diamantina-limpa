package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.coleta.dto.ItemDescarteDto;
import br.ufvjm.diamantina.coleta.dto.TipoColetaDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Dados de referência só de leitura: tipos de coleta e itens do "Onde descarto isso?". */
@Service
@Transactional(readOnly = true)
public class CatalogoService {

    private final TipoColetaRepository tipos;
    private final ItemDescarteRepository itens;

    public CatalogoService(TipoColetaRepository tipos, ItemDescarteRepository itens) {
        this.tipos = tipos;
        this.itens = itens;
    }

    public List<TipoColetaDto> tipos() {
        return tipos.findAllByOrderByOrdemAsc().stream().map(TipoColetaDto::de).toList();
    }

    public List<ItemDescarteDto> itens() {
        return itens.findAllByOrderByNomeAsc().stream().map(ItemDescarteDto::de).toList();
    }
}
