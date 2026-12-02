---
name: mapa-leaflet
description: Como fazer os mapas do Diamantina Limpa com Leaflet e react-leaflet, iguais ao protótipo (pinos do design system, rotas com contorno e traço por tipo, filtros na URL, painel, Perto de mim, mapa pequeno do reporte e editores do administrador). Use em qualquer tela com mapa.
---

# Mapas com Leaflet

Bibliotecas: `leaflet` 1.9 + `react-leaflet` 5 (já instaladas). `import 'leaflet/dist/leaflet.css'` só nos
arquivos de mapa (eles carregam sob demanda). O CSS do protótipo já tem as classes: `.mapa-palco`,
`.mapa-filtros`, `.painel-slot`, `.mapa-area`, `.mapa-leaflet`, `.mapa-tiles`, `.mapa-camada`, `.pino`,
`.voce`, `.rota*`, `.r-<tipo>`, `.mapa-controles`, `.mapa-legenda`, `.mapa-credito`, `.mapa-mini`.
Referência de comportamento: protótipo, linhas 4444–4545 (Leaflet) e 4649–4760 (mapa e Perto de mim).

## Fase 15 (vale mais que o resto desta página)

- Base comum em `src/paginas/mapa/BaseMapa.tsx`: `<BlocosMapa />` (OpenStreetMap padrão, sem filtro cinza: o CARTO
  passou a exigir chave), `<CreditoMapa />`, `OPCOES_MAPA` (zoom inteiro e animado) e `LIMITES_CIDADE`. Não repita `TileLayer`.
- Mapa público: pinos são marcadores do Leaflet (`L.divIcon` com um `div` próprio) e o `MarcadorMapa` entra por
  `createPortal` (`MarcadorPortal` em `MapaLeaflet.tsx`). Nada de redesenhar o React em `move`.
- Posição: `usePosicao` (watchPosition) ao abrir o mapa; distância em todo cartão; "Traçar rota" via
  `GET /api/caminho` (`useCaminho`), linha `.caminho-*` em roxo (`--cor-voce`).
- Layout: `PAINEL_LATERAL` (JS) e a mesma consulta no CSS; no painel ao lado, filtros + lista rolam juntos.

## Configuração do mapa (igual ao protótipo)

```tsx
<MapContainer className="mapa-leaflet" center={[CENTRO.lat, CENTRO.lng]} zoom={15} minZoom={12} maxZoom={19}
  zoomControl={false} attributionControl={false} scrollWheelZoom={false} zoomSnap={0.25} zoomDelta={0.5}>
  <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} className="mapa-tiles" />
  ...
</MapContainer>
```

- `.mapa-tiles` deixa a base em cinza (regra da marca: a base não compete com Reciclável e Vidro).
- Crédito obrigatório do OpenStreetMap no `p.mapa-nota.mapa-credito` (texto do protótipo), não no controle do Leaflet.
- Zoom pelos botões do design system (`Botao variante="icone"`: "Aproximar o mapa", "Afastar o mapa",
  "Ver o mapa inteiro") em `.mapa-controles`, usando `useMap()`.
- `tileerror`: esconda o bloco que falhou (`e.tile.style.visibility = 'hidden'`); pinos e rotas continuam.

## Pinos: botões do design system por cima do mapa

Não use `L.marker` com ícone de imagem. Como no protótipo, os pinos são `<MarcadorMapa>` (botões com
`aria-label`, foco e teclado) numa camada **irmã** do mapa dentro de `.mapa-area` (o CSS já põe
`.mapa-camada` por cima, com `pointer-events: none` e os `.pino` clicáveis):

```tsx
const [mapa, setMapa] = useState<L.Map | null>(null);
// <div className="mapa-area"> <MapContainer ref={setMapa} ...>…</MapContainer> <CamadaPinos mapa={mapa} …/> … </div>

function CamadaPinos({ mapa, pontos, selecionado, onAbrir }: Props) {
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!mapa) return;
    mapa.on('move zoom resize', redesenhar);
    return () => { mapa.off('move zoom resize', redesenhar); };
  }, [mapa]);
  if (!mapa) return null;
  return (
    <div className="mapa-camada" role="group" aria-label="Pontos no mapa">
      {pontos.map((p) => {
        const { x, y } = mapa.latLngToContainerPoint([p.lat, p.lng]);
        return (
          <div key={p.id} className="pino" style={{ left: x, top: y, zIndex: p.id === selecionado ? 3 : 2 }}>
            <MarcadorMapa tipo={p.tipos[0]} extras={p.tipos.length - 1} nome={p.nome}
              inativo={!p.ativo} selecionado={p.id === selecionado} onClick={() => onAbrir(p.id)} />
          </div>
        );
      })}
    </div>
  );
}
```
- Pino de ponto com vários tipos: ícone do primeiro tipo **entre os filtros marcados** e `extras` com o resto.
- Pinos fora da área visível: não desenhe (confira `mapa.getBounds().pad(0.2).contains(...)`).
- "Você está aqui": `span.voce` na mesma camada.

