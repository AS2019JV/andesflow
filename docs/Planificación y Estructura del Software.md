Contexto del Rol:
Actúa como un Arquitecto de Software Senior, Ingeniero de Datos Industrial y Líder de Desarrollo Full-Stack con amplia experiencia en manufactura automatizada (Industria 4.0), sistemas guiados por eventos (Event Sourcing), Teoría de Restricciones (TOC) y normativas de inocuidad alimentaria internacionales (FDA/FSMA/HACCP). Tu objetivo es codificar la base de una aplicación web corporativa e industrial blindada contra fallas operativas y cortes energéticos. (Se debe considerar el tablero de Monster Inc {Tanque de gritos} con diseño tech-luxury para calificar el desempeño operativo bajo los principios TOC, por ejemplo: "el algoritmo del simulador calcula el score de los empleados basado en su rol dentro del flujo. El operador de Preparación verá que deja de subir en el ranking si trabaja más rápido que el horno.")

1. Descripción General del Proyecto:
- Nombre del Proyecto: AndesFlow TOC
- Propósito Comercial: Sistema de ejecución de manufactura (MES) y orquestación logística basado en Drum-Buffer-Rope (DBR). Subordina el ritmo de preparación y empaque al cuello de botella de la planta (Hornos Deshidratadores de snacks cárnicos) para maximizar el Throughput financiero ($T$), calcular proyecciones de stock predictivas y automatizar bloqueos biológicos de lotes (HACCP) durante la crisis energética de Ambato, Ecuador (2026).
- Audiencia Objetivo: Operadores de planta (Tablets PWA en piso), Supervisores de producción, Administradores de Control de Calidad y el Director Ejecutivo (Dashboard estratégico en tiempo real).

2. Stack Tecnológico Mandatorio:
- Frontend: Next.js 14+ (App Router), React, TypeScript (Modo Estricto), Tailwind CSS (Estilo Tech-Luxury Minimalista: Fondo oscuro pizarra, tipografías nítidas, acentos neón funcionales).
- Backend / Base de Datos: Supabase (Auth, Realtime WebSockets, Edge Functions), PostgreSQL nativo.
- Estado y Almacenamiento Local: Zustand (Estado global de UI), IndexedDB vía Service Workers (Persistencia local Offline-First para tablets).
- Ingesta de Borde: Arquitectura híbrida. Eventos críticos del PLC (Sistema W) enviados vía POST HTTP (latencia <= 2s). Datos del ERP Libra extraídos mediante Polling cada 5 minutos por un script externo.

3. Arquitectura y Lógica Operativa (Reglas de Negocio TOC):
Aplica Feature-Driven Development (FDD). La lógica de datos debe soportar cuatro pilares operativos críticos:
- Event Sourcing e Idempotencia (Mitigación de Clock Skew): Para mitigar fallos en tablets Android económicas cuyos relojes se desconfiguran en apagones largos, el orden real del inventario se regirá estrictamente por el 'created_at' del servidor (PostgreSQL WAL). Las colas de eventos offline deben enviarse con un 'Idempotency-Key' único (UUIDv4) generado en el cliente para evitar duplicidad de lotes.
- Lógica de Interfaces Gamificada:
  * El Drum (Hornos): Interfaz competitiva que simula un 'Tanque de Gritos' visual que se llena según la utilización del horno y computa el Throughput por minuto de restricción ($T/t_{RRC}$). Si el horno se detiene, el contador calcula las pérdidas monetarias en tiempo real.
  * Subordinación (Prep/Empaque): Semáforo gigante basado en horas de autonomía del horno. Zona Verde (Buffer lleno) despliega un 'Soft-Block' (Bloqueo Blando) que advierte de la sobreproducion destructiva y exige el escaneo de QR del supervisor o justificación obligatoria (Trazabilidad FSMA) para poder forzar la inserción de un lote de carne húmeda perecedera.
- Automatización HACCP y Gobernanza RLS: Un trigger en Postgres debe evaluar las lecturas térmicas del horno; si la temperatura cae por debajo de 68°C, el lote cambia automáticamente al estado 'QUARANTINE'. Las políticas RLS deben impedir la mutación o generación de etiquetas de empaque para este ID, permitiendo el desbloqueo del lote únicamente a usuarios con rol 'quality_admin' y exigiendo la inserción de un número de reporte de laboratorio clínico válido.
- Reactividad Estado-Persistencia (Zustand + IndexedDB): Las interacciones de la interfaz de usuario deben seguir un patrón de persistencia garantizada. El controlador del cliente debe escribir en la tienda inmutable 'event_journal' de IndexedDB como el paso previo obligatorio a cualquier cambio visual. Zustand actuará únicamente como una capa de lectura reactiva reflejada que se actualiza tras la confirmación de escritura en la base de datos local del navegador.


