# Checklist de Tareas - Subastas, Solicitudes, Cierre y Evolución de Categoría

- [x] **1. Base de Datos y Migración**
  - [x] Agregar columnas en `productos` table (`documento_origen`, `multipieza`, `cantidad_piezas`, `es_especial`) en `schema.sql`.
  - [x] Ejecutar script/consultas para aplicar las columnas en la DB actual.

- [x] **2. Acreditación de Origen y Multipiezas (Módulo 5)**
  - [x] Modificar `multerProducts.js` para usar `multer.fields` (fotos + documento legal).
  - [x] Modificar `itemController.js` para procesar y guardar `multipieza`, `cantidad_piezas`, `es_especial` y `documento_origen`.
  - [x] Modificar `NewItemScreen.js` en mobile para permitir subir el documento legal, marcar multipiezas (con número) y piezas especiales. Agregar banner de advertencia policial y obligatoriedad de la cláusula de costo de devolución.
  - [x] Modificar `ItemsScreen.js` en mobile para:
    - [x] Mostrar `motivo_rechazo` si está rechazado.
    - [x] Mostrar dirección de inspección física en `revision`.
    - [x] Diálogo de confirmación del costo de devolución ($1,500) en rechazo de condiciones.
    - [x] Mostrar pago liquidado a cuenta de cobro si está vendido.

- [x] **3. Reglas de Pujas y Sala en Vivo (Módulo 3)**
  - [x] Modificar `paymentRules.js` para exigir `verificado = 1` en cualquier medio de pago predeterminado antes de pujar.
  - [x] Modificar `auctionController.js` para:
    - [x] Retornar `duenio_actual`, `multipieza`, `cantidad_piezas` y `es_especial` en `getItem`.
    - [x] Retornar `historial_pujas` (cronológico inverso) en `buildSubastaDetail`.
    - [x] Renombrar subasta a `"Colección — [Nombre]"` dinámicamente si todos los productos del catálogo pertenecen a un solo dueño (mínimo 3 ítems).
  - [x] Modificar `auctionSocket.js` (backend) para implementar control multisala: desasociar socket de otras salas `auction:` y marcar otras sesiones del usuario como inactivas.
  - [x] Modificar `AuctionDetailScreen.js` en mobile para implementar galería horizontal de hasta 6 imágenes, ficha especial y mostrar dueño actual.
  - [x] Modificar `AuctionCatalogScreen.js` en mobile para agregar banner/botón de acceso al streaming en vivo (`streaming_url`).
  - [x] Modificar `AuctionRoomScreen.js` en mobile para:
    - [x] Implementar overlay UI Lock durante el procesamiento de la puja.
    - [x] Renderizar panel de historial de pujas en tiempo real.
    - [x] Mostrar ficha especial y cantidad de piezas si corresponde.
  - [x] Modificar `ActivitiesScreen.js` en mobile para renderizar botón "Completar entrega y pago" en subastas ganadas que redirija a `WonAuctionScreen`.

- [x] **4. Adjudicación, Liquidación y Morosidad (Módulo 4)**
  - [x] Modificar `auctionCloseService.js` para realizar la adjudicación automática al ganador (mayor puja) o compra automática por la empresa si queda desierta.
  - [x] Modificar `emailService.js` para enviar email de liquidación con desglose de costos y plazo de 72 horas.
  - [x] Modificar `fineService.js` para cambiar vencimiento de multa a 72 horas, y al vencer bloquear totalmente al usuario de los servicios (Instancia Judicial).

- [x] **5. Evolución Automática de Categoría**
  - [x] Crear `categoryService.js` con el algoritmo de ascenso de categoría por diversidad de pago y actividad.
  - [x] Integrar el gatillador de evolución en los flujos clave (bids, payment methods, login).
