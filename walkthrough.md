# Resumen de Cambios - Adjudicación, Morosidad, Categorías y Sala en Vivo (Completo)

Se implementaron con éxito todas las funcionalidades pendientes de los Módulos 3, 4, 5 y la Evolución de Categoría del usuario.

---

## 1. Mapeo y Ficha de Objeto en Vivo (Módulo 3 y 5)
- **Galería Horizontal de Imágenes:** Modificada [AuctionDetailScreen.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/mobile/src/screens/auctions/AuctionDetailScreen.js) para renderizar un carrusel horizontal (`ScrollView` con paginado habilitado) que muestra las hasta 6 fotos del artículo.
- **Ficha Especial de Arte/Diseño:** Si el artículo tiene activada la marca `es_especial = 1`, la app despliega una sección detallada "Ficha Técnica Especial" con el artista, fecha de creación, historial, procedencia y curiosidades extraídos de `datos_relevantes` e `historia`.
- **Dueño Actual y Multipiezas:** Se exponen de manera visible los datos del dueño original de la pieza (`duenio_actual`) y la cantidad total de elementos constituyentes en caso de piezas compuestas (ej. *Juego de té 18 piezas*).
- **Acceso a Streaming en Vivo:** Incorporado un banner dinámico "Transmisión en Vivo" en [AuctionCatalogScreen.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias%20Desarrollo%20de%20app%201/desarrollo_lote/mobile/src/screens/auctions/AuctionCatalogScreen.js) que permite a cualquier usuario aprobado abrir la transmisión mediante el navegador del sistema o aplicación de streaming externa (`Linking.openURL`).

---

## 2. Motor de Pujas y Concurrencia (Módulo 3)
- **Control Multisala (WebSockets):** Al conectarse a una subasta, [auctionSocket.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/ws/auctionSocket.js) remueve al usuario de otras salas de subastas activas e inactiva sus registros anteriores en la tabla `sesiones_subasta` (`activa = 0`), impidiendo conexiones simultáneas.
- **Verificación Obligatoria de Medios de Pago:** En [paymentRules.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/services/paymentRules.js), se configuró que el medio de pago predeterminado deba tener `verificado = 1`. Si no lo tiene, se rechaza la oferta impidiendo que puje (el usuario queda en modo espectador).
- **Exclusiones para Categorías Oro/Platino:** Se modificó `validarPuja` en [auctions.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/utils/auctions.js) de modo que, si el usuario pujador posee categoría **Oro** o **Platino**, se desactivan los límites mínimos de incremento (+1%) y máximos (+20%), permitiéndole ofertar cualquier importe superior a la oferta líder.
- **checkout Directo:** Agregado un botón "Completar entrega y pago" en [ActivitiesScreen.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/mobile/src/screens/activities/ActivitiesScreen.js) para los lotes ganados, facilitando el pago inmediato y selección de logística.

---

## 3. Cierre de Subastas y Liquidación (Módulo 4)
- **Adjudicación al Ganador:** El servicio de cierre automático [auctionCloseService.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/services/auctionCloseService.js) marca la oferta más alta como ganadora (`ganador = 'si'`), cambia el estado del artículo a vendido (`disponible = 'no'`), crea un registro transaccional (`registroDeSubasta` con fecha límite de 72 horas) y dispara el correo de liquidación.
- **Notificación por Correo:** Se diseñó el mail de liquidación en [emailService.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/services/emailService.js) con el desglose del importe pujado, comisiones aplicadas (10%), cargos por envío según dirección declarada y recordatorio del plazo límite de 72 horas.
- **Compra Automática por Defecto:** Ante subastas desiertas (sin ofertas), la empresa adquiere automáticamente la pieza al valor base a través del cliente especial de la compañía (ID `99`).

---

## 4. Morosidad y Multas (Módulo 4)
- **Emisión de Multas e Inhabilitación:** En [fineService.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/services/fineService.js), si no se salda el pago en 72 horas, se aplica una multa del 10% del total de la oferta y se activa una inhabilitación automática que le impide acceder o pujar en otras subastas (gracias a la validación de multas activas en `tieneMultasPendientes`), pero le permite iniciar sesión para pagar.
- **Instancia Judicial (Bloqueo Total):** Cumplido un plazo extra de 72 horas para abonar la multa, el caso pasa a instancia judicial y se actualiza el estado de la cuenta a `'blocked'`, impidiendo el inicio de sesión del usuario.

---

## 5. Evolución Automática de Categorías
- **Algoritmo de Evolución:** Implementado en [categoryService.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/backend/src/services/categoryService.js) el análisis automático de:
  - *Diversidad de medios de pago:* Variedad de tipos de pago verificados (tarjeta, cuenta bancaria, cheque).
  - *Actividad:* Subastas participadas y ganadas.
- **Reglas de Ascenso:**
  - `comun`: Por defecto.
  - `especial`: >= 1 medio verificado + >= 1 puja.
  - `plata`: >= 2 tipos de medios + pujas en >= 3 subastas.
  - `oro`: >= 3 tipos de medios + (pujas en >= 5 subastas o >= 1 win).
  - `platino`: >= 3 tipos de medios + >= 3 subastas ganadas.
- **Gatillos Automáticos:** El proceso evalúa y promueve al cliente al instante tras añadir un medio de pago, realizar una puja, ganar una subasta o iniciar sesión.
