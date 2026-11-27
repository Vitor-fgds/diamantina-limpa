package br.ufvjm.diamantina.coleta;

import br.ufvjm.diamantina.comum.Dias;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalTime;
import java.util.List;

/** Horário de recolhimento de um tipo num ponto: dias (SEG→DOM) e faixa de horas. */
@Entity
@Table(name = "horario_ponto")
public class HorarioPonto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ponto_id")
    private PontoColeta ponto;

    @Column(name = "tipo_id")
    private TipoColeta tipo;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> dias;

    private LocalTime inicio;
    private LocalTime fim;

    protected HorarioPonto() {
    }

    public HorarioPonto(TipoColeta tipo, List<String> dias, LocalTime inicio, LocalTime fim) {
        this.tipo = tipo;
        this.dias = Dias.ordenar(dias);
        this.inicio = inicio;
        this.fim = fim;
    }

    void setPonto(PontoColeta ponto) { this.ponto = ponto; }

    public Long getId() { return id; }
    public PontoColeta getPonto() { return ponto; }
    public TipoColeta getTipo() { return tipo; }
    public List<String> getDias() { return dias; }
    public LocalTime getInicio() { return inicio; }
    public LocalTime getFim() { return fim; }
}
