#!/bin/sh
# Roda só na primeira vez que o volume do banco é criado: cria o banco usado pelos testes do backend.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE DATABASE diamantina_teste OWNER "$POSTGRES_USER";
EOSQL
