# Fixtures (archivos reales)

Generados con `python3 scripts/fixtures/make-jpeg-fixtures.py` (imagen codificada por `sips` de macOS;
metadatos escritos por el script). Comprobados con un lector independiente:
`swift scripts/fixtures/check-gps.swift packages/tools/tests/fixtures/*.jpg`.

- `foto-gps.jpg`: EXIF con GPS (40.418 N, 3.7038 W), orientación 6, marca/modelo; XMP con GPS; comentario.
- `foto-sin-metadatos.jpg`: salida directa de `sips` (sin GPS).
- `foto-truncada.jpg`: `foto-gps.jpg` sin los últimos 200 bytes.
- `foto.png`: la misma imagen en PNG (formato no admitido).

Imágenes para las herramientas de imagen: `python3 scripts/fixtures/make-image-fixtures.py`
(comprobadas con `sips -g pixelWidth -g pixelHeight -g hasAlpha`).

- `foto-grande.jpg`: 1600×1200, 1,16 MB, textura con ruido (caso difícil de comprimir).
- `esquinas.png`: 40×20, cuadrantes rojo | verde / azul | amarillo (para comprobar giros).
- `transparente.png`: 20×20, mitad izquierda transparente, mitad derecha roja.
- Los WebP se crean en el propio test con el codificador de Chromium.
