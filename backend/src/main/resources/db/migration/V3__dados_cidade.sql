-- =====================================================================
-- Diamantina Limpa · dados iniciais da cidade (pontos de coleta e rotas)
-- Vira backend/src/main/resources/db/migration/V3__dados_cidade.sql (Fase 1).
-- Dados fictícios e plausíveis (o projeto não teve acesso aos dados da prefeitura).
-- O administrador pode editar tudo pelo painel depois.
-- =====================================================================

INSERT INTO ponto_coleta (id, nome, endereco, bairro, lat, lng, acessibilidade, ativo) VALUES
  (1, 'Ecoponto Mercado Velho', 'Praça Barão de Guaicuí, s/n', 'Centro', -18.24705, -43.60062, 'PLANO', true),
  (2, 'Contêiner do Largo Dom João', 'Largo Dom João, s/n', 'Centro', -18.2443, -43.59895, 'RAMPA', true),
  (3, 'Ponto de eletrônicos da Prefeitura', 'Praça Conselheiro Mota, 11', 'Centro', -18.24994, -43.60253, 'RAMPA', true),
  (4, 'Ecoponto Rio Grande', 'Rua do Rio Grande, 210', 'Rio Grande', -18.25648, -43.60152, 'PLANO', true),
  (5, 'Contêiner da Consolação', 'Rua da Consolação, 95', 'Consolação', -18.24511, -43.60793, 'DECLIVE', true),
  (6, 'UFVJM Campus I · Coleta seletiva', 'Rua da Glória, 187', 'Glória', -18.24861, -43.60467, 'RAMPA', true),
  (7, 'Supermercado do Palha · Pilhas e baterias', 'Rua Direita do Palha, 540', 'Palha', -18.2536, -43.59348, 'PLANO', true),
  (8, 'Contêiner do Bom Jesus', 'Rua do Bonfim, 48', 'Bom Jesus', -18.24145, -43.59536, 'DECLIVE', true),
  (9, 'Ecoponto Cidade Nova', 'Avenida da Saudade, 1200', 'Cidade Nova', -18.2598, -43.60729, 'PLANO', true),
  (10, 'Contêiner do Arraial dos Forros', 'Rua do Arraial, 77', 'Arraial dos Forros', -18.24662, -43.58998, 'DECLIVE', false);

