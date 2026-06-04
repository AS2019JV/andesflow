-- 1. Limpieza de tablas previas (Para reiniciar el entorno limpiamente)
DROP TABLE IF EXISTS registro_auditoria;
DROP TABLE IF EXISTS desempeno_personal;
DROP TABLE IF EXISTS equipos_toc;

-- 2. Creación de la Tabla de Procesos y Equipos (Flujo de Planta)
CREATE TABLE equipos_toc (
    id SERIAL PRIMARY KEY,
    nombre_equipo VARCHAR(50) NOT NULL,
    estado_buffer VARCHAR(20) DEFAULT 'AMARILLO', -- 'ROJO', 'AMARILLO', 'VERDE'
    horas_autonomia NUMERIC(4,1) DEFAULT 4.0,
    throughput_acumulado NUMERIC(10,2) DEFAULT 0.0,
    temperatura NUMERIC(4,1) DEFAULT 72.0, -- HACCP compliance sensor (Critical limit: >= 68°C)
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Creación de la Tabla de Operadores (Jerarquía: Planta -> Equipo -> Persona)
CREATE TABLE desempeno_personal (
    id SERIAL PRIMARY KEY,
    nombre_operador VARCHAR(100) NOT NULL,
    rol_piso VARCHAR(50) NOT NULL,
    equipo_id INT REFERENCES equipos_toc(id) ON DELETE CASCADE,
    score_toc INT DEFAULT 0,
    meta_status VARCHAR(50) DEFAULT 'Sincronizado'
);

-- 4. Creación de la Tabla de Auditoría Operacional (HACCP y Eventos Críticos)
CREATE TABLE registro_auditoria (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    usuario VARCHAR(100) DEFAULT 'Sistema',
    accion VARCHAR(100) NOT NULL,
    detalles TEXT NOT NULL
);

-- 5. Habilitación Obligatoria del Motor de Tiempo Real de Supabase (Realtime)
-- Nota: Habilitamos publicación en tiempo real para las tres tablas
ALTER PUBLICATION supabase_realtime ADD TABLE equipos_toc;
ALTER PUBLICATION supabase_realtime ADD TABLE desempeno_personal;
ALTER PUBLICATION supabase_realtime ADD TABLE registro_auditoria;

-- 6. Inserción de Datos Semilla con Contexto de la Planta de Ambato
INSERT INTO equipos_toc (id, nombre_equipo, estado_buffer, horas_autonomia, throughput_acumulado, temperatura) VALUES
(1, 'Hornos (Drum)', 'AMARILLO', 4.0, 0.0, 72.0),
(2, 'Preparación (Buffer)', 'AMARILLO', 4.0, 0.0, NULL),
(3, 'Empaque (Rope)', 'AMARILLO', 4.0, 0.0, NULL);

INSERT INTO desempeno_personal (nombre_operador, rol_piso, equipo_id, score_toc, meta_status) VALUES
('Carlos Altamirano', 'Operador de Hornos', 1, 120, 'Uptime 100%'),
('María Isabel Portero', 'Supervisor de Molienda', 2, 95, 'Sincronizado'),
('Luis Chango', 'Estación de Sellado', 3, 110, 'Ritmo Óptimo');

INSERT INTO registro_auditoria (usuario, accion, detalles) VALUES
('Sistema', 'INICIALIZACIÓN', 'Tablas de la planta de Ambato creadas con éxito y datos semilla cargados.');
