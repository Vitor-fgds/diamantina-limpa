/** Pede a posição ao navegador e diz POR QUE falhou (antes, toda falha parecia "sem permissão"). */
import type { Coordenada } from './geo';

export type FalhaLocalizacao = 'negada' | 'indisponivel' | 'tempo' | 'inseguro' | 'sem-suporte';
export type ResultadoLocalizacao = { ok: true; posicao: Coordenada } | { ok: false; falha: FalhaLocalizacao };

/** Mensagem de cada falha (começa em minúscula: vai depois do rótulo do Aviso). */
export const MENSAGEM_FALHA: Record<FalhaLocalizacao, string> = {
  negada: 'o navegador está bloqueando a sua localização. Libere a localização para este site (no cadeado ao lado do endereço) e toque em “Tentar de novo”.',
  indisponivel: 'o aparelho não conseguiu descobrir onde você está. Ligue o GPS (ou a localização do sistema) e toque em “Tentar de novo”.',
  tempo: 'a localização demorou demais para chegar. Confira se o GPS está ligado e toque em “Tentar de novo”.',
  inseguro: 'a localização só funciona com o site aberto em https://. Abra o endereço com https e tente de novo.',
  'sem-suporte': 'este navegador não informa a localização.',
};

function tentar(opcoes: PositionOptions): Promise<ResultadoLocalizacao> {
  return new Promise((resolver) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolver({ ok: true, posicao: { lat: pos.coords.latitude, lng: pos.coords.longitude } }),
      (erro) => {
        const falha: FalhaLocalizacao = erro.code === erro.PERMISSION_DENIED ? 'negada'
          : erro.code === erro.TIMEOUT ? 'tempo' : 'indisponivel';
        resolver({ ok: false, falha });
      },
      opcoes,
    );
  });
}

/**
 * Primeiro tenta com precisão alta (GPS); se o aparelho não responder ou não tiver GPS,
 * tenta de novo com a localização aproximada (rede/Wi-Fi), que costuma funcionar no computador.
 */
export async function pedirLocalizacao(): Promise<ResultadoLocalizacao> {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return { ok: false, falha: 'inseguro' };
  if (!('geolocation' in navigator)) return { ok: false, falha: 'sem-suporte' };
  const primeira = await tentar({ enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  if (primeira.ok || primeira.falha === 'negada') return primeira;
  return tentar({ enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 });
}
