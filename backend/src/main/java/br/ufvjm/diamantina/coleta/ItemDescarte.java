package br.ufvjm.diamantina.coleta;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;

/** Item do "Onde descarto isso?" (dados de referência, só leitura). */
@Entity
@Table(name = "item_descarte")
public class ItemDescarte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> sinonimos;

    @Column(name = "tipo_id")
    private TipoColeta tipo;

    private String dica;
    private boolean destaque;

    protected ItemDescarte() {
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public List<String> getSinonimos() { return sinonimos; }
    public TipoColeta getTipo() { return tipo; }
    public String getDica() { return dica; }
    public boolean isDestaque() { return destaque; }
}
