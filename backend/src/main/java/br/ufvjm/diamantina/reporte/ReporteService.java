package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.comum.ArquivoInvalido;
import br.ufvjm.diamantina.comum.ErroDeNegocio;
import br.ufvjm.diamantina.comum.LimiteExcedido;
import br.ufvjm.diamantina.comum.NaoEncontrado;
import br.ufvjm.diamantina.conta.UsuarioRepository;
import br.ufvjm.diamantina.reporte.dto.ReporteAdminDto;
import br.ufvjm.diamantina.reporte.dto.ReporteDto;
import br.ufvjm.diamantina.reporte.dto.ReporteRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Year;
import java.util.List;

/** Reportes do cidadão e do administrador (RN04 a RN09 e RN12). */
@Service
public class ReporteService {

    private static final Logger log = LoggerFactory.getLogger(ReporteService.class);

    static final int LIMITE_POR_DIA = 10;
    static final long FOTO_MAXIMA = 5L * 1024 * 1024;
    /** Centro de Diamantina e raio aceito (o mesmo de frontend/src/conteudo/cidade.ts). */
    static final double CENTRO_LAT = -18.2494;
    static final double CENTRO_LNG = -43.6006;
    static final double RAIO_METROS = 15_000;
    private static final double RAIO_DA_TERRA_METROS = 6_371_000;

    private final ReporteRepository reportes;
    private final UsuarioRepository usuarios;
    private final ProcessadorDeImagem processador;
    private final ArmazenamentoDeFotos fotos;
    private final Clock relogio;

    public ReporteService(ReporteRepository reportes, UsuarioRepository usuarios, ProcessadorDeImagem processador,
                          ArmazenamentoDeFotos fotos, Clock relogio) {
        this.reportes = reportes;
        this.usuarios = usuarios;
        this.processador = processador;
        this.fotos = fotos;
        this.relogio = relogio;
    }

    // ---------- cidadão ----------

    @Transactional
    public ReporteDto criar(ReporteRequest req, MultipartFile foto, Long autorId) {
        conferirLimiteDiario(autorId);
        if (req.descricao().strip().length() < 10) { // o @Size conta espaços; o banco confere sem eles
            throw ErroDeNegocio.campo("descricao", "conte um pouco mais: pelo menos 10 letras.");
        }
        if (!dentroDeDiamantina(req.lat(), req.lng())) {
            throw ErroDeNegocio.campo("local", "o local precisa ficar em Diamantina.");
        }
        var arquivo = gravarFoto(foto);
        var protocolo = String.format("DL-%d-%04d", Year.now(relogio).getValue(), reportes.proximoNumero());
        var reporte = new Reporte(protocolo, req.tipo(), req.descricao(), req.lat(), req.lng(), arquivo,
                usuarios.getReferenceById(autorId));
        reporte.definirCriadoEm(OffsetDateTime.now(relogio));
        reportes.saveAndFlush(reporte);
        return ReporteDto.de(reporte);
    }

    @Transactional(readOnly = true)
    public List<ReporteDto> meus(Long autorId) {
        return reportes.findByAutorIdOrderByCriadoEmDesc(autorId).stream().map(ReporteDto::de).toList();
    }

    /** RN09: de outra pessoa → 404 (o admin vê todos). */
    @Transactional(readOnly = true)
    public ReporteDto buscar(Long id, Long usuarioId, boolean admin) {
        return ReporteDto.de(acessivel(id, usuarioId, admin));
    }

    @Transactional(readOnly = true)
    public Path foto(Long id, Long usuarioId, boolean admin) {
        var reporte = acessivel(id, usuarioId, admin);
        if (reporte.getFotoArquivo() == null) {
            throw new NaoEncontrado();
        }
        var caminho = fotos.caminho(reporte.getFotoArquivo());
        if (!Files.isRegularFile(caminho)) {
            throw new NaoEncontrado();
        }
        return caminho;
    }

    // ---------- administrador ----------

