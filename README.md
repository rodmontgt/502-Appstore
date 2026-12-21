# 502 Appstore for ZimaOS/CasaOS

Tienda independiente de templates Docker compatible con el catálogo v2 de ZimaOS y con clientes v1 de ZimaOS 1.x/CasaOS.

Este proyecto no está afiliado ni respaldado por IceWhale, ZimaOS o CasaOS. Las aplicaciones y sus iconos conservan las atribuciones y licencias de sus respectivos autores.

## Importar la tienda

En ZimaOS, agrega esta URL en **Add community store**:

`https://appstore.502042.xyz/store.json`

El cliente descarga después `index.json` y los archivos de cada app desde el mismo dominio. No uses `index.json` como URL de importación.

## Estructura

- `Apps/<app>/docker-compose.yml`: definición de cada aplicación y sus metadatos `x-casaos`.
- `Apps/<app>/`: iconos y documentación de la app.
- `store-config.json`: identidad de la tienda.
- `supported-languages.json`: idiomas de los metadatos.
- `category-list.json`: categorías para la compatibilidad v1.
- `recommend-list.json`: apps recomendadas para la compatibilidad v1.
- `scripts/build_legacy_store.py`: valida las apps y genera los ZIP v1.
- `.github/workflows/publish-pages.yml`: genera el catálogo v2 con la acción oficial, crea los ZIP v1 y publica todo en GitHub Pages.
- `CNAME`: dominio personalizado utilizado en cada despliegue.

## Agregar una app

1. Crea `Apps/<nombre>/docker-compose.yml` con sus servicios Docker y un bloque raíz `x-casaos`.
2. Define como mínimo `id`, `version`, `architectures`, `main`, `port_map`, `icon`, `title` y `category`.
3. Agrega el icono en la carpeta de la app y usa una URL pública accesible durante el build en `x-casaos.icon`. La acción v2 republicará el asset bajo `https://appstore.502042.xyz`.
4. Actualiza las categorías y recomendaciones si es necesario.
5. Ejecuta `python scripts/build_legacy_store.py` para validar y generar los ZIP v1. El workflow ejecuta además `IceWhaleTech/build-appstore-action@v1` para generar el catálogo v2.

## Compatibilidad v1

- Fuente universal: `https://appstore.502042.xyz/AppStore.zip`
- Artefacto estándar: `https://appstore.502042.xyz/store/main.zip`
- Paquetes por arquitectura: `AppStore_amd64.zip`, `AppStore_arm.zip` y `AppStore_arm64.zip` bajo el mismo dominio.

## Migración desde ZimaOS_Apps

Las identidades anteriores `rodmontgt-zimaos-apps` y `com.rodmontgt.uptime-kuma` ya no recibirán actualizaciones desde esta tienda.

1. Respalda `/DATA/AppData/uptime-kuma/data`.
2. Desinstala Uptime Kuma desde la tienda anterior y retira la fuente anterior. Comprueba que el contenedor antiguo haya sido eliminado.
3. Importa `https://appstore.502042.xyz/store.json` e instala Uptime Kuma desde **502 Appstore for ZimaOS/CasaOS**.
4. El proyecto Compose pasa a `502-appstore-uptime-kuma`, pero se conservan `container_name: uptime-kuma` y la ruta `/DATA/AppData/uptime-kuma/data` para facilitar la migración. Si la nueva instalación no reutiliza los datos o la carpeta fue eliminada, restaura el respaldo en esa ruta y reinicia el contenedor.

## Apps incluidas

- [Uptime Kuma](Apps/502-appstore-uptime-kuma/README.md): monitoreo de sitios y servicios.
