package br.ufvjm.diamantina.coleta;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/** Ponto de coleta. Os tipos aceitos são os tipos que têm horário (RN01). Excluir = inativar (RN07). */
@Entity
@Table(name = "ponto_coleta")
public class PontoColeta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String endereco;
    private String bairro;
    private double lat;
    private double lng;

    @Enumerated(EnumType.STRING)
    private Acessibilidade acessibilidade;

    private boolean ativo = true;

    @Column(name = "criado_em", updatable = false)
    private OffsetDateTime criadoEm;

    @Column(name = "atualizado_em")
    private OffsetDateTime atualizadoEm;

    @OneToMany(mappedBy = "ponto", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<HorarioPonto> horarios = new ArrayList<>();

    @PrePersist
    void aoCriar() {
        criadoEm = OffsetDateTime.now();
        atualizadoEm = criadoEm;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = OffsetDateTime.now();
    }

    /** Marca a edição: os horários mudam numa tabela à parte e o @PreUpdate nem sempre dispara. */
    public void marcarAtualizado(OffsetDateTime quando) {
        atualizadoEm = quando;
    }

    /** Troca todos os horários (orphanRemoval apaga os que saíram). */
    public void substituirHorarios(List<HorarioPonto> novos) {
        horarios.clear();
        novos.forEach(this::adicionarHorario);
    }

    public void adicionarHorario(HorarioPonto horario) {
        horario.setPonto(this);
        horarios.add(horario);
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEndereco() { return endereco; }
    public void setEndereco(String endereco) { this.endereco = endereco; }
    public String getBairro() { return bairro; }
    public void setBairro(String bairro) { this.bairro = bairro; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public Acessibilidade getAcessibilidade() { return acessibilidade; }
    public void setAcessibilidade(Acessibilidade acessibilidade) { this.acessibilidade = acessibilidade; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public OffsetDateTime getCriadoEm() { return criadoEm; }
    public OffsetDateTime getAtualizadoEm() { return atualizadoEm; }
    public List<HorarioPonto> getHorarios() { return horarios; }
}