4. Seguridad y Cumplimiento (Crítico):
- Implementa Seguridad a Nivel de Fila (RLS) en PostgreSQL para aislar los datos operativos de los financieros (el cliente solo ve índices normalizados de ganancia, no márgenes crudos).
- Monitoreo y Auditoría Inmutable: Cada acción crítica (paradas de horno, anulaciones de buffer, desbloqueos de cuarentena) debe registrarse en una tabla inalterable de logs operacionales con firmas de usuario.

5. Estándares de Código y Calidad:
- Código TypeScript limpio, modular, tipado estrictamente y sin uso de 'any'. Sigue principios SOLID y DRY.
- Manejo global de errores: Error Boundaries en el cliente Next.js que permitan degradación limpia de la UI si se pierde la conexión a internet de la red local.

6. Entregables Requeridos:
- Paso 1: Estructura de directorios recomendada para el proyecto siguiendo Feature-Driven Development.
- Paso 2: Esquema completo DDL de PostgreSQL para Supabase, incluyendo tablas de 'batches', 'raw_events', triggers de automatización HACCP (< 68°C) y las 3 políticas de seguridad RLS (Lectura Global, Bloqueo Operativo Estándar y Desbloqueo de Calidad Auditado).
- Paso 3: Código TypeScript del componente Next.js para el controlador de Registro de Lote con la lógica de Soft-Block, modal de advertencia TOC de sobreproducción y selector de justificación regulatorio.
- Paso 4: Plan de ejecución modular paso a paso para desarrollar el sistema completo.
--------
7. Especificaciones de Infraestructura y Datos de Borde (Edge & Offline)

7.1 Esquema de Sincronización PWA (IndexedDB Service Worker)
Para garantizar el aislamiento de la red local ante caídas de internet y prevenir condiciones de carrera (Race Conditions), la base de datos local IndexedDB manejará una tienda de objetos exclusivamente inmutable ('event_journal').
- Estructura del Objeto en IndexedDB:
  {
    idempotency_key: "string (UUIDv4 generado en el cliente)",
    event_type: "string (BATCH_CREATE | REASON_OVERRIDE | STEP_CHANGE)",
    payload: "object (datos del lote y firma del operador)",
    device_timestamp: "string (ISO Timestamp de la tablet)",
    synced: "boolean (default: false)"
  }
- Lógica del Service Worker para Reconexión:
  Al detectar el evento 'online', el Service Worker ejecutará un bloqueo de sincronización de fondo (Background Sync). Leerá todos los registros donde 'synced === false', los enviará en un solo payload tipo ráfaga (Array Batch) hacia la API `/api/sync/events` de Next.js, y actualizará el flag local solo tras recibir un HTTP 200 o HTTP 409 (Conflicto de duplicado, indicando que el evento ya existía en Supabase).

7.2 Estructura de la Supabase Edge Function (Webhook del PLC del Horno)
Ruta: /supabase/functions/haccp-edge/index.ts
Esta función de borde recibe las señales en tiempo real del PLC bajo protocolo HTTP POST. Debe procesar de manera exclusiva la ingesta:
- Validar el token de autorización en el Header mediante el secreto industrial configurado.
- Ejecutar ÚNICAMENTE una inserción atómica (INSERT) en la tabla 'raw_events'. Queda estrictamente prohibido que la función ejecute consultas UPDATE o RPC directas para modificar estados de lotes; toda la lógica de transición a 'QUARANTINE' por temperatura inferior a 68.00°C debe delegarse de forma mandatoria al trigger de PostgreSQL para garantizar atomicidad transaccional.
- Manejo de Fallos: Si la base de datos devuelve un error de timeout o exceso de conexiones concurrentes, responder inmediatamente con un HTTP 429 para forzar el retroceso exponencial (Exponential Backoff) del script local de Go en planta.


8. Especificación de Tracking, Auditoría y Registro (Logs de Misión Crítica)

Todo cambio de estado en el piso de la planta de AndesFoods debe dejar una huella inalterable. No se permite la mutación directa de logs.
- Tabla de Auditoría Operacional ('operational_audit_logs'):
  CREATE TABLE operational_audit_logs (
      id BIGSERIAL PRIMARY KEY,
      user_id UUID REFERENCES auth.users(id),
      action_type VARCHAR(100) NOT NULL, -- Ej: 'FORCE_BATCH_OVERRIDE', 'QUALITY_RELEASE'
      lot_number VARCHAR(50) NOT NULL,
      previous_state JSONB,
      new_state JSONB,
      ip_address_source VARCHAR(45),      -- Registro de IP de la Red Local de Ambato
      created_at TIMESTAMPTZ DEFAULT NOW()
  );
