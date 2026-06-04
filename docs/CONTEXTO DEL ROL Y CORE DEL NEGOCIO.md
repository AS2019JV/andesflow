# CONTEXTO DEL ROL Y CORE DEL NEGOCIO
Actúa como un Arquitecto Frontend de Élite y Desarrollador Full-Stack Senior experto en Next.js 14 (App Router), Tailwind CSS y Supabase Realtime. Tu objetivo es codificar un MVP interactivo y de altísimo impacto visual para Andes Foods llamado "AndesFlow Demo". 

Este sistema es un tablero de rendimiento gamificado basado en la Teoría de Restricciones (TOC) y el modelo Drum-Buffer-Rope. Su propósito es demostrarle a la alta gerencia cómo se puede controlar la planta subordinando el ritmo de los operadores al cuello de botella: los Hornos Deshidratadores.

---

## 1. SISTEMA DE DISEÑO VISUAL (ESTILO TECH-LUXURY INDUSTRIAL)
El diseño debe verse costoso, minimalista y ultra-moderno (Estilo Apple/Pro Dashboard). Queda estrictamente prohibido usar interfaces industriales convencionales grises o planas.
- **Fondo General:** Negro pizarra absoluto (`bg-slate-950`).
- **Tarjetas y Contenedores:** Fondo gris oscuro translúcido (`bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl`).
- **Tipografía:** Textos operativos en Sans-Serif limpia (`font-sans`), pero todas las métricas numéricas y financieras DEBEN usar una fuente monoespaciada de alta fidelidad (`font-mono tracking-tight`).
- **Acentos Lumínicos (Efecto Neón Reactivo):**
  - Utilización del Horno (Cian/Azul Eléctrico): `from-cyan-400 to-blue-600` con sombras difuminadas.
  - Estado Ideal (Amarillo Ámbar): `text-amber-400 bg-amber-550/10`
  - Estado Sobreproducción (Verde Oliva Intenso): `text-emerald-400 bg-emerald-950/20`
  - Estado Crítico (Rojo Carmesí): `text-rose-500 bg-rose-950/20`

---

## 2. ARQUITECTURA DE DATOS (SUPABASE DDL SCRIPT)
Genera e inicializa las siguientes tablas en PostgreSQL. Asegúrate de habilitar la réplica de tiempo real (Realtime) para ambas:

