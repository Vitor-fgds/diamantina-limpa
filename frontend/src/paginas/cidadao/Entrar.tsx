/** Entrar: uma só entrada para cidadãos e administradores. Avisos de ?expirou=1, ?saiu=1 e do motivo do voltar. */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Aviso, Botao, CampoTexto, Checkbox } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { useEntrar, useSessao } from '../../sessao/useSessao';
import { comVoltar, destinoAoEntrar, motivoDoVoltar } from '../../sessao/voltar';
import { ErroApi } from '../../api/cliente';
import { esquemaEntrar, type DadosEntrar } from './esquemas';

export default function Entrar() {
  useTituloPagina('Entrar');
  const [params] = useSearchParams();
  const voltar = params.get('voltar');
  const saiu = params.get('saiu') === '1';
  const expirou = params.get('expirou') === '1';
  const navegar = useNavigate();
  const { usuario } = useSessao();
  const entrar = useEntrar();
  const [mostrar, setMostrar] = useState(false);
  const [erroServidor, setErroServidor] = useState<string | null>(null);

  const { register, handleSubmit, resetField, formState: { errors } } = useForm<DadosEntrar>({
    resolver: zodResolver(esquemaEntrar),
    defaultValues: { email: '', senha: '' },
  });

  // Já conectado: não há o que fazer aqui. (Ao sair ou expirar, a sessão ainda existe por um instante: espere.)
  if (usuario && !saiu && !expirou && !entrar.isPending) {
    return <Navigate to={destinoAoEntrar(voltar, usuario.perfil === 'ADMIN')} replace />;
  }

  const enviar = handleSubmit((dados) => {
    setErroServidor(null);
    entrar.mutate({ email: dados.email.trim(), senha: dados.senha }, {
      onSuccess: (u) => { void navegar(destinoAoEntrar(voltar, u.perfil === 'ADMIN'), { replace: true }); },
      onError: (e) => {
        resetField('senha');
        setErroServidor(e instanceof ErroApi && e.status === 401 ? 'E-mail ou senha incorretos.'
          : e instanceof ErroApi && e.detail ? e.detail : 'não foi possível entrar agora. Tente de novo.');
      },
    });
  });
  const limparErro = { onChange: () => setErroServidor(null) };

  const motivo = saiu ? 'você saiu da conta.' : expirou ? 'sua sessão expirou. Entre de novo para continuar.' : motivoDoVoltar(voltar);

  return (
    <div className="conteudo pagina-form">
      <div className="form-estreito">
        <div className="pilha">
          <p className="rotulo">Conta</p>
          <h1 className="titulo-secao" id="titulo-entrar">Entrar</h1>
          <p className="paragrafo">Uma só entrada para cidadãos e para a equipe da prefeitura.</p>
        </div>
        {motivo ? <Aviso estado={expirou ? 'aviso' : 'info'}>{motivo}</Aviso> : null}
        {erroServidor ? <Aviso estado="erro">{erroServidor}</Aviso> : null}
        <form className="form-caixa" onSubmit={(e) => void enviar(e)} noValidate aria-labelledby="titulo-entrar">
          <CampoTexto id="entrar-email" type="email" rotulo="E-mail" autoComplete="email" inputMode="email"
            erro={errors.email?.message} {...register('email', limparErro)} />
          <CampoTexto id="entrar-senha" type={mostrar ? 'text' : 'password'} rotulo="Senha" autoComplete="current-password"
            erro={errors.senha?.message} {...register('senha', limparErro)} />
          <Checkbox id="entrar-mostrar" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)}>Mostrar a senha</Checkbox>
          <Botao type="submit" variante="primario" bloco carregando={entrar.isPending}>Entrar</Botao>
        </form>
        <p className="paragrafo">Ainda não tem conta? <Link to={comVoltar('/criar-conta', voltar)}>Criar conta</Link></p>
      </div>
    </div>
  );
}
