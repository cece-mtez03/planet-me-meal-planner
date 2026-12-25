# Planet Me · Meal Planner — Firebase independiente

Versión estática para GitHub Pages con inicio de sesión de Google, Firestore, sincronización entre dispositivos y modo local. No modifica la aplicación principal Planet Me ni su proyecto Firebase.

## 1. Crear un proyecto aparte

En https://console.firebase.google.com/ crea un proyecto nuevo, por ejemplo Planet Me Meal Planner. No es necesario activar Google Analytics. En la configuración general del proyecto, registra una aplicación web (icono </>), y copia su objeto de configuración del SDK web.

Abre firebase-config.js y rellena los valores con el objeto de tu nueva aplicación. No utilices claves de cuentas de servicio ni credenciales de administrador. Los valores del SDK web son configuración pública del cliente; la protección de datos depende de Authentication y las reglas de Firestore.

## 2. Activar Google

En Authentication, pulsa Empezar y, bajo Sign-in method (Métodos de inicio de sesión), activa Google. Define el correo de asistencia solicitado.

En Authentication > Settings > Authorized domains, añade el dominio de GitHub Pages, por ejemplo cece-mtez03.github.io (sin https ni ruta). Si utilizas un dominio personalizado, autorízalo también.

## 3. Crear Firestore

En Firestore Database crea una base de datos en modo de producción. Elige la región que prefieras, si es posible una europea. En Rules (Reglas), sustituye las reglas por el contenido del archivo firestore.rules y pulsa Publish. No uses reglas de prueba que permitan acceso público.

Los menús de cada cuenta están en users/UID/planner/documento. Las reglas permiten acceder a esos documentos solo al usuario autenticado cuyo identificador coincide con UID.

## 4. Publicar en GitHub Pages

Descomprime el ZIP y sube su contenido a la raíz del repositorio (index.html, styles.css, ocr.js, firebase-config.js, firebase-sync.js, planet.png, fonts y resto de archivos). En Settings > Pages, elige Deploy from a branch, main y / (root). No hace falta compilar ni instalar paquetes.

## 5. Comprobar la conexión

1. Abre tu URL de GitHub Pages y pulsa Conectar Google.
2. Inicia sesión con tu cuenta. Añade un plato y sus ingredientes.
3. Comprueba que aparece «Sincronizado con Firebase» y que Firestore muestra los documentos bajo tu UID.
4. Abre la app desde otro navegador o dispositivo, inicia sesión con la misma cuenta y comprueba que ves el mismo menú y compra.
5. Con otra cuenta, verifica que no se ven tus datos.

Los cambios se conservan localmente también. Si se pierde Internet mientras tienes la sesión abierta, quedan pendientes hasta que vuelva la conexión. Los documentos se sincronizan por semana o menú guardado; si dos dispositivos modifican el mismo documento simultáneamente, prevalece la versión más reciente. No se sincronizan las preferencias de tema.

El historial de la versión sin login sigue en el navegador; después de iniciar sesión se puede copiar explícitamente desde el menú de cuenta, sin sobrescribir documentos existentes. No se transfieren datos locales de manera automática. Los datos se guardan por separado por cuenta en ese navegador; cerrar sesión no borra el caché del dispositivo.

La ventana emergente de Google requiere conexión y puede necesitar que el navegador permita ventanas emergentes. El OCR de imágenes/PDF requiere conexión para cargar las bibliotecas y necesita revisión. Las sugerencias de recetas por IA no están incluidas.

## Fuentes oficiales de configuración
- https://firebase.google.com/docs/web/setup
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/firestore/security/rules-conditions