INSERT INTO horario_ponto (ponto_id, tipo_id, dias, inicio, fim) VALUES
  (1, 'reciclavel', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '07:00', '19:00'),
  (1, 'vidro', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '07:00', '19:00'),
  (2, 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM']::text[], '00:00', '23:59'),
  (2, 'vidro', ARRAY['QUA', 'SEX']::text[], '08:00', '17:00'),
  (3, 'eletronico', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX']::text[], '08:00', '17:00'),
  (3, 'reciclavel', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX']::text[], '08:00', '17:00'),
  (4, 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '06:00', '18:00'),
  (4, 'reciclavel', ARRAY['TER', 'QUI', 'SAB']::text[], '08:00', '16:00'),
  (4, 'vidro', ARRAY['TER', 'QUI', 'SAB']::text[], '08:00', '16:00'),
  (5, 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM']::text[], '00:00', '23:59'),
  (5, 'reciclavel', ARRAY['SEG', 'QUA', 'SEX']::text[], '07:30', '12:00'),
  (6, 'reciclavel', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX']::text[], '07:00', '22:00'),
  (6, 'eletronico', ARRAY['SEG', 'QUA']::text[], '09:00', '17:00'),
  (7, 'eletronico', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM']::text[], '08:00', '21:00'),
  (8, 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM']::text[], '00:00', '23:59'),
  (8, 'vidro', ARRAY['SEX']::text[], '13:00', '17:00'),
  (9, 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '07:00', '17:00'),
  (9, 'reciclavel', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '07:00', '17:00'),
  (9, 'vidro', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '07:00', '17:00'),
  (9, 'eletronico', ARRAY['SAB']::text[], '08:00', '12:00'),
  (10, 'reciclavel', ARRAY['TER', 'QUI']::text[], '08:00', '12:00');

INSERT INTO rota (id, nome, tipo_id, dias, inicio, fim, bairros) VALUES
  (1, 'Rota Centro, Rio Grande e Consolação', 'comum', ARRAY['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']::text[], '06:00', '11:00', ARRAY['Centro', 'Consolação', 'Glória', 'Rio Grande']::text[]),
  (2, 'Coleta seletiva Centro, Bela Vista e Palha', 'reciclavel', ARRAY['TER', 'QUI']::text[], '08:00', '12:00', ARRAY['Centro', 'Bela Vista', 'Palha']::text[]),
  (3, 'Rota do vidro Centro e Bom Jesus', 'vidro', ARRAY['SEX']::text[], '13:00', '16:00', ARRAY['Centro', 'Largo Dom João', 'Bom Jesus']::text[]),
  (4, 'Recolhimento de eletrônicos', 'eletronico', ARRAY['SAB']::text[], '09:00', '12:00', ARRAY['Arraial dos Forros', 'Centro', 'Cidade Nova']::text[]);

INSERT INTO rota_trajeto (rota_id, ordem, lat, lng) VALUES
  (1, 0, -18.24344, -43.60844),
  (1, 1, -18.24511, -43.60793),
  (1, 2, -18.24731, -43.60731),
  (1, 3, -18.24678, -43.60515),
  (1, 4, -18.24625, -43.6032),
  (1, 5, -18.2481, -43.60276),
  (1, 6, -18.24705, -43.60062),
  (1, 7, -18.24954, -43.60065),
  (1, 8, -18.25138, -43.6005),
  (1, 9, -18.25348, -43.60036),
  (1, 10, -18.25445, -43.60231),
  (1, 11, -18.25648, -43.60152),
  (1, 12, -18.2569, -43.60348),
  (1, 13, -18.25499, -43.60428),
  (1, 14, -18.25542, -43.60647),
  (2, 0, -18.24861, -43.60467),
  (2, 1, -18.25072, -43.60454),
  (2, 2, -18.24994, -43.60253),
  (2, 3, -18.24954, -43.60065),
  (2, 4, -18.24647, -43.59852),
  (2, 5, -18.24842, -43.59856),
  (2, 6, -18.24781, -43.59671),
  (2, 7, -18.24721, -43.59441),
  (2, 8, -18.24693, -43.59225),
  (2, 9, -18.24912, -43.59201),
  (2, 10, -18.25133, -43.59192),
  (2, 11, -18.25321, -43.59141),
  (2, 12, -18.2536, -43.59348),
  (2, 13, -18.25418, -43.59534),
  (2, 14, -18.2558, -43.59471),
  (3, 0, -18.25248, -43.60254),
  (3, 1, -18.24954, -43.60065),
  (3, 2, -18.24647, -43.59852),
  (3, 3, -18.2443, -43.59895),
  (3, 4, -18.24375, -43.597),
  (3, 5, -18.24145, -43.59536),
  (3, 6, -18.23897, -43.59416),
  (3, 7, -18.23689, -43.59517),
  (4, 0, -18.24662, -43.58998),
  (4, 1, -18.24693, -43.59225),
  (4, 2, -18.24721, -43.59441),
  (4, 3, -18.24781, -43.59671),
  (4, 4, -18.24842, -43.59856),
  (4, 5, -18.24954, -43.60065),
  (4, 6, -18.24994, -43.60253),
  (4, 7, -18.25072, -43.60454),
  (4, 8, -18.25317, -43.60445),
  (4, 9, -18.25499, -43.60428),
  (4, 10, -18.2577, -43.60592),
  (4, 11, -18.2598, -43.60729);

SELECT setval(pg_get_serial_sequence('ponto_coleta', 'id'), (SELECT max(id) FROM ponto_coleta));
SELECT setval(pg_get_serial_sequence('rota', 'id'), (SELECT max(id) FROM rota));
