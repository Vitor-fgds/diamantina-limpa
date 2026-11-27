/** Lista de rotas de coleta: editar e excluir (com diálogo). Protótipo: linhas 3306–3342. */
import { useState } from 'react';
import { Carregando, Dialogo, Icone, MensagemErro, Tabela } from '../../design-system';
import { useExcluirRota } from '../../api/admin';
import { useRotas } from '../../api/publico';
import { useAvisos } from '../../avisos/useAvisos';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { plural } from '../../utils/formatar';
import { COLUNAS_ROTAS, linhasRotas } from './modelos';
import { LinkNovo, TopoAdmin } from './partes';
import { focarDepois, NADA_PERDIDO } from './apoio';

export default function Rotas() {
  useTituloPagina('Rotas de coleta');
  const { data: rotas, isPending, isError, refetch } = useRotas();
  const excluir = useExcluirRota();
  const { avisar } = useAvisos();
  const [alvoId, setAlvoId] = useState<number | null>(null);
  const alvo = rotas?.find((r) => r.id === alvoId);

  const confirmar = () => {
    if (alvoId === null) return;
    excluir.mutate(alvoId, {
      onSuccess: () => { focarDepois(); avisar('sucesso', 'rota excluída. Ela some do mapa público.'); },
      onError: (e) => avisar('erro', e.message || 'não foi possível excluir a rota. Tente de novo.'),
    });
    setAlvoId(null);
  };

  return (
    <>
      <TopoAdmin titulo="Rotas de coleta" texto="Os trajetos dos caminhões que aparecem no mapa público.">
        <LinkNovo para="/admin/rotas/nova">Nova rota</LinkNovo>
      </TopoAdmin>
      {isError ? (
        <MensagemErro titulo="Não foi possível carregar as rotas" onTentarDeNovo={() => void refetch()}>{NADA_PERDIDO}</MensagemErro>
      ) : isPending ? (
        <Carregando texto="Carregando as rotas…" cartoes={3} />
      ) : (
        <>
          <p className="apoio" role="status">{plural(rotas.length, 'rota cadastrada', 'rotas cadastradas')}</p>
          {rotas.length === 0 ? (
            <div className="vazio vazio--esquerda">
              <div className="vazio__figura" aria-hidden="true"><Icone nome="rota" tamanho={48} /></div>
              <h2 className="vazio__titulo">Nenhuma rota cadastrada</h2>
              <p className="vazio__texto">Sem rotas, o mapa público não mostra por onde o caminhão passa. Desenhe a primeira no mapa.</p>
              <div className="acoes acoes--bloco"><LinkNovo para="/admin/rotas/nova">Nova rota</LinkNovo></div>
            </div>
          ) : (
            <Tabela legenda="Rotas de coleta" colunas={COLUNAS_ROTAS} linhas={linhasRotas(rotas)}
              onAcao={(acao, id) => { if (acao === 'excluir') setAlvoId(Number(id)); }} />
          )}
        </>
      )}
      <Dialogo
        aberto={alvoId !== null}
        titulo={`Excluir ${alvo?.nome ?? 'esta rota'}?`}
        confirmar="Excluir rota"
        onCancelar={() => setAlvoId(null)}
        onConfirmar={confirmar}
      >
        A rota some do mapa público e das páginas de tipo de coleta. Não dá para desfazer.
      </Dialogo>
    </>
  );
}
