"""
Crea imágenes reales de prueba para las herramientas de imagen (packages/tools/tests/fixtures/).
- foto-grande.jpg: 1600×1200 con textura tipo foto (degradados + ruido), codificada por `sips`.
- esquinas.png: 40×20, cuadrantes de colores puros (rojo, verde / azul, amarillo) para comprobar giros.
- transparente.png: 20×20, mitad izquierda transparente y mitad derecha roja opaca.
Uso: python3 scripts/fixtures/make-image-fixtures.py
"""
import os, random, struct, subprocess, tempfile, zlib

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'packages', 'tools', 'tests', 'fixtures')

def bmp(w, h, pixel):
    row = (w * 3 + 3) & ~3
    data = bytearray()
    for y in range(h - 1, -1, -1):  # BMP va de abajo arriba
        line = bytearray()
        for x in range(w):
            r, g, b = pixel(x, y)
            line += bytes((b, g, r))
        data += line + b'\0' * (row - len(line))
    head = b'BM' + struct.pack('<IHHI', 54 + len(data), 0, 0, 54)
    info = struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, len(data), 2835, 2835, 0, 0)
    return head + info + bytes(data)

def png(w, h, pixel):
    raw = b''.join(b'\0' + b''.join(bytes(pixel(x, y)) for x in range(w)) for y in range(h))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))

def main():
    rnd = random.Random(42)
    clamp = lambda v: max(0, min(255, int(v)))
    def photo(x, y):
        n = rnd.randint(-28, 28)
        return (clamp(90 + x * 0.09 + n), clamp(120 + 60 * ((x // 160 + y // 160) % 2) + n), clamp(200 - y * 0.12 + n))
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, 'foto.bmp')
        open(src, 'wb').write(bmp(1600, 1200, photo))
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '90', src, '--out',
                        os.path.join(OUT, 'foto-grande.jpg')], check=True, capture_output=True)
    quad = lambda x, y: [(255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 255, 255), (255, 255, 0, 255)][(x >= 20) + 2 * (y >= 10)]
    open(os.path.join(OUT, 'esquinas.png'), 'wb').write(png(40, 20, quad))
    half = lambda x, y: (0, 0, 0, 0) if x < 10 else (255, 0, 0, 255)
    open(os.path.join(OUT, 'transparente.png'), 'wb').write(png(20, 20, half))
    print('fixtures de imagen creados')

main()
