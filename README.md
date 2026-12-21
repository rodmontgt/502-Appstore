# ZimaOS_Apps

Tienda de terceros de templates Docker compatible con el catálogo v2 de ZimaOS y con clientes v1 de ZimaOS 1.x/CasaOS.

## Estructura

- `Apps/<app>/docker-compose.yml`: definición de cada aplicación y sus metadatos `x-casaos`.
- `Apps/<app>/`: iconos y documentación de la app.
- `store-config.json`: identidad de la tienda.
- `supported-languages.json`: idiomas de los metadatos.
- `category-list.json`: categorías para la compatibilidad v1.
- `recommend-list.json`: apps recomendadas para la compatibilidad v1.
- `scripts/build_legacy_store.py`: valida las apps y genera los ZIP v1.
- `.github/workflows/publish-pages.yml`: genera el catálogo v2 con la acción oficial, crea los ZIP v1 y publica todo en GitHub Pages.

## Agregar una app

1. Crea `Apps/<nombre>/docker-compose.yml` con sus servicios Docker y un bloque raíz `x-casaos`.
2. Define como mínimo `id`, `version`, `architectures`, `main`, `port_map`, `icon`, `title` y `category`.
3. Agrega el icono en la carpeta de la app y usa su URL pública en `x-casaos.icon`. En GitHub Pages seguirá el patrón `https://rodmontgt.github.io/ZimaOS_Apps/Apps/<app>/<archivo>`.
4. Actualiza las categorías y recomendaciones si es necesario.
5. Ejecuta `python scripts/build_legacy_store.py` para validar y generar los ZIP v1. El workflow ejecuta además `IceWhaleTech/build-appstore-action@v1` para generar el catálogo v2.

## Importar la tienda

En ZimaOS, agrega esta URL en **Add community store**:

`https://rodmontgt.github.io/ZimaOS_Apps/store.json`

El cliente descarga después `index.json` y los archivos de cada app desde la misma base URL. No uses `index.json` como URL de importación.

Para clientes v1 se mantiene la fuente universal:

`https://rodmontgt.github.io/ZimaOS_Apps/AppStore.zip`

También se publica el artefacto v1 estándar en `https://rodmontgt.github.io/ZimaOS_Apps/store/main.zip` y paquetes por arquitectura en `AppStore_amd64.zip`, `AppStore_arm.zip` y `AppStore_arm64.zip`.

GitHub Pages está configurado con **Source: GitHub Actions**. Cada cambio relevante en `main` valida y publica nuevamente la tienda.

## Apps incluidas

- [Uptime Kuma](Apps/uptime-kuma/README.md): monitoreo de sitios y servicios.
