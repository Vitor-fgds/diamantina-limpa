package br.ufvjm.diamantina.coleta;

/** Confere se uma latitude/longitude existe (o CHECK do banco barra o resto com 500). */
final class Coordenadas {

    private Coordenadas() {
    }

    static boolean validas(double lat, double lng) {
        return Double.isFinite(lat) && Double.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    }
}
