/** Lista de pontos de coleta: busca e filtros na URL, inativar (com diálogo), reativar e excluir de vez (com diálogo). Protótipo: linhas 3166–3207. */
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Alternancia, Botao, CampoTexto, Carregando, Dialogo, Icone, MensagemErro, Select, Tabela, TIPOS_COLETA } from '../../design-system';
import { useExcluirPonto, useSituacaoPonto } from '../../api/admin';
import { usePontos } from '../../api/publico';
import { useAvisos } from '../../avisos/useAvisos';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { plural } from '../../utils/formatar';
import { COLUNAS_PONTOS, escreverFiltrosPontos, filtrarPontos, lerFiltrosPontos, linhasPontos, type FiltrosPontos, type Situacao } from './modelos';
import { LinkNovo, TopoAdmin } from './partes';
import { focarDepois, NADA_PERDIDO } from './apoio';

const OPCOES_SITUACAO: ReadonlyArray<{ valor: Situacao; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' }, { valor: 'ativo', rotulo: 'Ativos' }, { valor: 'inativo', rotulo: 'Inativos' },
];
const OPCOES_TIPO = TIPOS_COLETA.map((t) => ({ valor: t.tipo, rotulo: t.nome }));

export default function Pontos() {
  useTituloPagina('Pontos de coleta');
  const [params, setParams] = useSearchParams();
  const filtros = lerFiltrosPontos(params);
  const mudar = (p: Partial<FiltrosPontos>, substituir = false) => setParams(escreverFiltrosPontos({ ...filtros, ...p }), { replace: substituir });

  const { data: pontos, isPending, isError, refetch } = usePontos();
  const situacao = useSituacaoPonto();
  const { avisar } = useAvisos();
  const [inativar, setInativar] = useState<number | null>(null);
  const [apagar, setApagar] = useState<number | null>(null);
  const exclusao = useExcluirPonto();
  const alvoExcluir = pontos?.find((p) => p.id === apagar);

  const lista = pontos ? filtrarPontos(pontos, filtros) : [];
  const filtrado = !!(filtros.busca || filtros.tipo || filtros.sit !== 'todos');
  const alvo = pontos?.find((p) => p.id === inativar);

  const mudarSituacao = (id: number, ativo: boolean) => {
    const nome = pontos?.find((p) => p.id === id)?.nome ?? '';
    situacao.mutate({ id, ativo }, {
      onSuccess: () => {
        // O botão trocou (Inativar ↔ Reativar): o foco vai para o novo botão da mesma linha.
        focarDepois(`${ativo ? 'Inativar' : 'Reativar'} ${nome}`);
        avisar('sucesso', ativo
          ? 'ponto reativado. Ele volta a ser ativo no mapa público.'
          : 'ponto inativado. Ele continua cadastrado e pode ser reativado quando precisar.');
      },
      onError: (e) => avisar('erro', e.message || 'não foi possível mudar a situação do ponto. Tente de novo.'),
    });
  };

  const excluir = () => {
    if (apagar === null || exclusao.isPending) return;
    const nome = alvoExcluir?.nome ?? 'o ponto';
    exclusao.mutate(apagar, {
      onSuccess: () => { setApagar(null); avisar('sucesso', `${nome} foi excluído de vez, com os horários.`); },
      onError: (e) => { setApagar(null); avisar('erro', e.message || 'não foi possível excluir o ponto. Tente de novo.'); },
    });
  };

  return (
    <>
      <TopoAdmin titulo="Pontos de coleta" texto="Inativar tira o ponto do uso e pode ser desfeito. Excluir apaga de vez.">
        <LinkNovo para="/admin/pontos/novo">Novo ponto</LinkNovo>
      </TopoAdmin>
      <div className="filtros-admin" role="search" aria-label="Filtrar pontos de coleta">
        <div className="filtros-admin__busca">
          <CampoTexto id="pontos-busca" rotulo="Buscar por nome ou rua" busca type="search" enterKeyHint="search" placeholder="Ex.: Rio Grande" autoComplete="off"
            value={filtros.busca} onChange={(e) => mudar({ busca: e.target.value }, true)} />
        </div>
        <div className="filtros-admin__campo">
          <Select id="pontos-tipo" rotulo="Tipo de coleta" placeholder="Todos os tipos" opcoes={OPCOES_TIPO}
            value={filtros.tipo} onChange={(e) => mudar({ tipo: e.target.value as FiltrosPontos['tipo'] })} />
        </div>
        <div className="filtros-admin__campo">
          <Alternancia rotulo="Situação" rotuloVisivel opcoes={OPCOES_SITUACAO} valor={filtros.sit} onMudar={(sit) => mudar({ sit })} />
        </div>
      </div>

      {isError ? (
        <MensagemErro titulo="Não foi possível carregar os pontos" onTentarDeNovo={() => void refetch()}>{NADA_PERDIDO}</MensagemErro>
      ) : isPending ? (
        <Carregando texto="Carregando os pontos…" cartoes={3} />
      ) : (
        <>
          <p className="apoio" role="status">{plural(lista.length, 'ponto', 'pontos')}{filtrado ? ' com estes filtros' : ' cadastrados'}</p>
          {lista.length === 0 ? (
            <div className="vazio vazio--esquerda">
              <div className="vazio__figura" aria-hidden="true"><Icone nome="busca" tamanho={48} /></div>
              <h2 className="vazio__titulo">Nenhum ponto encontrado</h2>
              <p className="vazio__texto">Nenhum ponto combina com a busca e os filtros escolhidos. Tente outro nome ou limpe os filtros.</p>
              <div className="acoes acoes--bloco"><Botao variante="secundario" onClick={() => setParams(new URLSearchParams())}>Limpar filtros</Botao></div>
            </div>
          ) : (
            <Tabela legenda="Pontos de coleta" colunas={COLUNAS_PONTOS} linhas={linhasPontos(lista)}
              onAcao={(acao, id) => {
                if (acao === 'inativar') setInativar(Number(id));
                else if (acao === 'reativar') mudarSituacao(Number(id), true);
                else if (acao === 'excluir') setApagar(Number(id));
              }} />
          )}
        </>
      )}

      <Dialogo
        aberto={inativar !== null}
        titulo={`Inativar ${alvo?.nome ?? 'este ponto'}?`}
        confirmar="Inativar ponto"
        onCancelar={() => setInativar(null)}
        onConfirmar={() => { if (inativar !== null) mudarSituacao(inativar, false); setInativar(null); }}
      >
        O ponto continua cadastrado, mas aparece como inativo no mapa público e deixa de ser sugerido a quem procura onde descartar. Você pode reativar depois. Nada é apagado.
      </Dialogo>

      <Dialogo
        aberto={apagar !== null}
        titulo={`Excluir ${alvoExcluir?.nome ?? 'este ponto'} de vez?`}
        confirmar="Excluir ponto"
        onCancelar={() => setApagar(null)}
        onConfirmar={excluir}
      >
        O ponto e todos os horários dele somem do sistema e do mapa público. Não dá para desfazer. Se ele só vai ficar fora de uso por um tempo, cancele e use “Inativar”.
      </Dialogo>
    </>
  );
}
