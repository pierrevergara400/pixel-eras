# Arquitectura regional

Los bloques de 16 × 16 asignan cada casilla a un ID estable mediante fila y columna. La geometría funciona en continentes e islas y no requiere nuevo mapa por casilla. Los bloques mixtos agregan observaciones terrestres y excluyen agua de sus medias. Un bloque puede cruzar ríos o cuencas y expresa una aproximación espacial.

La capa calcula inventario de suelo y bosque una vez y actualiza contadores con `setUse`. Cada año se visita el conjunto regional y se actualiza solo el quinto de IDs que corresponde. Las minas se guardan en un mapa disperso cuando se explotan. Las últimas 16 capturas por región almacenan enteros por mil cada 50 años. Las muestras de ciudad retienen la cosecha más reciente. Edificios y tesoros permanecen con su productor.

`off` conserva comportamiento previo, `shadow` mide candidatos sin efectos operativos y `active` aplica las familias elegidas. El esquema regional es 1. El disco conserva V2 con reglas 5 cuando la capa se activó. La geografía, reservas, firmas y referencias existentes se conservan al cargar.

[Modelo](../js/environment.js) · [Formato](../js/save.js).
