# 10 · Plan permanente de pruebas

## Punto de partida y niveles

El ejecutor de auditoría aisló el motor por VM, cargó 62 scripts, ejecutó fases reales y comparó una proyección criptográfica. Es herramienta de evidencia y origen de fixtures. La infraestructura permanente propuesta usa `node:test` y assert de Node inicialmente. Puede conservar fixtures generados y reproducibles en carpeta de pruebas del proyecto cuando se autorice implementar. Las salidas y tiempos de la auditoría son línea base de referencia; no se toman como benchmark de CI. [Ejecutor](../SIMSIM_AUDIT/experimento.cjs) · [Resultados](../SIMSIM_AUDIT/05-pruebas.md)

| Categoría | Niveles y criterios |
|---|---|
| Unidad | Conjuntos pequeños para pertenencia, aritmética de cohorte, cronología familiar, cap de mercado, elegibilidad de mito, hash, versiones y entradas desconocidas. Usar RNG controlado solo para ramas explícitas. |
| Integración | Año real y productores originales. Ejercitar captura→índice→paz, fusiones y sucesión, clima→cosecha→migración, deuda→estrategia, institución→tesoro, eventos→crónica/Director. Comparar despacho sin DOM y cursor por cuadros en navegador. |
| Propiedades e invariantes | Generar rápido estados válidos y comandos prefijados con PRNG local del test. Guardar contraejemplo, semilla, cursor y año. Aplicar solo garantías del período correspondiente (en fase, al cierre o en carga). |
| Regresión | Tras cada arreglo, conservar un caso sintético mínimo y uno del mecanismo real. Fijar la huella de semilla por versión de reglas, no exigir huella vieja en las ramas donde corregir el modelo la cambia. |
| Persistencia | Fixtures V1 al año 1/100/1.000 y caso tardío, tipos compartidos, versión futura, truncado, índice reconstruido y reanudación de varios años. Comparar siguiente ID, RNG, posición de guerras, archivos y decisiones pendientes. Ejercitar IndexedDB y `.pxe` solo con perfil separado. |
| Determinismo | Replay con semilla, escenario, tamaño, versión, acciones de rol/destino y decisiones. Comparar orden de fases y huella normalizada, separando datos de motor y render. Prueba con carga intermedia congelada y con una acción explícita distinta. |
| Rendimiento | Calentamiento, repeticiones secuenciales, máquina documentada, tamaño, política de pausado, muestra de tiempo/heap/RSS. Medir p50, p95, p99 y pico de memoria; distribuir muestreo y aislar render, casos de ruta, historial y escritura. |
| Estadística | Mundos independientes, filtros de elegibilidad, arcos forzados separados, horizonte censurado y varianza por escenarios. Probar matemáticamente la tirada con RNG controlado, luego tasa operativa de mundo. |
| Interfaz | En navegador, primer mundo, cambiar semilla, pausa/rol, buscar, leer evento archivado y abrir mito, compare épocas, mapa/render, guardar/cargar. Usar fixture y perfil aislados. Probar teclado, foco, carga tardía, Director desactivado y estado vacío. |

## Invariantes propuestas

| Dominio | Regla verificable y excepción |
|---|---|
| Población | Finita y ≥0; ledger anual cierra a tolerancia propuesta `max(1e-6, total*1e-9)` antes de redondeos de interfaz. En migración interna origen+destino se conserva, en desastre/pacto los flujos explícitos cuadran. |
| Cohortes cultura/fe | Cuotas válidas y suma 1 por ciudad viva cuando hay población. Movimiento por `(cul,rel)` no supera cabezas disponibles. Probar antes de compresión de minorías; declarar política y pérdida de detalle al normalizar. |
| Propiedad y Estados | Cada ciudad viva con exactamente un dueño activo y una presencia en su índice al cierre. Capital pertenece al Estado cuando el régimen requiere sede. Un Estado en exilio usa estatus específico y cero territorio puede ser válido. Fuerza y población agregadas indican su fecha de reconstrucción. |
| Genealogía | Padres y parejas apuntan a registros válidos, no hay autoenlaces/ciclos, inversos únicos, `born ≤ died`; ventanas compatibles de ambos padres al nacimiento. Filiación desconocida se representa explícitamente. Datos legados inválidos se reportan por separado. |
| Sucesiones | Un titular efectivo por asiento salvo copoder explícito; regente y titular tienen intervalos válidos. No crear herederos retrospectivos incompatibles. Ninguna regla elige una persona inexistente. |
| Instituciones y artefactos | Identidad canónica, custodia/propiedad únicas según tipo, sede válida o estado exiliado/dormido, movimientos con procedencia y balances. Hallazgo no duplica activo perdido. |
| Guerras | Bandos sin intersección, ID único, objetivos/referencias válidos, estados/ejércitos dentro de intervalo activo. Paz final idempotente. Guerras civiles y alianzas se prueban en sus propias reglas; no introducir veto global improcedente. |
| Territorio y caminos | Celdas reclamadas según autoridad y revisión correspondiente, sin referencias a dueño/celda inválida tras reconciliar; ruta válida para modo, puertos coordinados y versión de terreno. Zonas vacías legítimas. |
| Mitos y causalidad | Únicos respetan conteo de ciclo vital, aparición y final son distinguibles. La Cruzada tiene salida bounded por diseño y no prospera siempre. Anclas y referencias resuelven a evento/resumen/tombstone, causas explícitas anteriores al efecto. |
| Guardado y calendario | Cierre de fase confirmado antes de publicar. Si falla fase crítica, se detienen avance y autoguardado parcial; se conserva último checkpoint. Una pausa normal puede cerrar fase con el ejecutor aprobado. |

