-- PostgreSQL ejecuta este archivo una sola vez, al crear la base vacía.
-- La API usa este usuario: puede leer y escribir datos, pero no cambiar tablas ni permisos.
\getenv clave DB_API_PASSWORD
CREATE ROLE cemaco_api LOGIN PASSWORD :'clave';

-- Se aplica a las tablas que las migraciones creen después.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cemaco_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE ON SEQUENCES TO cemaco_api;
