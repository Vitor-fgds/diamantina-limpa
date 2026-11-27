import { useParams } from 'react-router';
import { NOME_TIPO, type TipoColeta as Tipo } from '../../design-system';
import PaginaProvisoria from '../PaginaProvisoria';
import NaoEncontrada from './NaoEncontrada';

function ehTipo(v: string | undefined): v is Tipo {
  return v !== undefined && Object.hasOwn(NOME_TIPO, v);
}

export default function TipoColeta() {
  const { tipo } = useParams();
  if (!ehTipo(tipo)) return <NaoEncontrada />;
  return <PaginaProvisoria titulo={`Coleta ${NOME_TIPO[tipo]}`} />;
}
