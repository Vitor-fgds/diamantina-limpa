/** Criar conta: requisitos da senha ao vivo, erros ao sair do campo e erros do servidor (409/422) nos campos. */
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Aviso, Botao, CampoTexto, Checkbox, RequisitosSenha } from '../../design-system';
import { useTituloPagina } from '../../hooks/useTituloPagina';
import { useAvisos } from '../../avisos/useAvisos';
import { useCadastrar, useSessao } from '../../sessao/useSessao';
import { comVoltar, destinoAoEntrar } from '../../sessao/voltar';
import { ErroApi } from '../../api/cliente';
import { requisitosSenha } from '../../utils/validar';
import { esquemaConta, type DadosConta } from './esquemas';

const CAMPOS = ['nome', 'email', 'senha'] as const;

export default function CriarConta() {
  useTituloPagina('Criar conta');
  const [params] = useSearchParams();
  const voltar = params.get('voltar');
  const navegar = useNavigate();
  const { avisar } = useAvisos();
  const { usuario } = useSessao();
  const cadastrar = useCadastrar();
  const [mostrar, setMostrar] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<DadosConta>({
    resolver: zodResolver(esquemaConta),
    mode: 'onTouched',
    defaultValues: { nome: '', email: '', senha: '', senha2: '' },
  });
  const senha = useWatch({ control, name: 'senha' });

  if (usuario && !cadastrar.isPending && !cadastrar.isSuccess) {
    return <Navigate to={destinoAoEntrar(voltar, usuario.perfil === 'ADMIN')} replace />;
  }

  const enviar = handleSubmit((dados) => {
    setErroGeral(null);
    cadastrar.mutate({ nome: dados.nome.trim(), email: dados.email.trim(), senha: dados.senha }, {
      onSuccess: (u) => {
        void navegar(destinoAoEntrar(voltar, u.perfil === 'ADMIN'), { replace: true });
        avisar('sucesso', 'conta criada. Você já está conectado e pode reportar problemas.');
      },
      onError: (e) => {
        if (!(e instanceof ErroApi)) { setErroGeral('não foi possível criar a conta agora. Tente de novo.'); return; }
        // 409: e-mail em uso. 422: erros por campo. Outros (429, rede): aviso no topo.
        if (e.status === 409) { setError('email', { message: e.detail ?? 'já existe uma conta com este e-mail.' }, { shouldFocus: true }); return; }
        const campos = CAMPOS.filter((c) => e.errors[c]);
        campos.forEach((c, i) => setError(c, { message: e.errors[c] }, { shouldFocus: i === 0 }));
        if (!campos.length) setErroGeral(e.detail ?? 'não foi possível criar a conta agora. Tente de novo.');
      },
    });
  });

  return (
    <div className="conteudo pagina-form">
      <div className="form-estreito">
        <div className="pilha">
          <p className="rotulo">Conta</p>
          <h1 className="titulo-secao" id="titulo-conta">Criar conta</h1>
          <p className="paragrafo">Com a conta você reporta problemas de coleta e acompanha cada um deles.</p>
        </div>
        {erroGeral ? <Aviso estado="erro">{erroGeral}</Aviso> : null}
        <form className="form-caixa" onSubmit={(e) => void enviar(e)} noValidate aria-labelledby="titulo-conta">
          <CampoTexto id="conta-nome" rotulo="Nome" autoComplete="name" erro={errors.nome?.message} {...register('nome')} />
          <CampoTexto id="conta-email" type="email" rotulo="E-mail" autoComplete="email" inputMode="email"
            erro={errors.email?.message} {...register('email')} />
          <CampoTexto id="conta-senha" type={mostrar ? 'text' : 'password'} rotulo="Senha" autoComplete="new-password"
            aria-describedby="requisitos-senha" erro={errors.senha?.message} {...register('senha')} />
          <RequisitosSenha id="requisitos-senha" requisitos={requisitosSenha(senha)} />
          <CampoTexto id="conta-senha2" type={mostrar ? 'text' : 'password'} rotulo="Repita a senha" autoComplete="new-password"
            erro={errors.senha2?.message} {...register('senha2')} />
          <Checkbox id="conta-mostrar" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)}>Mostrar as senhas</Checkbox>
          <Botao type="submit" variante="primario" bloco carregando={cadastrar.isPending}>Criar conta</Botao>
        </form>
        <p className="paragrafo">Já tem conta? <Link to={comVoltar('/entrar', voltar)}>Entrar</Link></p>
      </div>
    </div>
  );
}
