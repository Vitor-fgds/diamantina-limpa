package br.ufvjm.diamantina.coleta;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Grava o enum como o id da tabela tipo_coleta ("comum", "reciclavel"...). */
@Converter(autoApply = true)
public class TipoColetaConverter implements AttributeConverter<TipoColeta, String> {

    @Override
    public String convertToDatabaseColumn(TipoColeta tipo) {
        return tipo == null ? null : tipo.codigo();
    }

    @Override
    public TipoColeta convertToEntityAttribute(String codigo) {
        return codigo == null ? null : TipoColeta.deCodigo(codigo);
    }
}
