-- =====================================================================
-- Diamantina Limpa · dados de referência (tipos de coleta e itens do "Onde descarto isso?")
-- Vira backend/src/main/resources/db/migration/V2__dados_referencia.sql (Fase 1).
-- Gerado a partir do objeto DADOS do protótipo (docs/prototipo/index.html).
-- =====================================================================

INSERT INTO tipo_coleta (id, nome, resumo, ordem) VALUES
  ('comum', 'Comum', 'Resto de comida, papel sujo e tudo o que não dá para reciclar.', 1),
  ('reciclavel', 'Reciclável', 'Papel, papelão, plástico e metal limpos e secos.', 2),
  ('vidro', 'Vidro', 'Garrafas, potes e frascos de vidro, vazios e sem tampa.', 3),
  ('eletronico', 'Eletrônico', 'Pilhas, baterias, lâmpadas, cabos e aparelhos que vão na tomada.', 4);

INSERT INTO item_descarte (id, nome, sinonimos, tipo_id, dica, destaque) VALUES
  (1, 'Pilha', ARRAY['pilha AA', 'pilha palito', 'bateria pequena']::text[], 'eletronico', 'Não jogue no lixo comum. Leve a um ponto de eletrônicos.', true),
  (2, 'Bateria de celular', ARRAY['bateria', 'bateria de notebook', 'power bank']::text[], 'eletronico', 'Nunca fure nem amasse. Leve a um ponto de eletrônicos dentro de um saquinho.', false),
  (3, 'Celular velho', ARRAY['celular', 'smartphone', 'telefone']::text[], 'eletronico', 'Apague seus dados e tire o chip. Leve inteiro a um ponto de eletrônicos.', false),
  (4, 'Carregador e cabos', ARRAY['carregador', 'cabo USB', 'fio', 'fone de ouvido']::text[], 'eletronico', 'Enrole os fios e leve a um ponto de eletrônicos.', false),
  (5, 'Lâmpada fluorescente', ARRAY['lâmpada', 'lâmpada econômica', 'lâmpada de LED']::text[], 'eletronico', 'Não quebre: ela tem mercúrio. Embrulhe em jornal ou na caixa e leve a um ponto de eletrônicos.', true),
  (6, 'Controle remoto', ARRAY['controle', 'controle da TV']::text[], 'eletronico', 'Tire as pilhas e leve tudo a um ponto de eletrônicos.', false),
  (7, 'Computador ou notebook', ARRAY['notebook', 'computador', 'teclado', 'mouse']::text[], 'eletronico', 'Apague seus arquivos e leve a um ponto de eletrônicos. Aparelho grande: ligue antes para o ponto.', false),
  (8, 'Garrafa de vidro', ARRAY['garrafa', 'garrafa de cerveja', 'garrafa de vinho', 'long neck']::text[], 'vidro', 'Esvazie, tire a tampa e leve ao contêiner de vidro. Não precisa tirar o rótulo.', false),
  (9, 'Pote de vidro', ARRAY['pote', 'vidro de conserva', 'pote de geleia']::text[], 'vidro', 'Lave rápido para tirar o resto de comida. A tampa de metal vai no reciclável.', false),
  (10, 'Frasco de vidro', ARRAY['frasco de perfume', 'vidro de remédio', 'perfume']::text[], 'vidro', 'Esvazie e leve ao contêiner de vidro. A válvula de plástico vai no reciclável.', false),
  (11, 'Copo de vidro quebrado', ARRAY['copo quebrado', 'caco de vidro', 'vidro quebrado', 'vidro de janela']::text[], 'comum', 'Copo e vidro de janela não reciclam com as garrafas. Embrulhe os cacos em jornal, escreva “cuidado” e ponha no lixo comum.', true),
  (12, 'Espelho', ARRAY['espelho quebrado']::text[], 'comum', 'Espelho não vai no vidro. Embrulhe em jornal ou papelão, escreva “cuidado” e ponha no lixo comum.', false),
  (13, 'Garrafa PET', ARRAY['PET', 'garrafa de refrigerante', 'garrafa plástica', 'garrafa de água']::text[], 'reciclavel', 'Esvazie, amasse e feche com a tampa. Vai no reciclável.', true),
  (14, 'Lata de alumínio', ARRAY['lata', 'latinha', 'lata de refrigerante', 'lata de cerveja']::text[], 'reciclavel', 'Esvazie e amasse. Vai no reciclável.', false),
  (15, 'Papelão', ARRAY['caixa de papelão', 'caixa']::text[], 'reciclavel', 'Desmonte a caixa e dobre. Se estiver molhado ou engordurado, vai no comum.', false),
  (16, 'Jornal e revista', ARRAY['jornal', 'revista', 'papel', 'folha de caderno']::text[], 'reciclavel', 'Mantenha seco e junte num pacote. Vai no reciclável.', false),
  (17, 'Caixa de leite', ARRAY['embalagem longa vida', 'caixinha de suco', 'tetra pak']::text[], 'reciclavel', 'Abra, enxágue e amasse. Vai no reciclável.', true),
  (18, 'Sacola plástica', ARRAY['sacola', 'saco plástico', 'sacolinha de mercado']::text[], 'reciclavel', 'Junte várias numa só e ponha no reciclável.', false),
  (19, 'Isopor', ARRAY['bandeja de isopor', 'isopor limpo']::text[], 'reciclavel', 'Só isopor limpo vai no reciclável. Bandeja com resto de carne vai no comum.', false),
  (20, 'Tampa de metal', ARRAY['tampinha', 'tampa de pote', 'tampa de garrafa']::text[], 'reciclavel', 'Junte as tampinhas num pote e ponha no reciclável.', false),
  (21, 'Caixa de pizza', ARRAY['caixa de pizza suja', 'pizza']::text[], 'comum', 'A parte suja de gordura vai no lixo comum. A tampa limpa pode ir no reciclável.', true),
  (22, 'Resto de comida', ARRAY['casca de fruta', 'comida', 'borra de café', 'casca de ovo']::text[], 'comum', 'Vai no lixo comum, em saco bem fechado. Se você tem horta, dá para fazer adubo.', false),
  (23, 'Papel higiênico usado', ARRAY['papel higiênico', 'guardanapo usado', 'lenço de papel']::text[], 'comum', 'Papel sujo não recicla. Vai no lixo comum.', false),
  (24, 'Fralda descartável', ARRAY['fralda', 'absorvente']::text[], 'comum', 'Enrole bem fechada e ponha no lixo comum.', false),
  (25, 'Bituca de cigarro', ARRAY['bituca', 'cigarro', 'ponta de cigarro']::text[], 'comum', 'Apague bem e ponha no lixo comum. Nunca jogue na rua ou no bueiro.', false),
  (26, 'Esponja de cozinha', ARRAY['esponja', 'palha de aço']::text[], 'comum', 'Vai no lixo comum.', false);

SELECT setval(pg_get_serial_sequence('item_descarte', 'id'), (SELECT max(id) FROM item_descarte));
