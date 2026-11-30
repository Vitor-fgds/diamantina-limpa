package br.ufvjm.diamantina.comum;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Todos os erros da API em application/problem+json (RFC 9457), com mensagens em português prontas para a tela.
 * Formato em docs/API.md: { title, status, detail, errors: { campo: mensagem } }.
 */
@RestControllerAdvice
public class TratadorDeErros extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(TratadorDeErros.class);
    static final String CORRIJA = "Corrija os campos marcados.";

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> erros = new LinkedHashMap<>();
        for (FieldError erro : ex.getBindingResult().getFieldErrors()) {
            // "trajeto[3]" ou "bairros[0]" → "trajeto"/"bairros": a chave é o nome do campo no JSON
            erros.putIfAbsent(erro.getField().replaceAll("\\[\\d+].*$", ""), erro.getDefaultMessage());
        }
        return ResponseEntity.unprocessableContent().body(validacao(erros));
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return naoEntendemos();
    }

    /** Falta a parte "dados" do multipart ou um parâmetro veio com valor que não existe (ex.: ?status=XYZ). */
    @Override
    protected ResponseEntity<Object> handleMissingServletRequestPart(
            MissingServletRequestPartException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return naoEntendemos();
    }

    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return naoEntendemos();
    }

    /** Ex.: a parte "dados" enviada sem Content-Type application/json. */
    @Override
    protected ResponseEntity<Object> handleHttpMediaTypeNotSupported(
            HttpMediaTypeNotSupportedException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(problema(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "Formato não aceito", "Não entendemos os dados enviados."));
    }

    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
            MaxUploadSizeExceededException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(problema(HttpStatus.PAYLOAD_TOO_LARGE,
                "Arquivo grande demais", "a foto tem mais de 5 MB. O tamanho máximo é 5 MB."));
    }

    @ExceptionHandler(ErroDeNegocio.class)
    ResponseEntity<ProblemDetail> erroDeNegocio(ErroDeNegocio ex) {
        return ResponseEntity.unprocessableContent().body(validacao(ex.erros()));
    }

    @ExceptionHandler(NaoEncontrado.class)
    ResponseEntity<ProblemDetail> naoEncontrado(NaoEncontrado ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(problema(HttpStatus.NOT_FOUND, "Não encontrado", ex.getMessage()));
    }

    @ExceptionHandler(NaoAutenticado.class)
    ResponseEntity<ProblemDetail> naoAutenticado(NaoAutenticado ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(problema(HttpStatus.UNAUTHORIZED, "Não autenticado", ex.getMessage()));
    }

    @ExceptionHandler(Conflito.class)
    ResponseEntity<ProblemDetail> conflito(Conflito ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problema(HttpStatus.CONFLICT, "Conflito", ex.getMessage()));
    }

    @ExceptionHandler(ArquivoInvalido.class)
    ResponseEntity<ProblemDetail> arquivoInvalido(ArquivoInvalido ex) {
        var titulo = ex.status() == HttpStatus.PAYLOAD_TOO_LARGE ? "Arquivo grande demais" : "Arquivo não aceito";
        return ResponseEntity.status(ex.status()).body(problema(ex.status(), titulo, ex.getMessage()));
    }

    @ExceptionHandler(LimiteExcedido.class)
    ResponseEntity<ProblemDetail> limiteExcedido(LimiteExcedido ex) {
        long segundos = Math.max(1, ex.espera().toSeconds());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(segundos))
                .body(problema(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas", ex.getMessage()));
    }

    @ExceptionHandler(ServicoIndisponivel.class)
    ResponseEntity<ProblemDetail> servicoIndisponivel(ServicoIndisponivel ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(problema(HttpStatus.SERVICE_UNAVAILABLE, "Serviço indisponível", ex.getMessage()));
    }

    /** Qualquer outra falha: registra com um id para achar no log e não mostra detalhes para quem chamou. */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> inesperado(Exception ex) throws Exception {
        if (ex instanceof AccessDeniedException || ex instanceof AuthenticationException) {
            throw ex; // o Spring Security responde 401/403
        }
        var ocorrencia = UUID.randomUUID().toString().substring(0, 8);
        log.error("Erro inesperado [ocorrência {}]", ocorrencia, ex);
        var corpo = problema(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno",
                "Algo deu errado do nosso lado. Tente de novo em instantes.");
        corpo.setProperty("ocorrencia", ocorrencia);
        return ResponseEntity.internalServerError().body(corpo);
    }

    private static ResponseEntity<Object> naoEntendemos() {
        return ResponseEntity.badRequest()
                .body(problema(HttpStatus.BAD_REQUEST, "Requisição inválida", "Não entendemos os dados enviados."));
    }

    private static ProblemDetail validacao(Map<String, String> erros) {
        var corpo = problema(HttpStatus.UNPROCESSABLE_CONTENT, "Dados inválidos", CORRIJA);
        corpo.setProperty("errors", erros);
        return corpo;
    }

    private static ProblemDetail problema(HttpStatus status, String titulo, String detalhe) {
        var corpo = ProblemDetail.forStatusAndDetail(status, detalhe);
        corpo.setTitle(titulo);
        return corpo;
    }
}
