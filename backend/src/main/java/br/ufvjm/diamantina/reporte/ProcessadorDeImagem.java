package br.ufvjm.diamantina.reporte;

import br.ufvjm.diamantina.comum.ArquivoInvalido;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import java.awt.Color;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;

/**
 * RN05: confere a foto pelo conteúdo, recusa imagens gigantes antes de decodificar, reduz para 1600 px e regrava
 * em JPEG (sem copiar EXIF/GPS). WebP depende de um leitor ImageIO (TwelveMonkeys, na Fase 5); sem ele → 415.
 */
@Component
public class ProcessadorDeImagem {

    static final int LADO_MAXIMO = 1600;
    static final int LADO_LIMITE = 8000;
    static final long PIXELS_LIMITE = 40_000_000L;
    static final float QUALIDADE = 0.85f;

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    /** Devolve os bytes do JPEG pronto para gravar. */
    public byte[] processar(byte[] original) {
        var formato = formato(original);
        try (var entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
            var leitores = ImageIO.getImageReadersByFormatName(formato);
            if (entrada == null || !leitores.hasNext()) {
                throw ArquivoInvalido.tipoNaoAceito();
            }
            ImageReader leitor = leitores.next();
            try {
                leitor.setInput(entrada, true, true);
                int largura = leitor.getWidth(0);
                int altura = leitor.getHeight(0);
                if (largura > LADO_LIMITE || altura > LADO_LIMITE || (long) largura * altura > PIXELS_LIMITE) {
                    throw ArquivoInvalido.grandeDemais();
                }
                return paraJpeg(reduzir(leitor.read(0)));
            } finally {
                leitor.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof ArquivoInvalido a) {
                throw a;
            }
            throw ArquivoInvalido.tipoNaoAceito();
        }
    }

    static String formato(byte[] b) {
        if (comeca(b, JPEG)) {
            return "jpeg";
        }
        if (comeca(b, PNG)) {
            return "png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        throw ArquivoInvalido.tipoNaoAceito();
    }

    private static boolean comeca(byte[] b, byte[] assinatura) {
        return b.length >= assinatura.length && Arrays.equals(b, 0, assinatura.length, assinatura, 0, assinatura.length);
    }

    /** Desenha numa imagem RGB com fundo branco (PNG transparente não fica preto), no máximo 1600 px no maior lado. */
    private static BufferedImage reduzir(BufferedImage img) {
        double escala = Math.min(1.0, (double) LADO_MAXIMO / Math.max(img.getWidth(), img.getHeight()));
        int w = Math.max(1, (int) Math.round(img.getWidth() * escala));
        int h = Math.max(1, (int) Math.round(img.getHeight() * escala));
        var rgb = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        var g = rgb.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, w, h);
            g.drawImage(img, 0, 0, w, h, null);
        } finally {
            g.dispose();
        }
        return rgb;
    }

    private static byte[] paraJpeg(BufferedImage img) throws IOException {
        var escritor = ImageIO.getImageWritersByFormatName("jpeg").next();
        var saida = new ByteArrayOutputStream();
        try (var destino = ImageIO.createImageOutputStream(saida)) {
            escritor.setOutput(destino);
            var parametros = escritor.getDefaultWriteParam();
            parametros.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            parametros.setCompressionQuality(QUALIDADE);
            escritor.write(null, new IIOImage(img, null, null), parametros); // sem metadados
        } finally {
            escritor.dispose();
        }
        return saida.toByteArray();
    }
}
