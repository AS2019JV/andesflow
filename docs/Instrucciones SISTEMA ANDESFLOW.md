# PROMPT MAESTRO: SISTEMA "ANDESFLOW" (MONSTERS INC. + TOC)

## 1. CONTEXTO DEL ROL Y OBJETIVO
Actúa como un Diseñador UI/UX de Alta Gama (Estilo Tech-Luxury) e Ingeniero Frontend Staff experto en Next.js, Tailwind CSS y Supabase. Tu objetivo es construir un prototipo funcional interactivo (MVP de Demostración) en tiempo real para la planta de snacks de Andes Foods. 

El sistema debe fusionar de forma elegante la estética industrial con el concepto gamificado del "Tablero de Gritos" de Monsters Inc., pero adaptado estrictamente a la Teoría de Restricciones (TOC). El software debe impresionar al Director General demostrando un control operativo total y enseñando visualmente a la planta que la eficiencia local destructiva está prohibida.

---

## 2. ARQUITECTURA Y STACK TECNOLÓGICO (SIMPLICIDAD MVP)
- **Frontend:** Next.js 14+ (App Router), TypeScript (Estricto), Tailwind CSS.
- **Backend & Tiempo Real:** Supabase (PostgreSQL + Supabase Realtime vía WebSockets habilitado para las tablas).
- **Control del Estado:** React Hooks nativos (`useState`, `useEffect`) alimentados directamente por la suscripción en tiempo real de Supabase.
- **Enfoque de Datos:** Sin APIs complejas en el backend. Toda la interactividad del tiempo real ocurrirá actualizando directamente la base de datos de Supabase desde el cliente mediante un motor de simulación local.

---

## 3. MODELADO DE DATOS (DDL POSTGRESQL PARA SUPABASE)
Genera e inicializa las siguientes dos tablas en PostgreSQL con soporte nativo de tiempo real:

