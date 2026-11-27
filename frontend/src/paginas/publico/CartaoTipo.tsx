import { Icone, Ligacao } from '../../design-system';
import type { CartaoTipoModelo } from './modelos';

/** Cartão de um tipo de coleta (o cartão inteiro é o link). `completo`: com pontos, caminhão e "Ver o que vai" (Início). */
export function CartaoTipo({ cartao: c, completo = false }: { cartao: CartaoTipoModelo; completo?: boolean }) {
  return (
    <article className={`cartao cartao--link cartao-tipo tipo-${c.id}`}>
      <span className="quadro-tipo" aria-hidden="true"><Icone nome={c.id} tamanho={32} /></span>
      <h3 className="cartao__titulo"><Ligacao href={c.href}>{c.nome}</Ligacao></h3>
      <p className="apoio">{c.resumo}</p>
      {completo && (
        <>
          <p className="cartao__linha"><Icone nome="local" tamanho={20} /><span>{c.pontos}</span></p>
          <p className="cartao__linha"><Icone nome="caminhao" tamanho={20} /><span>{c.caminhao}</span></p>
          <span className="cartao-tipo__seta" aria-hidden="true">Ver o que vai<Icone nome="seta" tamanho={20} /></span>
        </>
      )}
    </article>
  );
}
