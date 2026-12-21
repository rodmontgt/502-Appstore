# ZimaOS_Apps

Tienda de terceros de templates Docker para ZimaOS 1.x y CasaOS, inspirada en CasaOS-AppStore-Play.

## Estructura

- `Apps/<app>/docker-compose.yml`: definición de cada aplicación y sus metadatos `x-casaos`.
- `Apps/<app>/`: iconos y documentación de la app.
- `store-config.json`: identidad de la tienda.
- `supported-languages.json`: idiomas de los metadatos.
- `category-list.json`: categorías disponibles.
- `recommend-list.json`: apps recomendadas.
- `scripts/build_legacy_store.py`: valida las apps y genera los ZIP legados.
- `.github/workflows/publish-pages.yml`: valida y publica la tienda en GitHub Pages.

## Agregar una app

1. Crea `Apps/<nombre>/docker-compose.yml` con sus servicios Docker y un bloque raíz `x-casaos`.
2. Define como mínimo `id`, `architectures`, `main`, `port_map`, `icon`, `title` y `category`.
3. Agrega el icono en la carpeta de la app y usa su URL pública en `x-casaos.icon`. En GitHub Pages seguirá el patrón `https://rodmontgt.github.io/ZimaOS_Apps/Apps/<app>/<archivo>`.
4. Actualiza las categorías y recomendaciones si es necesario.
5. Ejecuta `python scripts/build_legacy_store.py`.

El script requiere Docker Compose y genera en `dist/` el paquete universal y los paquetes para `amd64`, `arm` y `arm64`.

## Publicar la tienda

El workflow publica los ZIP y los assets de `Apps/` en GitHub Pages al recibir cambios en `main`.

- Fuente universal: `https://rodmontgt.github.io/ZimaOS_Apps/AppStore.zip`
- Fuente `amd64`: `https://rodmontgt.github.io/ZimaOS_Apps/AppStore_amd64.zip`
- Fuente `arm`: `https://rodmontgt.github.io/ZimaOS_Apps/AppStore_arm.zip`
- Fuente `arm64`: `https://rodmontgt.github.io/ZimaOS_Apps/AppStore_arm64.zip`

Antes del primer despliegue, en GitHub abre **Settings > Pages > Build and deployment > Source** y selecciona **GitHub Actions**. Después agrega la URL universal, o la correspondiente a tu arquitectura, como fuente personalizada en la App Store de ZimaOS 1.x/CasaOS.

La activación de Pages y el primer despliegue están pendientes.

## Apps incluidas

- [Uptime Kuma](Apps/uptime-kuma/README.md): monitoreo de sitios y servicios.