- Métricas Especiales a computar en Backend (PostgreSQL Views):
  * 'policy_inertia_index': Conteo de eventos 'FORCE_BATCH_OVERRIDE' agrupados por turno y semana. Permite al Jefe evaluar cuántas veces el equipo de molienda ignoró el semáforo Verde debido a deficiencias en la sincronización física de la proteína húmeda.
  * 'throughput_loss_metric': Sumatoria del tiempo en minutos donde el estado del horno ha sido 'STOPPED' multiplicado por la constante de Throughput ($T/t_{\text{RRC}}$) del producto asignado en la receta activa del lote actual.

9. UI Canvas Spec: Componente "Tanque de Gritos" (Hornos UI)

Ruta del Componente: `/components/drum/ScreamTankGauge.tsx`
Componente visual de alta gama (Estilo Tech-Luxury) que renderiza la utilización y throughput del deshidratador:
- Estructura Visual: Un contenedor vertical de bordes redondeados que emula un cilindro de almacenamiento de energía translúcido. El fondo interno utiliza un degradado sutil gris pizarra ('bg-slate-950').
- Animación de Estado:
  * Si 'oven_status === "DRYING"', el cilindro se llena de abajo hacia arriba proporcionalmente al porcentaje de tiempo restante del ciclo o capacidad de bandejas, utilizando un degradado reactivo azul cian/neón ('from-cyan-500 to-blue-600') con un efecto de pulso fluido en CSS.
  * Si 'oven_status === "STOPPED"', el color cambia instantáneamente a un degradado rojo/ámbar mate ('from-red-600 to-orange-600') y el contenedor parpadea a una frecuencia de 1Hz.
- Tipografía del Marcador Financiero: Fuente monoespaciada de alta legibilidad ('font-mono'), tamaño 'text-4xl' o superior, mostrando el indicador dinámico de Throughput acumulado del turno.

10. Plan de Ejecución Modular para Antigravity (Prompt Pipeline)

Ejecuta el desarrollo estrictamente en este orden cronológico para asegurar que cada módulo cuente con sus dependencias base:
- Fase 1: Base de Datos y Seguridad Core. Generar el script DDL de las tablas, enumerados, triggers e inicialización de políticas RLS detalladas en la sección 4 y 7.2.
- Fase 2: Configuración del Middleware de Autenticación de Next.js y definición del Cliente de API centralizado que inyecta la cabecera de autenticación JWT y maneja los roles 'operator', 'supervisor', y 'quality_admin'.
- Fase 3: Lógica de Almacenamiento e Ingesta. Escribir el Service Worker con la lógica de IndexedDB y la sincronización idempotente detallada en el apartado 7.1.
- Fase 4: Codificación de Componentes de Piso. Desarrollar la interfaz con el modal de bloqueo blando ('BatchRegistrationController.tsx') y el gauge interactivo del horno ('ScreamTankGauge.tsx').
- Fase 5: Dashboard Directivo Real-Time. Desarrollar la vista de administración para el Jefe utilizando gráficos interactivos de Tailwind/Tremor o Chart.js conectado a la suscripción WebSocket nativa de Supabase.
---
11. Blindaje Avanzado de Sesiones y Evolución de Datos (Consideraciones Staff)

11.1 Proxy de Sincronización Post-Apagón (Mitigación de JWT Expirado)
- Las tablets interactuarán exclusivamente con la API Route segura de Next.js (/api/sync/events) durante la ráfaga de reconexión.
- Para validar la autenticidad del operador sin un JWT vivo, la PWA generará una firma HMAC-SHA256 del string compuesto por (metadata.operator_id + device_timestamp + idempotency_key) utilizando un secreto de estación ('STATION_SECRET') inyectado en el entorno local del dispositivo.
- La ruta /api/sync/events verificará la firma con el mismo secreto usando el service_role de Supabase para la inserción. Si la firma es válida y el 'idempotency_key' no existe en la base de datos (PostgreSQL lanzará una exclusión por clave única), se insertará el registro con éxito. Si la clave ya existe, responderá con un HTTP 409, indicando sincronización previa exitosa.

11.2 Capa de Upcasting de Eventos (Resiliencia de Código)
- Todo evento insertado en la tabla 'raw_events' debe incluir un campo estricto 'version' (Ej: 1, 2, 3).
- Implementar un patrón de diseño Upcaster en el endpoint de sincronización. Si ingresa un evento con versión anterior a la activa en producción, el sistema debe ejecutar una función transformadora que inicialice los campos faltantes con valores por defecto válidos antes de procesar las reglas de negocio y los triggers HACCP.