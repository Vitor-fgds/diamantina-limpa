package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.comum.Dias;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/** Rota do caminhão: um tipo, dias, horário, bairros e o trajeto na ordem em que ele passa. */
@Entity
@Table(name = "rota")
public class Rota {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    @Column(name = "tipo_id")
    private TipoColeta tipo;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> dias = new ArrayList<>();

    private LocalTime inicio;
    private LocalTime fim;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> bairros = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "rota_trajeto", joinColumns = @JoinColumn(name = "rota_id"))
    @OrderColumn(name = "ordem")
    private List<Coordenada> trajeto = new ArrayList<>();

    @Column(name = "criado_em", updatable = false)
    private OffsetDateTime criadoEm;

    @Column(name = "atualizado_em")
    private OffsetDateTime atualizadoEm;

    @PrePersist
    void aoCriar() {
        criadoEm = OffsetDateTime.now();
        atualizadoEm = criadoEm;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = OffsetDateTime.now();
    }

    /** Marca a edição: o trajeto muda numa tabela à parte e o @PreUpdate nem sempre dispara. */
    public void marcarAtualizado(OffsetDateTime quando) {
        atualizadoEm = quando;
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public TipoColeta getTipo() { return tipo; }
    public void setTipo(TipoColeta tipo) { this.tipo = tipo; }
    public List<String> getDias() { return dias; }
    public void setDias(List<String> dias) { this.dias = Dias.ordenar(dias); }
    public LocalTime getInicio() { return inicio; }
    public void setInicio(LocalTime inicio) { this.inicio = inicio; }
    public LocalTime getFim() { return fim; }
    public void setFim(LocalTime fim) { this.fim = fim; }
    public List<String> getBairros() { return bairros; }
    public void setBairros(List<String> bairros) { this.bairros = new ArrayList<>(bairros); }
    public List<Coordenada> getTrajeto() { return trajeto; }

    public void setTrajeto(List<Coordenada> novo) {
        trajeto.clear();
        trajeto.addAll(novo);
    }

    public OffsetDateTime getCriadoEm() { return criadoEm; }
    public OffsetDateTime getAtualizadoEm() { return atualizadoEm; }
}
