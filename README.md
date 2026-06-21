# Loté - Guía de Inicialización para el Equipo

Esta guía explica paso a paso cómo levantar el proyecto desde cero (XAMPP, dependencias npm, base de datos) y cómo validar todos los flujos clave del TPO.

---

## 🚀 1. Configuración Inicial (Paso a Paso)

### Paso A: XAMPP (Base de Datos)
1. Abrí **XAMPP Control Panel**.
2. Iniciá el servicio **Apache** y **MySQL**.
3. Asegurate de que MySQL esté corriendo en el puerto por defecto (`3306`).

### Paso B: Clonar y Configurar Entorno del Backend
1. Abrí una terminal en la carpeta raíz del proyecto (`desarrollo_lote`).
2. Entrá a la carpeta del backend y creá el archivo de configuración `.env`:
   ```bash
   cd backend
   # En Windows (PowerShell):
   copy .env.example .env
   ```
3. Editá el archivo `.env` recién creado en `backend/` si es necesario (por ejemplo, si tu MySQL de XAMPP tiene contraseña, configurala en `DB_PASSWORD`).

### Paso C: Instalar dependencias e Inicializar Base de Datos (Inyección de Datos)
1. Desde la carpeta `backend`, instalá las dependencias de Node.js:
   ```bash
   npm install
   ```
2. **Inyectá la estructura de tablas y todos los usuarios/productos de prueba**:
   - Si estás **dentro de la carpeta `backend`**:
     ```bash
     node scripts/setup-db.js
     ```
   - Si estás **en la carpeta raíz (`desarrollo_lote`)**:
     ```bash
     node backend/scripts/setup-db.js
     ```
   *(Este script borrará cualquier tabla vieja, creará las tablas según `schema.sql`, copiará imágenes de prueba e inyectará los usuarios y lotes demo desde `seed.sql`).*

### Paso D: Iniciar Servidor Backend
Iniciá el servidor en modo desarrollo (nodemon para recarga automática):
```bash
node node_modules/nodemon/bin/nodemon.js src/app.js
```
El servidor backend estará escuchando en `http://localhost:3006`.

---

## 📱 2. Configuración del Cliente Mobile

1. Abrí **otra** terminal en la raíz del proyecto y navega a la carpeta de la app:
   ```bash
   cd mobile
   npm install
   ```
2. Iniciá el Metro Bundler:
   ```bash
   npm start
   ```
3. **Conexión al backend (MUY IMPORTANTE)**:
   - **Emulador Android**: Se conectará automáticamente a `10.0.2.2:3006`.
   - **Celular físico o Emulador iOS**: Necesitás configurar la dirección IP local de tu computadora para que el celular pueda comunicarse con el servidor backend:
     1. Abrí una terminal y ejecutá: `ipconfig` (en Windows) o `ifconfig` (en macOS/Linux).
     2. Buscá tu dirección IPv4 local (generalmente es del tipo `192.168.X.X` o `10.0.X.X`).
     3. Abrí el archivo [mobile/src/config/api.js](file:///c:/Users/rdtis/OneDrive/Desktop/Facultad%20Facundo/Materias/Desarrollo%20de%20app%201/desarrollo_lote/mobile/src/config/api.js) en tu editor.
     4. Modificá la constante `LOCAL_IP` colocándole tu dirección IP local. Por ejemplo:
        ```javascript
        const LOCAL_IP = '192.168.1.52'; // Colocá tu IP local aquí
        ```
     5. Asegurate de que tanto tu computadora como tu celular físico estén conectados a la **misma red Wi-Fi**.

---

## 📧 3. Simulación de Emails (Olvidé mi contraseña, liquidaciones, etc.)

> ⚠️ **IMPORTANTE**: El envío de correos reales **no está activo** (los correos de liquidación, restablecimiento de contraseña, etc. fallarán en enviar o usarán configuraciones demo).
> 
> **¿Cómo lo probamos?**: Todo se simula y se imprime directamente en la **consola de la terminal del backend**. Por ejemplo, cuando un usuario pide restablecer su contraseña, el enlace de recuperación con el token aparecerá impreso en los logs de la terminal del backend. Copiá ese enlace y pegalo en el navegador para continuar.

---

## 🛠️ 4. Flujos Clave para Probar en el Trabajo

Usá los siguientes usuarios demo (todos con la contraseña **`Demo1234!`**):

### A. Matriz de Usuarios Disponibles
| Usuario | Categoría | Estado / Medio de Pago | Qué flujo probar |
| :--- | :--- | :--- | :--- |
| `comun_pago@lote.app` | `comun` | Visa verificada | Puja normal en subastas comunes. Al hacer tu primer puja, se ejecuta el **ascenso automático** a `especial` (verificación de KYC + 1 puja). |
| `comun_sin_pago@lote.app` | `comun` | Sin tarjetas/cuentas | Intenta pujar. El sistema rebotará la puja y te exigirá registrar y verificar un medio de pago primero. |
| `plata_pago@lote.app` | `plata` | Tarjeta + Cuenta verificadas | Habilitado para ingresar y pujar en subastas categoría Plata. |
| `oro_pago@lote.app` | `oro` | Tarjeta USD verificada | Habilitado para pujar en subastas Oro (en dólares). Al ser Oro, se desactivan las reglas estrictas de incremento (+1% / +20%), permitiendo ofertar cualquier monto superior al líder. |
| `platino_pago@lote.app` | `platino` | 3 medios + 3 victorias | Máxima categoría. Pujas libres sin límites en cualquier sala. |
| `usuario_multado@lote.app` | `comun` | Visa (Multa activa) | Al intentar pujar en una subasta, el sistema rebotará la oferta e inhabilitará al usuario debido a que tiene una multa pendiente. |
| `usuario_bloqueado@lote.app`| `comun` | Visa (Multa vencida > 72h)| Al intentar iniciar sesión, el sistema rebotará el login. Su cuenta está en estado `blocked` (Instancia Judicial). |

### B. Carga de Artículos (6 Fotos + Documento)
1. Iniciá sesión con `comun_pago@lote.app`.
2. Dirigite a **Nueva Solicitud**.
3. Seleccioná un mínimo de **6 fotos** y subí **1 archivo/foto como documento de origen lícito**.
4. Completá el formulario y envialo. *Validá que no se arroje el error de límite de archivos.*

### C. Carrusel de Fotos y Zoom Modal
1. Entrá al detalle de cualquier producto (ej: Jarra de plata colonial).
2. Deslizá la foto principal o tocá las miniaturas para cambiar de imagen (estilo carrusel e-commerce).
3. Presioná sobre la foto principal para abrir el modal de zoom a pantalla completa. Usá gestos táctiles (pellizco) para acercar/alejar la imagen.

### D. Adjudicación y Compra Automática por la Empresa (TPO)
- El seed contiene una subasta llamada **"Subasta Especial Expirada (TPO Demo)"** con hora de cierre en el pasado.
- Ni bien entres a la app o al listado, el gatillador síncrono del backend cerrará esta subasta. Como no tuvo ofertas, la empresa (comprador ID `99`) la comprará automáticamente al precio base (TPO). Podés verificar la compra en el panel de administrador web (`http://localhost:3006/empleado/`).