## Rotas: três linhas por rota

```tsx
const opc = (c: string) => ({ className: c, interactive: false });   // a cor e o traço vêm do CSS
<Polyline positions={r.trajeto} pathOptions={opc(`rota rota-casca${mod}`)} />
<Polyline positions={r.trajeto} pathOptions={opc(`rota rota-tinta r-${r.tipo}${mod}`)} />
<Polyline positions={r.trajeto} pathOptions={opc(`rota rota-cor r-${r.tipo}${mod}`)} />
```
`mod` = `' rota--sel'` na rota escolhida e `' rota--fundo'` nas outras (vazio se nenhuma escolhida). Desenhe a
selecionada por último. Início da rota: `span.rota-inicio` com o caminhão, no primeiro ponto do trajeto.

## Enquadrar e redimensionar

- Ao mudar filtros ou seleção: `mapa.fitBounds(limites, { paddingTopLeft, paddingBottomRight, maxZoom: 18 })`.
  Folga: no computador, a largura do painel lateral à esquerda; no celular, a altura do painel inferior embaixo.
  Um ponto só: caixa mínima de ~700 m em volta, como no protótipo.
- `ResizeObserver` em `.mapa-area` → `mapa.invalidateSize()` (o painel inferior muda a altura do mapa).

## Estado na URL e painel

- `/mapa?modo=pontos|rotas&tipos=comum,vidro&ponto=3&rota=2&perto=1`. Funções puras `lerFiltros(params)` e
  `escreverFiltros(estado)` com testes. Nenhum tipo marcado → chips com erro e "Erro: escolha pelo menos um tipo."
- `PainelMapa` com lista (pontos ou rotas), detalhe do ponto e detalhe da rota (HTML do protótipo 2544–2680).
  A lista é o equivalente acessível do mapa: sempre presente, na mesma ordem.
- "Como chegar": `linkComoChegar(ponto)` de `src/utils/geo.ts`, em nova aba. "Reportar problema aqui":
  `/reportar?lat=&lng=` (o formulário já começa com o local).

## Perto de mim

`navigator.geolocation.getCurrentPosition(ok, erro, { timeout: 10000, maximumAge: 60000 })`. Estados e textos
do protótipo (linhas 2559–2581): pedindo permissão · negada (aviso + "Tentar de novo" + "Ver todos os
pontos") · longe de Diamantina (`!emDiamantina(pos)` → usa `LOCAL_EXEMPLO` e avisa) · sem resultado · ok
(`pontosMaisPerto`, 3 pontos com `formatarDistancia`). A posição não sai do aparelho.

## Mapa pequeno do reporte (cidadão)

`.mapa-mini` com o mesmo `MapContainer` (zoom 17). `PinReporte` na camada de pinos:
- arrastar com ponteiro (`pointerdown/move/up` → `mapa.containerPointToLatLng`), tocar no mapa move o pino;
- teclado: setas movem ~10 m (protótipo 5029), com `aria-label` dizendo o bairro mais próximo
  (`bairroMaisProximo`) e anúncio em `.local-texto` (`aria-live`);
- "Usar minha localização" com os estados do protótipo (2942–2956). Local fora de Diamantina não envia.

## Editores do administrador

- **Ponto**: clique no mapa posiciona o `MarcadorMapa` (arrastável como acima); campo de erro `ponto-mapa`.
- **Rota**: cada clique acrescenta `[lat, lng]` ao trajeto; "Desfazer último ponto" e "Limpar trajeto"; linha ao
  vivo com as três camadas do tipo escolhido; numere os vértices para o leitor de tela na lista abaixo do mapa.
- Os dois mapas aceitam teclado: Enter no mapa focado adiciona/posiciona no centro.

## Segurança e privacidade

- CSP do backend libera `img-src https://tile.openstreetmap.org` (já na skill `spring-api-padroes`).
- Respeite a política de uso dos blocos do OpenStreetMap: crédito visível, sem baixar blocos em lote.