```sql
-- Habilitar publicación para tiempo real
ALTER PUBLICATION supabase_realtime ADD TABLE equipos_toc;
ALTER PUBLICATION supabase_realtime ADD TABLE desempeno_personal;

-- Tabla 1: Procesos y Equipos de la Planta
CREATE TABLE equipos_toc (
    id SERIAL PRIMARY KEY,
    nombre_equipo VARCHAR(50) NOT NULL, -- 'Hornos (Drum)', 'Preparación (Buffer)', 'Empaque (Rope)'
    estado_buffer VARCHAR(20) DEFAULT 'AMARILLO', -- 'ROJO', 'AMARILLO', 'VERDE'
    horas_autonomia NUMERIC(4,1) DEFAULT 4.0,
    throughput_acumulado NUMERIC(10,2) DEFAULT 0.0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla 2: Operadores (Jerarquía: Planta -> Equipo -> Persona)
CREATE TABLE desempeno_personal (
    id SERIAL PRIMARY KEY,
    nombre_operador VARCHAR(100) NOT NULL,
    rol_piso VARCHAR(50) NOT NULL,
    equipo_id INT REFERENCES equipos_toc(id),
    score_toc INT DEFAULT 0, -- Puntuación gamificada
    meta_status VARCHAR(50) DEFAULT 'Sincronizado'
);

-- Datos Semilla de Alto Impacto para la Planta de Ambato
INSERT INTO equipos_toc (id, nombre_equipo, estado_buffer, horas_autonomia, throughput_acumulado) VALUES
(1, 'Hornos (Drum)', 'AMARILLO', 4.0, 0.0),
(2, 'Preparación (Buffer)', 'AMARILLO', 4.0, 0.0),
(3, 'Empaque (Rope)', 'AMARILLO', 4.0, 0.0);

INSERT INTO desempeno_personal (nombre_operador, rol_piso, equipo_id, score_toc, meta_status) VALUES
('Carlos Altamirano', 'Operador de Hornos', 1, 120, 'Uptime 100%'),
('María Isabel Portero', 'Supervisor de Molienda', 2, 95, 'Sincronizado'),
('Luis Chango', 'Estación de Sellado', 3, 110, 'Ritmo Óptimo');

---

## 3. COMPONENTES CLAVE DE LA INTERFAZ (UI/UX EXECUTIVA)

Desarrolla una SPA (Single Page Application) dividida en una cuadrícula simétrica de dos columnas principales:

*COLUMNA IZQUIERDA: EL PANEL DE CONTROL DEL JEFE*
-Controlador del Simulador: Un interruptor o botón premium con estados claros: [INICIAR SIMULACIÓN DE PLANTA]. Al hacer clic, ejecuta un bucle local (setInterval cada 2 segundos) que realiza peticiones UPDATE directas a Supabase.

-Mapeador de Dinero Real ($T$): Una tarjeta gigante que despliega el Throughput Acumulado de la Planta ($0.00). Debe actualizarse con un efecto de conteo fluido cada vez que la base de datos cambie.

-Métricas de Control de Operaciones: Tarjetas analíticas compactas que le indiquen al jefe el estado actual de la restricción ("Hornos Operando a Máxima Capacidad Financiera") y el nivel del Buffer.


*COLUMNA DERECHA: LEADERBOARD "MONSTERS INC." DE EMPLEADOS*
Un contenedor vertical que agrupa a los operadores por su respectivo equipo, ordenados por su score_toc.

-Área de Hornos (The Drum): Muestra un componente gráfico estilizado: un "Tanque de Gritos" cilíndrico de neón azul. Cuando el horno está encendido, el tanque se llena dinámicamente y el puntaje de sus operadores sube continuamente.

-Área de Preparación (The Buffer): Despliega un semáforo circular brillante. Si el buffer de la planta sube demasiado por negligencia de sobreproducción, la interfaz cambia a VERDE OLIVA, congela el score de los operarios de preparación en tiempo real y muestra un tag flotante de advertencia: [SOBREPRODUCCIÓN DESTRUCTIVA - WIP DETENIDO].

---

4. LÓGICA DE CONTROL DEL MOTOR DE SIMULACIÓN (TOC ENGINE)
Cuando la simulación está activa, implementa las siguientes reglas exactas de negocio mediante mutaciones a Supabase:

-Cada 2 segundos, el Horno consume de forma fija 0.2 horas de autonomía, pero suma entre $50.00 y $120.00 al throughput_acumulado. Los operadores de Hornos ganan +10 puntos en cada ciclo por mantener la restricción activa.

-El equipo de Preparación añade un valor aleatorio de horas al buffer.

-El Disparador de Alerta TOC: - Si las horas_autonomia superan las 6.0 horas, el estado del buffer cambia a 'VERDE'. La simulación debe congelar la puntuación de los operadores de Preparación de inmediato y cambiar su meta_status a "Exceso de WIP". El score solo volverá a avanzar cuando el horno consuma el inventario y baje el buffer a Zona Amarilla.

-Si las horas_autonomia caen por debajo de 2.0 horas, el estado cambia a 'ROJO'. Los operadores de empaque se desplazan a ayudar y sus scores se incrementan al doble por soporte de emergencia.

---

5. REQUERIMIENTOS DE ENTREGA
Entrega el código de forma modular y estructurada:

-1.Script SQL completo de Inicialización para Supabase.

-2.Archivo de configuración del cliente de Supabase (/lib/supabase.ts).

-3.El componente del cilindro de energía interactivo (/components/ScreamTank.tsx).

-4.La página principal integrada (/app/page.tsx) con el motor de simulación encapsulado y el manejo de suscripciones WebSocket en tiempo real (supabase.channel). El código debe ser TypeScript estricto, limpio, modular y libre de dependencias pesadas de terceros.

