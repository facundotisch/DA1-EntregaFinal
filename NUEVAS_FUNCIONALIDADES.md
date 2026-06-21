# Nuevas Funcionalidades y Mejoras (Módulos 3, 4, 5 y Feedback)

Este documento detalla todas las nuevas características, reglas de negocio y correcciones aplicadas al sistema Loté tanto en el backend como en el frontend mobile.

---

## 1. Galería de Imágenes e Interacción Premium (Módulo 3)
* **Carrusel Horizontal de Lotes:** En la vista de detalle de la pieza (`AuctionDetailScreen`), ahora se dispone de un carrusel deslizante horizontal que renderiza hasta 6 fotos del artículo.
* **Miniaturas Interactivas:** Debajo de la imagen principal, se muestran miniaturas de las otras fotos. Al tocarlas, la imagen principal se desplaza suavemente al índice seleccionado.
* **Modal con Zoom Táctil:** Al presionar la imagen principal (que incluye un banner indicador de zoom), se abre un modal translúcido a pantalla completa que permite realizar zoom dinámico táctil nativo (`pinch-to-zoom` con dos dedos).

## 2. Flexibilidad en Subidas y Documentación de Origen (Módulo 5)
* **Soporte de KYC y Acreditación de Bienes:** Se incrementaron los límites de subida de archivos en el backend (`multerProducts.js`) para evitar el error `LIMIT_FILE_COUNT`.
* **Nuevos Límites:** 
  * Límite total de archivos en la solicitud: **20** archivos.
  * Fotos del producto: Máximo de **15** imágenes.
  * Documentación legal de origen: Máximo de **5** documentos.
* **Advertencia Policial:** La pantalla de carga de artículos muestra una advertencia explícita sobre las implicancias legales de declarar el origen lícito de la pieza y la aceptación del costo de devolución ($1,500) en caso de que sea rechazada en la revisión física.

## 3. Disparadores en Tiempo Real y Morosidad (Módulo 4)
* **Gatillado Síncrono:** Los procesos de cierre automático de subastas vencidas (`cerrarSubastasVencidas()`) y procesamiento de multas pendientes (`runFineJobs()`) se ejecutan de manera síncrona al consultar listados clave:
  * Catálogo y detalle de subastas.
  * Historial de actividades y pujas.
  * Listado de multas.
* **Adjudicación Inmediata:** Si una subasta vence y tiene ofertas, se adjudica al ganador al instante y se genera el recibo con 72 horas para abonar.
* **Compra por la Empresa (TPO):** Si una subasta vence desierta (sin pujas), la empresa la compra automáticamente al precio base usando la cuenta especial del sistema (ID `99`).
* **Multas y Suspensión:** 
  * Vencidas las 72 horas sin pago del lote, se genera una multa del 10%.
  * Vencidas otras 72 horas con la multa impaga, la cuenta se bloquea por completo (`blocked` - Instancia Judicial), impidiendo el inicio de sesión.

## 4. Concurrencia y Control Multisala (Módulo 3)
* **Control Multisala (WebSockets):** Al ingresar a la sala en vivo de una subasta, el backend desconecta la sesión previa de cualquier otra subasta en la que haya estado el usuario y desactiva su registro en la tabla `sesiones_subasta` (`activa = 0`). Ningún usuario puede participar ni escuchar eventos de múltiples salas en vivo al mismo tiempo.

## 5. Validación de Medios de Pago y Reglas de Pujas (Módulo 3)
* **Verificación Obligatoria:** Para poder ofertar, el medio de pago predeterminado del usuario debe contar con la marca de verificación en la base de datos (`verificado = 1`). Si no está verificado, no se le permite pujar.
* **Ofertas Libres (Oro/Platino):** Los usuarios de categoría **Oro** o **Platino** que oferten en subastas no se ven limitados por el incremento mínimo del **+1%** ni el máximo del **+20%**. Tienen libertad de ofertar montos menores de incremento.
* **Bloqueo de Pujas Menores:** A pesar de tener libertad de incremento, el sistema (tanto en frontend local como en backend) rechaza de forma estricta cualquier puja que sea igual o menor a la oferta líder actual (o al precio base si aún no hay ofertas), evitando anomalías de pujas por valores inferiores.

## 6. Corrección en el Flujo de Puja y Navegación
* **Navegación al Historial:** Se eliminó la redirección directa a la pantalla de compra ganada (`WonAuctionScreen`) tras colocar una puja. El botón ahora se llama **"Ver mis pujas"** y redirige al listado de **Actividades**.
* **Estado "Ganando":** En las actividades del usuario, la puja activa se renderiza en verde con la etiqueta **"Ganando"** y no mostrará el botón de facturación/pago hasta que el backend la declare ganadora oficial tras finalizar el período de la subasta.
* **Contador de Tiempo Inteligente:** Se mejoró la visualización del tiempo restante de la sala en vivo:
  * Más de 1 día: ej. `7d 4h 15m`.
  * Menos de 1 día: ej. `12h 30m 15s`.
  * Menos de 1 hora: ej. `45:12`.

---

## 7. Usuarios Demo Disponibles (Contraseña común: `Demo1234!`)
* `comun_pago@lote.app` (Categoría común con Visa verificada).
* `comun_sin_pago@lote.app` (Categoría común sin medio verificado, rebota al pujar).
* `especial_pago@lote.app` (Categoría especial con banco verificado).
* `plata_pago@lote.app` (Categoría plata con banco verificado).
* `oro_pago@lote.app` (Categoría oro con tarjeta en USD, permite ofertas libres).
* `platino_pago@lote.app` (Categoría platino con tarjeta verificada).
* `usuario_multado@lote.app` (Cuenta con multa activa no vencida, bloqueado de pujar).
* `usuario_bloqueado@lote.app` (Cuenta suspendida por morosidad vencida - Instancia Judicial).
