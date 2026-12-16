# Auditoría ambiental

| Autoridad canónica | Unidad o escala | Productor, vigencia y consumidores |
| --- | --- | --- |
| `w.elev`, `moist`, `temp`, `biome`, `land`, `coast`, `river`, `flow` | Índices relativos de altura, humedad y calor. Bioma y masa son códigos. `river` es casilla siguiente o `-1`. `flow` es un índice entero acotado a 255. | `world` genera y guarda. `paths`, territorio, puerto y render consultan estas capas. La fase ambiental conserva su geometría. |
| `w.food`, `c.food`, `c.cap` | Productividad base por casilla, agregado territorial y capacidad teórica de residentes. | Geografía y territorio alimentan el cálculo de ciudad. Era, recursos, cultura e inventos modifican capacidad. `econStep` calcula el grano realizado. |
| `land.use`, `owner`, `road`, `traffic` | Códigos de uso, ID de ciudad, nivel de camino y tráfico simulado. | `build`, conurbaciones y economía generan campos, barbechos, minas y paisaje. `setUse` registra cambios. Los caminos existentes conservan sus productores. |
| `w.res`, `c.res`, `f.res`, `imports` | Tipo de depósito por casilla y disponibilidad comercial por entidad. | Generación y territorio localizan reservas geológicas. La capa añade una cuenta operativa al hierro y cobre explotados. El mapa geológico conserva la procedencia. |
| `city.eco.p`, `n`, `sat`, `prosp` | Unidades abstractas de bienes por lustro, fracción de satisfacción y prosperidad. | `economy` consume cosecha, bosque, roca y mina. El productor existente distribuye excedentes a socios, hambre e ingresos de manufactura. |
| `harvestAt`, `ashfall`, `climate` | Multiplicador de cosecha, duración y severidad fraccional y episodios climáticos. | `economy`, `living`, `legends` y `modern` generan cosecha, ceniza y la crisis costera original. Se conservan sus efectos. |
| `pop`, `mix`, `ppl.nomads` | Personas, fracciones de cohortes cultura/fe y grupos en tránsito. | `peoples` transfiere residentes y conserva cohortes. La capa usa traslado con destino, y deja el tránsito y el abandono a sus productores existentes. |
| `invs`, `gold`, proyectos y carteras | Inventos registrados, monedas, objetivos y créditos. | `saga`, `knowledge`, `coin`, `merchants`, estrategia nacional e instituciones conservan su autoridad. El ambiente aporta exposición observada y coste de adaptación. |

[Geografía](../js/world.js) · [Economía](../js/economy.js) · [Usos](../js/build.js) · [Rutas](../js/paths.js) · [Movilidad](../js/peoples.js) · [Plan previo](../SIMSIM_EVOLUTION/05-MUNDO-VIVIENTE.md).
