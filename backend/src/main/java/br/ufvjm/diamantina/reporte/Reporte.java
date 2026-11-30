package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.comum.Conflito;
import br.ufvjm.diamantina.conta.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;

/** Reporte de um cidadão. O autor nunca aparece em público (RN09). */
@Entity
@Table(name = "reporte")
public class Reporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String protocolo;

    @Enumerated(EnumType.STRING)
    private TipoReporte tipo;

    private String descricao;
    private double lat;
    private double lng;

    @Column(name = "foto_arquivo")
    private String fotoArquivo;

    @Enumerated(EnumType.STRING)
    private StatusReporte status = StatusReporte.ABERTO;

    @Column(name = "criado_em", updatable = false)
    private OffsetDateTime criadoEm;

    @Column(name = "resolvido_em")
    private OffsetDateTime resolvidoEm;

    @Column(name = "observacao_admin")
    private String observacaoAdmin;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "autor_id")
    private Usuario autor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolvido_por_id")
    private Usuario resolvidoPor;

    protected Reporte() {
    }

    public Reporte(String protocolo, TipoReporte tipo, String descricao, double lat, double lng, String fotoArquivo, Usuario autor) {
        this.protocolo = protocolo;
        this.tipo = tipo;
        this.descricao = descricao.strip();
        this.lat = lat;
        this.lng = lng;
        this.fotoArquivo = fotoArquivo;
        this.autor = autor;
    }

    @PrePersist
    void aoCriar() {
        if (criadoEm == null) {
            criadoEm = OffsetDateTime.now();
        }
    }

    /** RN08: só ABERTO → RESOLVIDO. */
    public void resolver(Usuario admin, String observacao, OffsetDateTime quando) {
        exigirAberto();
        status = StatusReporte.RESOLVIDO;
        resolvidoPor = admin;
        resolvidoEm = quando;
        observacaoAdmin = observacao == null || observacao.isBlank() ? null : observacao.strip();
    }

    /**
     * Reporte falso, golpe ou fake news: ABERTO → DESCARTADO, com motivo. A foto sai do reporte
     * (o service apaga o arquivo depois do commit). Devolve o nome da foto que havia, ou null.
     */
    public String descartar(Usuario admin, String motivo, OffsetDateTime quando) {
        exigirAberto();
        status = StatusReporte.DESCARTADO;
        resolvidoPor = admin;
        resolvidoEm = quando;
        observacaoAdmin = motivo.strip();
        var foto = fotoArquivo;
        fotoArquivo = null;
        return foto;
    }

    private void exigirAberto() {
        if (status == StatusReporte.RESOLVIDO) {
            throw new Conflito("este reporte já foi resolvido.");
        }
        if (status == StatusReporte.DESCARTADO) {
            throw new Conflito("este reporte já foi descartado.");
        }
    }

    /** Só para o SeedDemo, que traz a data de criação original. */
    public void definirCriadoEm(OffsetDateTime criadoEm) {
        this.criadoEm = criadoEm;
    }

    public Long getId() { return id; }
    public String getProtocolo() { return protocolo; }
    public TipoReporte getTipo() { return tipo; }
    public String getDescricao() { return descricao; }
    public double getLat() { return lat; }
    public double getLng() { return lng; }
    public String getFotoArquivo() { return fotoArquivo; }
    public StatusReporte getStatus() { return status; }
    public OffsetDateTime getCriadoEm() { return criadoEm; }
    public OffsetDateTime getResolvidoEm() { return resolvidoEm; }
    public String getObservacaoAdmin() { return observacaoAdmin; }
    public Usuario getAutor() { return autor; }
    public Usuario getResolvidoPor() { return resolvidoPor; }
}
