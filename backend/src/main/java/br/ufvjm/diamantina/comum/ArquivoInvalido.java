package br.ufvjm.diamantina.comum;

import org.springframework.http.HttpStatus;

/** Foto recusada (RN05): 415 pelo conteúdo ou 413 pelo tamanho. */
public class ArquivoInvalido extends RuntimeException {

    private final HttpStatus status;

    private ArquivoInvalido(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public static ArquivoInvalido tipoNaoAceito() {
        return new ArquivoInvalido(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "o arquivo não é JPG, PNG ou WebP. Escolha outra foto.");
    }

    public static ArquivoInvalido grandeDemais() {
        return new ArquivoInvalido(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "a imagem é grande demais.");
    }

    public static ArquivoInvalido pesadoDemais(long bytes) {
        var mb = String.format(java.util.Locale.forLanguageTag("pt-BR"), "%.1f", bytes / 1024.0 / 1024.0);
        return new ArquivoInvalido(HttpStatus.PAYLOAD_TOO_LARGE, "a foto tem " + mb + " MB. O tamanho máximo é 5 MB.");
    }

    public HttpStatus status() {
        return status;
    }
}