```sql
-- 1. Tabla de Equipos Operativos (Foco en los Procesos de la Planta)
CREATE TABLE equipos_toc (
    id SERIAL PRIMARY KEY,
    nombre_equipo VARCHAR(50) NOT NULL, -- 'Hornos (Drum)', 'Preparación (Buffer)', 'Empaque (Rope)'
    estado_buffer VARCHAR(20) DEFAULT 'AMARILLO', -- 'ROJO' (Crítico), 'AMARILLO' (Ideal), 'VERDE' (Sobreproducción)
    horas_autonomia NUMERIC(4,1) DEFAULT 4.0, -- Representa el amortiguador de tiempo de la planta
    throughput_acumulado NUMERIC(10,2) DEFAULT 0.0, -- Dinero real generado por el flujo de la planta
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabla de Desempeño del Personal (Estructura: Planta -> Equipo -> Persona)
CREATE TABLE desempeno_personal (
    id SERIAL PRIMARY KEY,
    nombre_operador VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(255),
    equipo_id INT REFERENCES equipos_toc(id),
    score_toc INT DEFAULT 0, -- Puntuación gamificada acumulada en el turno
    status_actual VARCHAR(50) DEFAULT 'Sincronizado' -- Estado operativo en pantalla
);

---

Nota para el desarrollador de IA: Agrega datos semilla ficticios (3 operadores para Hornos, 3 para Preparación, 3 para Empaque) con nombres locales de Ecuador para dar realismo inmediato al demo.

---

##4. SISTEMA DE DISEÑO VISUAL (ESTRELLA TECH-LUXURY)
Aplica un diseño minimalista, sofisticado y de alto impacto visual. No utilices estilos industriales planos o grises aburridos.

-Fondo Base: Negro pizarra profundo (bg-slate-950 o bg-zinc-950).

-Contenedores: Bordes finos gris humo (border-slate-800), esquinas redondeadas suaves (rounded-2xl), fondos translúcidos con sutil desenfoque (bg-slate-900/50 backdrop-blur-md).

-Tipografía: Fuente monoespaciada (font-mono) para marcadores numéricos y métricas financieras; tipografía Sans-Serif limpia para etiquetas.

-Colores Reactivos TOC:

-Zona Roja (Peligro/Bajo Stock): Rojo Neón Intenso (text-red-500, shadow-red-500/20).

-Zona Amarilla (Flujo Estable/Ideal): Ámbar Eléctrico (text-amber-400, shadow-amber-400/20).

-Zona Verde (Sobreproducción en TOC / Bloqueo Blando): Verde Oliva Brillante (text-emerald-400, shadow-emerald-400/20).

-Cilindro del Hornos (Monsters Inc.): Azul Cian Neón Fluyen (from-cyan-500 to-blue-600).

---

##5. REQUERIMIENTOS DE LAS INTERFACES (VISTAS MODULARES)
Diseña una pantalla principal dividida en dos grandes pestañas o paneles accesibles:

-VISTA 1: PANEL DEL JEFE (CENTRO DE CONTROL DIRECTIVO)
Botón de Comando Central: Un botón prominente con diseño premium: [ Iniciar Simulación de Planta ] (y detener). Al hacer clic, arranca el motor de simulación en el frontend.

-Tarjetas de Métricas Clave (KPIs Financieros):

-Throughput Total del Turno: Muestra los dólares acumulados ($) creciendo dinámicamente con fuente gigante de estilo digital.

-Estado de la Restricción (Hornos): Un indicador que dice "MAXIMIZANDO FLUJO" cuando está operativo, o "RESTRICCIÓN PARADA" si ocurre una alerta.

-Nivel de Amortiguador Global: Una barra de progreso horizontal estilizada que muestra la penetración del buffer (horas de autonomía).

-VISTA 2: TABLERO DE LOS EMPLEADOS (SABOR MONSTERS INC. & TOC LEADERBOARD)
Muestra la lista de los operadores organizados por su equipo, ordenados de mayor a menor puntuación. La lógica de cómo ganan puntos es la clave de la demostración:

### Equipo Hornos (El Drum):

-Elemento Visual: Un cilindro vertical translúcido (el "Tanque de Gritos" de Monsters Inc.) que se llena de color azul cian neón con una animación fluida cuando el horno está operando.

-Mecánica del Ranking: Ganan puntos de forma constante por cada segundo que el horno se mantiene activo sin interrupciones.

### Equipo Preparación (El Buffer):

-Elemento Visual: Un indicador circular reactivo que representa la materia prima cortada antes de los hornos.

-Mecánica del Ranking: Si el buffer está Amarillo (Ideal), ganan la máxima puntuación por segundo. Si el buffer entra en Verde (Sobreproducción), el sistema muestra un cartel de "Alerta TOC: Sobreproducción Destructiva" y congela sus puntos por completo. ¡Solo vuelven a sumar si el horno consume el inventario sobrante!

### Equipo Empaque (The Rope):

-Mecánica del Ranking: Suman puntos manteniendo el ritmo exacto de empaquetado alineado con la salida de los hornos, evitando cuellos de botella al final del día.

---

6. EL MOTOR DE LA SIMULACIÓN (LÓGICA DEL CLIENTE JS/TS)
Cuando el Jefe hace clic en "Iniciar Simulación", se activa un ciclo (setInterval) que cada 2 segundos ejecutará un UPDATE directo a las tablas de Supabase con las siguientes reglas lógicas automatizadas:

-Simulación del Flujo: El horno consume 0.2 horas de buffer cada 2 segundos. El equipo de preparación añade material al buffer de forma variable.

-Cálculo Financiero: Cada ciclo interactivo exitoso incrementa el Throughput global en un rango aleatorio entre $45.00 y $75.00 de forma acumulativa.

-Regla del Semáforo TOC para la Base de Datos:

-Si el ritmo de preparación es superior al del horno de forma sostenida, las horas_autonomia superarán las 6.0 horas → El estado_buffer en la tabla equipos_toc cambia automáticamente a 'VERDE'.

-Al cambiar a 'VERDE', el script de simulación detiene el incremento del score_toc de los operarios de Preparación en la tabla desempeno_personal y actualiza su estatus a "Penalizado por Inventario Excesivo".

-Efecto WebSocket: El frontend debe estar escuchando los cambios en las tablas mediante .on('postgres_changes', ...) de Supabase para que toda la interfaz mute, brille y se mueva en tiempo real sin necesidad de recargar la página.

---

7. CRONOGRAMA DE ENTREGABLES EXIGIDOS
Genera el código limpio, modular y documentado estructurado en los siguientes pasos:

Paso 1: Código SQL limpio para ejecutar en el editor de Supabase (tablas, inserts iniciales y habilitación del REPLICATION para Realtime).

Paso 2: La lógica de conexión e inicialización del cliente de Supabase en Next.js.

Paso 3: El componente visual completo del "Tanque de Gritos" (ScreamTank.tsx) usando Tailwind CSS puro para las animaciones y altura del cilindro.

Paso 4: El archivo principal de la página (page.tsx) que unifica la Vista del Jefe, el Leaderboard de los Empleados con su lógica de puntuación TOC y el botón controlador de la simulación reactiva.

---

### Por qué este prompt garantiza el éxito la demo:
1. **Reduce la fricción:** Al eliminar la complejidad de la sincronización offline y los disparadores de base de datos pesados, el *Vibe-Coder* puede procesar y escupir el código de forma limpia, rápida y sin errores de compilación.
2. **Impacto Directivo Inmediato:** El diseño *Tech-Luxury* oscuro con componentes de neón interactivos le dará al tablero un aspecto extremadamente premium ("Apple Style" industrial).
3. **Fidelidad al Flujo de Producción:** El hecho de que la simulación congele los puntos de los operarios cuando sobreproducen es el argumento de venta definitivo para demostrarle al Jefe que el sistema comprende perfectamente la Teoría de Restricciones.