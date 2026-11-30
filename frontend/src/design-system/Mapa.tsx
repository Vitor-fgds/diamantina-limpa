import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { cx, NOME_TIPO, TIPOS_COLETA, type NomeIcone, type TipoColeta } from './tipos';
import { Icone } from './Icone';

export interface MarcadorMapaProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  tipo: TipoColeta;
  /** Nome do ponto, usado no aria-label: "Vidro: Contêiner do Largo Dom João". */
  nome: string;
  selecionado?: boolean;
  /** Ponto inativo: cinza claro, contorno tracejado. */
  inativo?: boolean;
  /** Problema aberto no ponto: selo de atenção no canto. */
  problema?: boolean;
  /** Quantos outros tipos o ponto aceita (mostra "+N"). */
  extras?: number;
}

/** Pino quadrado com ponta, na cor e com o ícone do tipo. A ponta (centro de baixo) fica sobre a coordenada. */
export function MarcadorMapa({ tipo, nome, selecionado, inativo, problema, extras, className, ...resto }: MarcadorMapaProps) {
  const rotulo = [
    `${NOME_TIPO[tipo]}: ${nome}`,
    extras ? `e mais ${extras} ${extras === 1 ? 'tipo' : 'tipos'}` : '',
    inativo && 'inativo',
    problema && 'com problema reportado',
    selecionado && 'selecionado',
  ].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      aria-label={rotulo}
      aria-pressed={selecionado}
      {...resto}
      className={cx('marcador', `tipo-${tipo}`, selecionado && 'marcador--selecionado', inativo && 'marcador--inativo', className)}
    >
      <span className="marcador__corpo"><Icone nome={tipo} tamanho={selecionado ? 32 : 24} /></span>
      <span className="marcador__ponta" />
      {problema ? (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute', top: -8, right: -8, display: 'grid', placeItems: 'center', width: 24, height: 24,
            background: 'var(--cor-aviso-fundo)', color: 'var(--cor-aviso)', border: '2px solid var(--cor-aviso)', borderRadius: '50%',
          }}
        >
          <Icone nome="aviso" style={{ width: 14, height: 14 }} />
        </span>
      ) : null}
      {extras ? <span className="marcador__extra" aria-hidden="true">+{extras}</span> : null}
    </button>
  );
}

/** Pontas redondas nos traços de pontos (os mesmos do mapa: tokens --traco-*). */
const REDONDO: Record<TipoColeta, boolean> = { comum: false, reciclavel: false, vidro: true, eletronico: true };

/** Amostra do traço de rota de um tipo, igual à linha do mapa (contorno Tinta + linha da cor, mesmo tracejado). */
export function TracoRota({ tipo }: { tipo: TipoColeta }) {
  const redondo = REDONDO[tipo];
  // Reciclável termina num vão (16 9 16): sem um tiquinho de traço sobrando na ponta.
  const comum = { x1: redondo ? 5 : 2, y1: 7, x2: tipo === 'reciclavel' ? 45 : 54, y2: 7, strokeLinecap: redondo ? ('round' as const) : undefined };
  // var() não vale em atributo de apresentação do SVG: cor e tracejado vão no style.
  const traco = `var(--traco-${tipo})`;
  return (
    <svg className="legenda__traco" viewBox="0 0 56 14" aria-hidden="true">
      <line {...comum} style={{ stroke: 'var(--cor-texto)', strokeDasharray: traco }} strokeWidth={10} />
      <line {...comum} style={{ stroke: `var(--cor-${tipo})`, strokeDasharray: traco }} strokeWidth={7} />
    </svg>
  );
}

export interface LegendaMapaProps {
  /** Começa aberta (computador) ou fechada (celular). */
  aberta?: boolean;
  /** Inclui o item "Você está aqui". Padrão true. */
  voceEstaAqui?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Legenda recolhível: para cada tipo, o pino, o traço da rota e o nome. */
export function LegendaMapa({ aberta = true, voceEstaAqui = true, className, style }: LegendaMapaProps) {
  return (
    <details className={cx('legenda', className)} open={aberta} style={style}>
      <summary>Legenda <Icone nome="chevron" /></summary>
      <ul>
        {TIPOS_COLETA.map(({ tipo, nome }) => (
          <li className={`tipo-${tipo}`} key={tipo}>
            <span className="legenda__pino"><Icone nome={tipo} tamanho={20} /></span>
            <TracoRota tipo={tipo} />
            <span>{nome}</span>
          </li>
        ))}
        {voceEstaAqui ? (
          <li style={{ gridTemplateColumns: '32px 1fr' }}>
            <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 32 }}>
              <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--cor-texto)', outline: '3px solid #ffffff' }} />
            </span>
            <span>Você está aqui</span>
          </li>
        ) : null}
        <li><p className="legenda__nota">Pino: ponto de entrega. Linha: rota do caminhão.</p></li>
      </ul>
    </details>
  );
}

export interface PinReporteProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  arrastando?: boolean;
  icone?: NomeIcone;
}

/** Pino do local de um reporte (megafone). Arrastável na tela "Reportar problema". */
export function PinReporte({ arrastando, icone = 'megafone', className, type = 'button', ...resto }: PinReporteProps) {
  return (
    <button type={type} className={cx('pin-reporte', arrastando && 'pin-reporte--arrastando', className)} {...resto}>
      <span className="pin-reporte__corpo" aria-hidden="true"><Icone nome={icone} /></span>
      <span className="pin-reporte__ponta" aria-hidden="true" />
    </button>
  );
}
