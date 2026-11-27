package br.ufvjm.diamantina.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.time.Duration;

/**
 * Serve o build do React (classpath:/static, que o Dockerfile coloca no JAR) com fallback da SPA: caminho fora de
 * /api e /actuator, sem ponto no último segmento e sem arquivo correspondente → index.html (o React Router resolve).
 * Cache: /assets/** tem nome com hash (um ano, immutable); o resto, inclusive o index.html, revalida sempre.
 * Em dev e nos testes a pasta está vazia: tudo que não é API responde 404, como antes.
 */
@Configuration
public class ConfiguracaoWeb implements WebMvcConfigurer {

    static final String ESTATICOS = "classpath:/static/";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
                .addResourceLocations(ESTATICOS + "assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
        registry.addResourceHandler("/**")
                .addResourceLocations(ESTATICOS)
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new FallbackDaSpa());
    }

    /** Arquivo existente → ele; rota do React → index.html; API, actuator e arquivo inexistente → 404. */
    static final class FallbackDaSpa extends PathResourceResolver {
        @Override
        protected Resource getResource(String caminho, Resource local) throws IOException {
            var arquivo = super.getResource(caminho, local);
            if (arquivo != null) {
                return arquivo;
            }
            return eRotaDaSpa(caminho) ? super.getResource("index.html", local) : null;
        }

        static boolean eRotaDaSpa(String caminho) {
            var ultimo = caminho.substring(caminho.lastIndexOf('/') + 1);
            return !caminho.startsWith("api/") && !caminho.equals("api")
                    && !caminho.startsWith("actuator/") && !caminho.equals("actuator")
                    && !ultimo.contains(".");
        }
    }
}