    @Transactional(readOnly = true)
    public List<ReporteAdminDto> listar(StatusReporte status, TipoReporte tipo) {
        // Sem filtro de status, os descartados ficam de fora (não poluem a lista); só aparecem pedindo DESCARTADO.
        return reportes.listarParaAdmin(status, tipo, status == null ? StatusReporte.DESCARTADO : null)
                .stream().map(ReporteAdminDto::de).toList();
    }

    @Transactional(readOnly = true)
    public ReporteAdminDto buscarAdmin(Long id) {
        return ReporteAdminDto.de(reportes.buscarComAutor(id).orElseThrow(NaoEncontrado::new));
    }

    /** RN08: ABERTO → RESOLVIDO uma única vez (de novo → 409). */
    @Transactional
    public ReporteAdminDto resolver(Long id, String observacao, Long adminId) {
        var reporte = reportes.buscarComAutor(id).orElseThrow(NaoEncontrado::new);
        reporte.resolver(usuarios.getReferenceById(adminId), observacao, OffsetDateTime.now(relogio));
        reportes.flush();
        log.info("Admin {} resolveu o reporte {}", adminId, id);
        return ReporteAdminDto.de(reporte);
    }

    /** Reporte falso/golpe: ABERTO → DESCARTADO com motivo; a foto é apagada do disco depois do commit. */
    @Transactional
    public ReporteAdminDto descartar(Long id, String motivo, Long adminId) {
        var reporte = reportes.buscarComAutor(id).orElseThrow(NaoEncontrado::new);
        var foto = reporte.descartar(usuarios.getReferenceById(adminId), motivo, OffsetDateTime.now(relogio));
        reportes.flush();
        if (foto != null) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    fotos.apagar(foto);
                }
            });
        }
        log.info("Admin {} descartou o reporte {}", adminId, id);
        return ReporteAdminDto.de(reporte);
    }

    // ---------- regras ----------

    private Reporte acessivel(Long id, Long usuarioId, boolean admin) {
        var reporte = admin ? reportes.findById(id) : reportes.findByIdAndAutorId(id, usuarioId);
        return reporte.orElseThrow(NaoEncontrado::new);
    }

    /** RN12: 10 por dia (fuso de Brasília), contados no banco. Retry-After = até a meia-noite. */
    private void conferirLimiteDiario(Long autorId) {
        var agora = OffsetDateTime.now(relogio);
        var hoje = LocalDate.now(relogio);
        if (reportes.countByAutorIdAndCriadoEmGreaterThanEqual(autorId, inicioDo(hoje)) >= LIMITE_POR_DIA) {
            throw new LimiteExcedido("você já enviou 10 reportes hoje. Tente de novo amanhã.",
                    Duration.between(agora, inicioDo(hoje.plusDays(1))));
        }
    }

    private OffsetDateTime inicioDo(LocalDate dia) {
        return dia.atStartOfDay(relogio.getZone()).toOffsetDateTime();
    }

    /** RN04: até 15 km do centro (haversine, a mesma conta de frontend/src/utils/geo.ts). */
    public static boolean dentroDeDiamantina(double lat, double lng) {
        if (!Double.isFinite(lat) || !Double.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            return false;
        }
        double dLat = Math.toRadians(lat - CENTRO_LAT);
        double dLng = Math.toRadians(lng - CENTRO_LNG);
        double s = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(CENTRO_LAT)) * Math.cos(Math.toRadians(lat)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * RAIO_DA_TERRA_METROS * Math.asin(Math.min(1, Math.sqrt(s))) <= RAIO_METROS;
    }

    /** RN05: confere, regrava e guarda a foto; se a transação desfizer, o arquivo é apagado. */
    private String gravarFoto(MultipartFile foto) {
        if (foto == null || foto.isEmpty()) {
            return null;
        }
        if (foto.getSize() > FOTO_MAXIMA) {
            throw ArquivoInvalido.pesadoDemais(foto.getSize());
        }
        byte[] jpeg;
        try {
            jpeg = processador.processar(foto.getBytes());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        var nome = fotos.salvar(jpeg);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    fotos.apagar(nome);
                }
            }
        });
        return nome;
    }
}
