package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.comum.ArquivoInvalido;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProcessadorDeImagemTests {

    final ProcessadorDeImagem processador = new ProcessadorDeImagem();

    @Test
    void pngGrandeViraJpegDe1600px() throws IOException {
        var saida = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(3200, 1000, BufferedImage.TYPE_INT_ARGB), "png", saida);

        var jpeg = processador.processar(saida.toByteArray());

        assertThat(ProcessadorDeImagem.formato(jpeg)).isEqualTo("jpeg");
        var lida = ImageIO.read(new ByteArrayInputStream(jpeg));
        assertThat(lida.getWidth()).isEqualTo(1600);
        assertThat(lida.getHeight()).isEqualTo(500);
    }

    @Test
    void conteudoQueNaoEImagemDa415() {
        var falso = "<?php echo 1; ?>".getBytes(StandardCharsets.UTF_8);
        assertThatThrownBy(() -> processador.processar(falso))
                .isInstanceOfSatisfying(ArquivoInvalido.class,
                        e -> assertThat(e.status()).isEqualTo(HttpStatus.UNSUPPORTED_MEDIA_TYPE));
    }
}
