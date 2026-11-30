import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cx, limparId } from './tipos';
import { Icone } from './Icone';
import { Ligacao } from './Ligacao';

export interface LinkNavegacao {
  rotulo: string;
  href: string;
  /** Página atual (aria-current="page"). */
  atual?: boolean;
}

export interface UsuarioConta {
  nome: string;
  /** Links do menu da conta, ex.: [{ rotulo: 'Meus reportes', href: '/meus-reportes' }]. */
  itens: ReadonlyArray<{ rotulo: string; href: string }>;
  aoSair: () => void;
}

/** Menu da pessoa conectada, no cabeçalho. Fecha com Esc e com clique fora. */
export function MenuConta({ usuario }: { usuario: UsuarioConta }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const id = `conta-${limparId(useId())}`;

  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  return (
    // Esc fecha o menu: o teclado chega aqui a partir do botão e dos links de dentro.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="menu-conta" ref={raiz} onKeyDown={(e) => { if (e.key === 'Escape') setAberto(false); }}>
      <button
        type="button"
        className="botao botao--secundario menu-conta__botao"
        aria-expanded={aberto}
        aria-controls={id}
        aria-label={`${usuario.nome}, menu da conta`}
        onClick={() => setAberto(!aberto)}
      >
        <Icone nome="usuario" />
        <span className="menu-conta__nome">{usuario.nome}</span>
        <Icone nome="chevron" />
      </button>
      {aberto ? (
        // O clique sobe dos links e do botão Sair (que já respondem ao teclado) e só fecha o menu.
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <ul className="menu-conta__lista" id={id} onClick={() => setAberto(false)}>
          <li className="menu-conta__cabeca">
            <span className="menu-conta__rotulo">Conectado como</span>
            <strong>{usuario.nome}</strong>
          </li>
          {usuario.itens.map((i) => (
            <li key={i.href}><Ligacao className="menu-conta__item" href={i.href}>{i.rotulo}</Ligacao></li>
          ))}
          <li>
            <button type="button" className="menu-conta__item menu-conta__sair" onClick={usuario.aoSair}>
              <Icone nome="sair" />Sair
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}

export interface CabecalhoProps {
  /** Caminho do logo-horizontal.svg. */
  logoSrc: string;
  links: ReadonlyArray<LinkNavegacao>;
  hrefInicio?: string;
  /** Área da conta: visitante vê "Entrar" (hrefEntrar); conectado vê o MenuConta (usuario). */
  conta?: { usuario?: UsuarioConta; hrefEntrar?: string };
}

/** Cabeçalho com logotipo, links e conta; abaixo de 760 px de largura os links viram o botão "Menu". */
export function Cabecalho({ logoSrc, links, hrefInicio = '/', conta }: CabecalhoProps) {
  const [aberto, setAberto] = useState(false);
  const idMenu = `menu-${limparId(useId())}`;
  const botaoMenu = useRef<HTMLButtonElement>(null);
  // O menu aberto fica por cima da página: Esc fecha e devolve o foco ao botão "Menu".
  useEffect(() => {
    if (!aberto) return undefined;
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') { setAberto(false); botaoMenu.current?.focus(); }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto]);
  return (
    <header className={cx('cabecalho', aberto && 'cabecalho--aberto')}>
      <div className="cabecalho__barra">
        <Ligacao className="cabecalho__marca" href={hrefInicio}>
          <img src={logoSrc} alt="Diamantina Limpa, página inicial" />
        </Ligacao>
        <button
          ref={botaoMenu}
          type="button"
          className="botao botao--secundario cabecalho__menu"
          aria-expanded={aberto}
          aria-controls={idMenu}
          onClick={() => setAberto(!aberto)}
        >
          <Icone nome={aberto ? 'fechar' : 'menu'} />
          <span className="cabecalho__menu-rotulo">{aberto ? 'Fechar' : 'Menu'}</span>
        </button>
        <nav className="cabecalho__nav" id={idMenu} aria-label="Principal">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Ligacao href={l.href} aria-current={l.atual ? 'page' : undefined} onClick={() => setAberto(false)}>{l.rotulo}</Ligacao>
              </li>
            ))}
          </ul>
        </nav>
        {conta ? (
          <div className="cabecalho__conta">
            {conta.usuario ? <MenuConta usuario={conta.usuario} />
              : conta.hrefEntrar ? (
                <Ligacao className="botao botao--secundario cabecalho__entrar" href={conta.hrefEntrar}>
                  <Icone nome="usuario" />Entrar
                </Ligacao>
              ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}

export interface RodapeProps {
  /** Caminho do logo-horizontal-negativo.svg. */
  logoSrc: string;
  links?: ReadonlyArray<LinkNavegacao>;
  hrefInicio?: string;
  /** Frase abaixo do logotipo. */
  descricao?: ReactNode;
}

/** Faixa Tinta no fim de toda página, com a assinatura obrigatória do projeto. Não altere o texto. */
export function Rodape({
  logoSrc, links = [], hrefInicio = '/',
  descricao = 'Coleta de lixo em Diamantina (MG): tipos, pontos, rotas e reportes da comunidade.',
}: RodapeProps) {
  return (
    <footer className="rodape">
      <div className="rodape__grade">
        <div>
          <Ligacao className="rodape__marca" href={hrefInicio} style={{ display: 'inline-flex' }}>
            <img src={logoSrc} alt="Diamantina Limpa, página inicial" />
          </Ligacao>
          <p className="rodape__texto">{descricao}</p>
        </div>
        {links.length ? (
          <nav aria-label="Links do rodapé">
            <ul className="rodape__links">
              {links.map((l) => <li key={l.href}><Ligacao href={l.href}>{l.rotulo}</Ligacao></li>)}
            </ul>
          </nav>
        ) : null}
      </div>
      <div className="rodape__assinatura">
        <p style={{ margin: 0 }}>Projeto Diamantina Inteligente · Engenharia de Software · UFVJM</p>
      </div>
    </footer>
  );
}
