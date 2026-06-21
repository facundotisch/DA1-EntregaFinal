# Guía Paso a Paso para Migrar/Subir el Proyecto a otro Repositorio Git

Esta guía te guiará para subir todo el código actual (incluyendo las modificaciones locales y nuevos archivos) a un nuevo repositorio remoto en plataformas como GitHub, GitLab o Bitbucket.

---

## Paso 1: Abrir la Terminal en el Directorio del Proyecto
Asegurá de estar posicionado en la carpeta raíz del proyecto:
```bash
cd "c:\Users\rdtis\OneDrive\Desktop\Facultad Facundo\Materias\Desarrollo de app 1\desarrollo_lote"
```

---

## Paso 2: Crear el nuevo repositorio en tu plataforma (GitHub / GitLab)
1. Entrá a tu cuenta de GitHub (o la plataforma que utilices).
2. Creá un nuevo repositorio vacío (presioná **New**).
3. Escribí el nombre del repositorio.
4. **IMPORTANTE:** No selecciones ninguna opción para inicializar el repositorio (no agregues README, ni .gitignore, ni licencia por defecto), ya que el proyecto local ya cuenta con su propia configuración y archivos.
5. Copiá la URL del repositorio remoto (ej. `https://github.com/tu-usuario/tu-nuevo-repo.git`).

---

## Paso 3: Configurar el Repositorio Local

### Opción A: Reemplazar el repositorio remoto actual (Recomendado)
Si querés que el comando `origin` apunte a tu nuevo repositorio directamente:
```bash
# Cambia la URL del remoto "origin" a tu nuevo repositorio
git remote set-url origin https://github.com/tu-usuario/tu-nuevo-repo.git
```

### Opción B: Mantener el remoto actual y agregar uno nuevo
Si querés conservar el remoto original y añadir el nuevo como otra alternativa (ej. con el nombre `nuevo-remoto`):
```bash
git remote add nuevo-remoto https://github.com/tu-usuario/tu-nuevo-repo.git
```

*Podés validar que esté bien configurado corriendo el comando:*
```bash
git remote -v
```

---

## Paso 4: Preparar y Guardar los Cambios Locales
1. Añadí todos los archivos nuevos y modificados al área de preparación:
   ```bash
   git add .
   ```
2. Creá un commit guardando todos los cambios realizados (correcciones de pujas, navegación, contador, etc.):
   ```bash
   git commit -m "feat: implementacion completa de modulos 3, 4, 5 y ajustes de feedback"
   ```

---

## Paso 5: Renombrar la Rama Principal (si es necesario)
Asegurate de que tu rama local se llame `main` (el estándar moderno de GitHub):
```bash
git branch -M main
```

---

## Paso 6: Subir el Código al Nuevo Repositorio

* **Si elegiste la Opción A (reemplazar `origin`):**
  ```bash
  git push -u origin main
  ```

* **Si elegiste la Opción B (nuevo nombre de remoto):**
  ```bash
  git push -u nuevo-remoto main
  ```

*Nota: Si la plataforma te lo solicita, ingresá tu usuario y contraseña (o token de acceso personal si tenés la verificación en dos pasos activa en GitHub).*

¡Listo! Ya podés entrar a la URL de tu nuevo repositorio y verás toda la estructura cargada y lista para trabajar con tus compañeros.