## Matriz de ejecución propuesta

| Estrato | Semillas, tamaños y horizonte | Frecuencia |
|---|---|---|
| Smoke y fixtures | 42 continente pequeño, 808 archipiélago pequeño, 60 isla mediano; 100 años, y microtests anuales en semilla 42. | Cada cambio relevante. |
| Regresión de integración | 42/43/44 continente pequeño hasta 500/1.000; 808 archipiélago pequeño y 133 dos mundos mediano; perturbaciones aisladas (recursos ausentes, hegemonía, colapso, ciencia perdida). | Antes de integrar cambios de simulación; automatizable. |
| Duración | 42 pequeño y 808 pequeño a 5.000, 42 pequeño y una semilla mediana a 10.000. Tamaño grande 256×180 y enorme 340×240 a 500 y 1.000 hasta tener presupuesto; al menos una corrida de 5.000 en mapa grande en cada ciclo con cambios de coste relevante. | Nocturno o previo a entrega de reglas. |
| Estadística | Estratificar cinco escenarios y tamaños; arranque con 30 semillas por escenario en pequeño, 1.000 años. Escalar por intervalo de confianza/exposición a 5.000 y 10.000, con cuotas mediano/grande. Ensayos dirigidos de cinco semidioses y cuatro versiones imperiales. | Campañas bajo cambios de probabilidades o fases míticas. |
| Navegador/almacenamiento | Pantalla/puntero/teclado en mundos medianos, rendimiento grande/enorme. Fixtures año 1.000 y 10.000 en motor y navegador cuando el formato los tolere; dos implementaciones de navegador si están disponibles. | Abordar por corte funcional y entrega. |

Todas las semillas nuevas son propuestas de cobertura. Registrar configuración y versión con el resultado. No ejecutar corridas prolongadas en cada commit por defecto; seleccionar por archivos/hook afectado. Workflow actual publica Pages. Una futura integración de CI ejecuta chequeos pequeños y retiene artefactos de diagnósticos, sin mezclar su decisión de publicación con una corrida estadística. [Workflow](../.github/workflows/pages.yml)

## Métricas y criterio de lectura

| Área | Indicador medible |
|---|---|
| Concentración y política | Cuota top-1, top-3 e HHI de población/ciudades/poder, calculados tras barrera de propiedad. Entropía normalizada de regímenes, tiempo bajo hegemonía y recuperación tras fragmentación. |
| Diversidad de creencias y cultura | Shannon/Simpson por cohortes ponderadas por población y versión de compactación; número de lenguas y minorías sobrevivientes. Medir supresiones por umbral para distinguir pérdida real de agregación. |
| Duración y supervivencia | Kaplan–Meier por Estado e institución, con regímenes, sede/custodia, censura y restauración indicada. Cuota de instituciones que sobreviven cambio de soberano, guerra y desaparición de Estado anfitrión. |
| Tecnología | Tiempo hasta dominio de ramas, variedad de secuencias, pérdidas y redescubrimientos, diferencia máxima entre potencias, dispersión de adopción y progreso de rezagados. |
| Guerras y crisis | Incidencia por 100 Estados-año y por siglo de mundo, duración mediana, objetivos, pérdidas y consecuencias. Separar repetición institucional del mismo conflicto y cadenas de crisis. |
| Mitos | Conteos por 1.000 años **elegibles**, Kaplan–Meier para primera aparición, probabilidad al cierre, cooldowns efectivos, fallos y éxito con intervalos por semilla. |
| Repetición narrativa | N-gramas de `ruleId` y plantillas normalizadas sin nombres, similitud Jaccard entre siglos/mundos, proporción de arcos compartidos; complementar con lectura humana ciega de muestras. |
| Profundidad causal | % de hechos principales con causa/contexto, mediana y p95 de camino desde un detonante, número de sistemas distintos por cadena, enlaces rotos y hechos con versiones atribuibles. |
| Rendimiento y datos | RSS/heap p95 y pico, tiempo por fase y cuadro, A* expansiones/hit rate, índices y páginas, bytes de estado bruto/gzip y p95 de codificar/cargar, coste incremental por 1.000 años. |

Verificar que las métricas no consuman azar ni produzcan eventos que cambien `nextEid`. Emitir JSON estructurado con modelo, commit, escenario, semilla, año, perfil y exposición. Cualquier gate cuantitativo del plan es un objetivo inicial sujeto a la línea base reproducida.
