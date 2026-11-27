package br.ufvjm.diamantina.coleta;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Linha da tabela tipo_coleta (dados de referência, só leitura): nome e resumo exibidos na tela. */
@Entity
@Table(name = "tipo_coleta")
public class TipoColetaRegistro {

    @Id
    private String id;
    private String nome;
    private String resumo;
    private Short ordem;

    protected TipoColetaRegistro() {
    }

    public TipoColeta getTipo() {
        return TipoColeta.deCodigo(id);
    }

    public String getId() { return id; }
    public String getNome() { return nome; }
    public String getResumo() { return resumo; }
    public Short getOrdem() { return ordem; }
}
