import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APPS_DIR = ROOT / "Apps"
DIST_DIR = ROOT / "dist"
LEGACY_DIST_DIR = DIST_DIR / "store"
ARCHITECTURES = ("amd64", "arm", "arm64")
MANIFESTS = (
    "recommend-list.json",
    "supported-languages.json",
    "category-list.json",
    "store-config.json",
)
REQUIRED_FIELDS = ("id", "main", "port_map", "icon", "title", "category", "version")


def load_app(compose_path: Path) -> dict:
    result = subprocess.run(
        ["docker", "compose", "-f", str(compose_path), "config", "--format", "json"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    relative_path = compose_path.relative_to(ROOT).as_posix()
    if result.returncode != 0:
        raise RuntimeError(f"{relative_path}: docker compose config failed\n{result.stderr.strip()}")

    try:
        config = json.loads(result.stdout)
    except json.JSONDecodeError as error:
        raise RuntimeError(f"{relative_path}: invalid docker compose JSON output: {error}") from error

    metadata = config.get("x-casaos")
    if not isinstance(metadata, dict):
        raise RuntimeError(f"{relative_path}: missing top-level x-casaos metadata")

    missing = [field for field in REQUIRED_FIELDS if not metadata.get(field)]
    if missing:
        raise RuntimeError(f"{relative_path}: missing x-casaos fields: {', '.join(missing)}")

    app_id = metadata["id"]
    if not isinstance(app_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+", app_id):
        raise RuntimeError(f"{relative_path}: x-casaos.id must use reverse-domain style")

    if not isinstance(metadata["port_map"], str):
        raise RuntimeError(f"{relative_path}: x-casaos.port_map must be a quoted string")

    services = config.get("services", {})
    if metadata["main"] not in services:
        raise RuntimeError(f"{relative_path}: x-casaos.main does not match a service")

    architectures = metadata.get("architectures")
    if not isinstance(architectures, list) or not architectures:
        raise RuntimeError(f"{relative_path}: x-casaos.architectures must be a non-empty list")

    normalized_architectures = {str(architecture).lower() for architecture in architectures}
    unknown = normalized_architectures.difference(ARCHITECTURES)
    if unknown:
        raise RuntimeError(f"{relative_path}: unsupported architectures: {', '.join(sorted(unknown))}")

    return {
        "path": compose_path,
        "relative_path": relative_path,
        "architectures": normalized_architectures,
    }


def write_package(output_path: Path, apps: list[dict]) -> None:
    with zipfile.ZipFile(output_path, "w", zipfile.ZIP_DEFLATED) as package:
        for app in apps:
            package.write(app["path"], app["relative_path"])
        for manifest in MANIFESTS:
            package.write(ROOT / manifest, manifest)
    print(f"{output_path.relative_to(ROOT)}: {len(apps)} apps")


def main() -> None:
    missing_manifests = [manifest for manifest in MANIFESTS if not (ROOT / manifest).is_file()]
    if missing_manifests:
        raise RuntimeError(f"missing store manifests: {', '.join(missing_manifests)}")

    compose_files = sorted(APPS_DIR.glob("*/docker-compose.yml"))
    if not compose_files:
        raise RuntimeError("no apps found under Apps/*/docker-compose.yml")

    apps = [load_app(compose_path) for compose_path in compose_files]
    DIST_DIR.mkdir(exist_ok=True)
    LEGACY_DIST_DIR.mkdir(exist_ok=True)

    write_package(DIST_DIR / "AppStore.zip", apps)
    write_package(LEGACY_DIST_DIR / "main.zip", apps)
    for architecture in ARCHITECTURES:
        compatible_apps = [app for app in apps if architecture in app["architectures"]]
        write_package(DIST_DIR / f"AppStore_{architecture}.zip", compatible_apps)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as error:
        print(f"error: {error}", file=sys.stderr)
        sys.exit(1)
