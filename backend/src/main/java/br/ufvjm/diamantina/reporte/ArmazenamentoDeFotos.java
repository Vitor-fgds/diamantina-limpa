package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.config.PropriedadesDl;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.regex.Pattern;

/** Fotos dos reportes em UPLOAD_DIR/reportes/<uuid>.jpg. O banco guarda só o nome do arquivo. */
@Component
public class ArmazenamentoDeFotos {

    private static final Logger log = LoggerFactory.getLogger(ArmazenamentoDeFotos.class);
    private static final Pattern NOME = Pattern.compile("^[0-9a-f-]{36}\\.jpg$");

    private final Path pasta;

    public ArmazenamentoDeFotos(PropriedadesDl props) {
        this.pasta = Path.of(props.uploadDir()).toAbsolutePath().normalize().resolve("reportes");
    }

    /** Grava o JPEG já processado e devolve o nome gerado. */
    public String salvar(byte[] jpeg) {
        var nome = UUID.randomUUID() + ".jpg";
        try {
            Files.createDirectories(pasta);
            Files.write(caminho(nome), jpeg);
            return nome;
        } catch (IOException e) {
            throw new UncheckedIOException("não foi possível gravar a foto", e);
        }
    }

    /** Grava o JPEG com um nome que já está no banco (o seed recria fotos apagadas). */
    public void salvarComo(String nome, byte[] jpeg) {
        try {
            Files.createDirectories(pasta);
            Files.write(caminho(nome), jpeg);
        } catch (IOException e) {
            throw new UncheckedIOException("não foi possível gravar a foto", e);
        }
    }

    public boolean existe(String nome) {
        return Files.isRegularFile(caminho(nome));
    }

    /** Usado quando o banco falha depois de gravar o arquivo. */
    public void apagar(String nome) {
        try {
            Files.deleteIfExists(caminho(nome));
        } catch (IOException | IllegalArgumentException e) {
            log.warn("Não foi possível apagar a foto {}", nome);
        }
    }

    /** Caminho conferido: nome no formato gerado e dentro de UPLOAD_DIR/reportes. */
    public Path caminho(String nome) {
        if (nome == null || !NOME.matcher(nome).matches()) {
            throw new IllegalArgumentException("nome de foto inválido");
        }
        var caminho = pasta.resolve(nome).normalize();
        if (!caminho.startsWith(pasta)) {
            throw new IllegalArgumentException("nome de foto inválido");
        }
        return caminho;
    }
}
