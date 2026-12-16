# 11 · Roadmap maestro

El progreso se mide por entregas utilizables y puertas de salida. Cada módulo nuevo debe cruzar al menos dos sistemas existentes, admitir resultados adversos y dejar evidencia explorable. Las etapas abiertas en paralelo comparten identidad, pruebas y contratos.

| Etapa | Qué se entrega | Puerta de salida y dependencias |
|---|---|---|
| A · Base verificable | Fixtures, 14 correcciones fundacionales, guardado versionado y manejo de fases. Perfil antes de optimizar. | Validan propiedad, cohortes y familia. Cruzada cierra con o sin traición. Un error crítico protege el checkpoint y V1 se abre. QA-01 → correcciones y F-09 → F-10. |
| B · Primera historia causal | Identidad estable, causa explícita de guerra/paz, ficha causal y poda con anclas. | Archivo recupera ID enlazado tras poda y carga. Un episodio de guerra se explica con condiciones reales y efectos. F-09 + F-14 → H-01 → H-02 → O-01. |
| C · Agentes que cambian el mundo | Tres estrategias piloto con respuestas en guerra/relaciones/comercio y conocimiento parcial. | Controles apagados reproducibles, decisiones diferentes verificadas y coste medido. H-01 + F-03 → S-01 → S-02. |
| D · Legados autónomos | Adaptar casas/escuelas/museos, continuidad urbana y custodia, sedes móviles. | Cambio de soberanía y traslado conservan identidad, patrimonio y relato tras cargar. F-06 + H-01 → I-01 → I-02. |
| E · Mundo regional y exploración | Entorno/cosecha, migración ambiental y búsqueda de extintos. Continuidad en Atlas y mapas. | Saldos y rendimiento sin recalcular todo el mapa cada año. F-02 + F-04 + F-13 → E-01 → E-02, con O-02 después de O-01. |
| F · Expansiones condicionadas | Rareza que nace de sistemas, digitalización alternativa y experimentos de largo alcance. | Métricas de exposición, archivo de consecuencias y lectura de partidas. M-01 precede a M-02; T-01 a T-02. T-03 y E-03 requieren validar alcance y costes. |

**Camino crítico narrativo:** QA-01 → F-09 → F-14 → H-01 → H-02 → O-01. F-10 y F-03 son puertas de integridad para entregar la etapa B; F-11 protege la migración de `log`. H-03 suma productores y relaciones posteriores. En paralelo, R-01 mide y R-02 migra un hook después de F-11/F-12. R-03 depende del perfil. Los cambios de costa, nuevos agentes e instituciones y espacio pueden esperar.

```mermaid
flowchart LR
  Q["QA-01 · Línea base"] --> V["F-09 · Versiones"]
  Q --> O["F-03 · Propiedad"]
  V --> F["F-10 · Fallos de fase"]
  V --> P["F-14 · Referencias"]
  Q --> W["F-11 · Contratos de hooks"]
  P --> H["H-01 · Evento causal"]
  W --> H
  H --> A["H-02 · Archivo"]
  A --> U["O-01 · Ficha causal"]
  F --> U
  O --> U
  H --> S["S-01 · Estrategia en sombra"]
  O --> S
  H --> I["I-01 · Identidades"]
  A --> M["M-01 · Exposición mítica"]
```

## Primer paquete, en orden de ejecución

1. QA-01 · Línea base y caso aislado por semilla.
2. F-02 · Predicado litoral y clasificación de pérdidas.
3. F-01 · Cierre determinable de Cruzada.
4. F-04 · Transferencia acotada por cohorte.
5. F-03 · Reconciliar propiedad en barreras.
6. F-05 · Conservar mezcla en la conurbación.
7. F-07 · Ventana de nacimiento con ambos padres.
8. F-08 · Contrato de vínculos familiares.
9. F-09 · Validar versiones y leer V1 desde copia.
10. F-10 · Detener una fase fallida y conservar el checkpoint anterior.

Las correcciones de propiedad y de gestión de fases se dividen en parches verificables. Después siguen F-12/F-11, F-06, F-13, R-01 y F-14 según disponibilidad de pruebas de integración. [Backlog](12-BACKLOG.md) · [Handoff](14-HANDOFF-PARA-CHATGPT.md)

## Criterios de descarte y salida

Descartar una propuesta si duplica una regla, carece de acción propia o no deja una consecuencia explorable. Posponer topología dinámica, simulación individual o nuevo formato cuando el beneficio todavía no se haya medido. Cada entrega mantiene lectura de partidas de su etapa, reversión operativa por módulo cuando sea posible y copia de origen antes de migrar. [Decisiones del creador](13-PREGUNTAS-DE-DISENO.md)
