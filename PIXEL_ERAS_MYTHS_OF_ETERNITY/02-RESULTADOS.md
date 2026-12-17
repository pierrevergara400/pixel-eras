# Resultados, estabilidad y rendimiento

## Great Works antes de la expansión

La repetición continental de 10.000 años y los dos informes originales coinciden en cero obras operativas al corte. En la repetición hubo 31 proyectos, 28 terminados, 21 cerrados, siete destruidos y tres inconclusos. El mantenimiento sumó 55.428 monedas frente a 2.439 de construcción. La cosecha recuperada contabilizó 359.994 unidades. Hubo 307 cierres, 283 reaperturas y 949 cambios de administración, además de siete destrucciones. «Inconcluso» al corte y «abandono durante la trayectoria» miden estados diferentes. [Repetición continental sin mitología](base-continental-10000.json) · [Informe anterior](../PIXEL_ERAS_GREAT_WORKS/16-COMPARACION-DE-MUNDOS.md)

La conservación exige tesoro disponible tras reserva, excedentes de madera y metal y disponibilidad laboral. La bancarrota, técnica perdida, salida de la escuela, pérdida de corredor y baja estabilidad durante la guerra también pueden impedir mantenimiento. Daño de conquista reduce condición, y la desaparición de la sede destruye la obra. Los 30.201 rechazos por materiales y 5.115 por fondos en la repetición son de **propuestas**, pues el productor anterior no desglosa cada intento de mantenimiento. No permiten repartir causalmente los 307 cierres entre recursos, guerra y operador.

En muestras de hasta 24 proyectos, la proporción ponderada de servicio registrada por Great Works sobre años desde la apertura fue 13,5 % a 10.000 años en la base continental, 34,7 % a 5.000 en el continente activo y 57,4 % a 5.000 en el archipiélago activo. La medida anterior de `activeYears` puede incluir capacidad física de una biblioteca sin su escuela o de una carretera sin su ruta. El nuevo contador emplea pulsos consecutivos con servicio verificado. La menor proporción continental a 10.000 indica largos periodos tardíos fuera de servicio. En el archipiélago seguían operativas tres obras antiguas, con 925, 1.410 y 1.475 años de servicio registrados.

Los resúmenes retienen diez transiciones recientes por tipo. Emparejar cierres y reaperturas por identificador causal da medias de 10 años en tres pares del continente activo de 5.000 y 24 años en cinco pares del archipiélago de 5.000. En la base de 10.000 solo queda un par enlazable, de cinco años. Estas muestras favorecen casos con evidencia reciente. La media poblacional y la comparación de tesorerías estables contra guerras requieren series por operador y por intento de mantenimiento. Se preservaron costes, reglas de cierre y supervivencia.

## Corridas y repetición

| Escenario | Años | Resultado |
|--|--|--|
| Continente pequeño, semillas 42, 43 y 44 | 1.000 | Una aparición natural de semidiós en 44. Sin reconocimientos de los tres pilotos históricos antes de sus ventanas de maduración. |
| Continente pequeño, semilla 42, desactivado/sombra | 1.000 | Coincidencia de huella, RNG, serial, proyección física, archivo y productores anteriores. |
| Continente pequeño, repetición activa 42 y 44 | 1.000 | Coinciden huella, serial y siguiente año al recargar. Tiempo de pared variable entre repeticiones. |
| Continente mediano 43 y grande 44 | 1.000 | En el mediano, un fantasma. En el grande, ningún reconocimiento. |
| Archipiélago pequeño 808 | 5.000 | 92 ciudades, 12 obras de las naciones, tres fantasmas y un semidiós. |
| Continente pequeño 42 | 5.000 | 151 ciudades, 18 obras de las naciones, una biblioteca, un Emperador, dos semidioses y tres fantasmas. |

El laboratorio reproduce la cronología al recargar e informa el número de personajes, memoria, anclas y bytes. En la base continental a 10.000 años registró 45.287 personajes, 101.629 acontecimientos emitidos, 24.756 entradas causales, 437,16 MiB de heap máximo muestreado y 677,66 MiB de RSS máximo muestreado. Recodificar retirando una sola colección midió 4.110.464 B marginales para personajes, 1.496.292 B para el archivo causal y 5.588 B para Great Works. Estas cantidades comprimidas dependen del grafo compartido y no son aditivas. Codificar tomó 7,94 s, comprimir 2,12 s y cargar 11,86 s. Territorio empleó 90,05 s, economía 88,71 s y rutas 35,45 s.

| Corrida | Avance | Productor anual de mitología | Marginal comprimido |
|--|--|--|--|
| Continente pequeño 42, activo, 1.000, dos repeticiones | 13,41 / 11,61 s | 8,66 / 7,23 ms acumulados | 130 / 139 B |
| Continente pequeño 42, sombra, 1.000 | 15,13 s | 9,74 ms acumulados | 136 B |
| Continente pequeño 42, activo, 5.000 | 249,43 s | 633,18 ms acumulados | 51.049 B |
| Archipiélago pequeño 808, activo, 5.000 | 145,88 s | 449,85 ms acumulados | 27.986 B |

El tiempo anual mide el trabajo en saga y excluye el coste menor de los ganchos de contabilidad en el mercado. Para revisar el coste total de la aplicación hay que sumar el efecto del nuevo historial sobre otras fases y respetar que las trayectorias activas divergen. Los tiempos de pared variaron con carga concurrente. Las huellas de repeticiones idénticas son comparables. [Activo 1.000](activo-1000.json) · [Repetición](repeticion-1000.json) · [Sombra](sombra-1000.json) · [Continente 5.000](continente-5000.json) · [Archipiélago 5.000](archipielago-5000.json)

En el continente activo a 10.000 a�os quedaron 230 expedientes, 179 olvidados y 11 en recuperaci�n reciente. Hubo 2.475 versiones y 1.192 transiciones de recuperaci�n. Los museos contabilizaron 1.636.890 visitas atribuibles a tradiciones durante toda la trayectoria. Hubo 47.030 personajes, 105.094 acontecimientos emitidos, 26.061 entradas causales y un guardado de 13.291.554 B. Se midieron 366,60 MiB de heap y 635,63 MiB de RSS durante el avance, y 1.511.536 KiB de pico de proceso incluyendo persistencia. La codificaci�n tom� 7,27 s. El productor anual tuvo p95 de 0,924 ms. Al corte segu�an sin operar las obras, con 24 cerradas, siete destruidas y dos inconclusas. Una corrida natural a 20.000 a�os qued� fuera de la bater�a, dado el coste de avance y memoria de las pruebas largas. [Continente activo a 10.000](continente-10000.json)

## Pruebas dirigidas

`node --test test/*.test.cjs` ejecutó 86 pruebas con éxito. La cobertura de Fase X incluye identidad y absorción, olvido, recuperación por ruta, traslado y regreso efectivo de una escuela, diferencia entre financiación y ocupación, encuentro con contacto, unicidad del Emperador después de guardar, determinismo, sombra y V1. Las pruebas dirigidas de biblioteca y encuentros ejercitan trayectorias que no se exigen a todas las semillas naturales. El [smoke test de Brave con perfil temporal](navegador.json) verificó buscador, favorito, fichas, enlaces causales y persistencia en navegador real.
