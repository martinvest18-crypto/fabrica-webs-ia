"""
Crea los JPEG reales de prueba de packages/tools/tests/fixtures/.
- La imagen la codifica `sips` (codificador JPEG de macOS), no nuestro código.
- Los metadatos se escriben con este script (implementación independiente de la herramienta).
- Después se comprueban con ImageIO de macOS (check-gps.swift), un lector independiente.
Uso: python3 scripts/fixtures/make-jpeg-fixtures.py
"""
import struct, subprocess, sys, os, tempfile

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'packages', 'tools', 'tests', 'fixtures')

def bmp(w, h):
    row = (w * 3 + 3) & ~3
    px = bytearray()
    for y in range(h):
        line = bytearray()
        for x in range(w):
            line += bytes(((x * 4) % 256, (y * 5) % 256, ((x + y) * 3) % 256))
        px += line + b'\0' * (row - len(line))
    head = b'BM' + struct.pack('<IHHI', 54 + len(px), 0, 0, 54)
    info = struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, len(px), 2835, 2835, 0, 0)
    return head + info + bytes(px)

def rational(n, d=1):
    return struct.pack('<II', n, d)

def exif_with_gps():
    """TIFF little-endian: IFD0 {Make, Model, Orientation=6, GPSInfo}, GPS IFD {lat/lon Madrid centro}."""
    make, model = b'Prueba\0', b'Camara de prueba\0'
    ifd0_entries = 4
    ifd0 = 8
    gps = ifd0 + 2 + ifd0_entries * 12 + 4
    gps_entries = 4
    data = gps + 2 + gps_entries * 12 + 4
    make_off = data
    model_off = make_off + len(make)
    lat_off = model_off + len(model)
    lon_off = lat_off + 24
    t = bytearray(b'II*\0' + struct.pack('<I', ifd0))
    t += struct.pack('<H', ifd0_entries)
    t += struct.pack('<HHII', 0x010F, 2, len(make), make_off)
    t += struct.pack('<HHII', 0x0110, 2, len(model), model_off)
    t += struct.pack('<HHIHH', 0x0112, 3, 1, 6, 0)
    t += struct.pack('<HHII', 0x8825, 4, 1, gps)
    t += struct.pack('<I', 0)
    t += struct.pack('<H', gps_entries)
    t += struct.pack('<HHI4s', 0x0001, 2, 2, b'N\0\0\0')
    t += struct.pack('<HHII', 0x0002, 5, 3, lat_off)
    t += struct.pack('<HHI4s', 0x0003, 2, 2, b'W\0\0\0')
    t += struct.pack('<HHII', 0x0004, 5, 3, lon_off)
    t += struct.pack('<I', 0)
    t += make + model
    t += rational(40) + rational(25) + rational(48, 10)
    t += rational(3) + rational(42) + rational(138, 10)
    return b'Exif\0\0' + bytes(t)

def seg(marker, payload):
    return bytes((0xFF, marker)) + struct.pack('>H', len(payload) + 2) + payload

XMP = (b'http://ns.adobe.com/xap/1.0/\0'
       b'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
       b'<rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="40,25.48N" '
       b'exif:GPSLongitude="3,42.138W"/></rdf:RDF></x:xmpmeta>')

def main():
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, 'base.bmp')
        open(src, 'wb').write(bmp(64, 48))
        plain = os.path.join(OUT, 'foto-sin-metadatos.jpg')
        subprocess.run(['sips', '-s', 'format', 'jpeg', src, '--out', plain], check=True, capture_output=True)
        subprocess.run(['sips', '-s', 'format', 'png', src, '--out', os.path.join(OUT, 'foto.png')],
                       check=True, capture_output=True)
    base = open(plain, 'rb').read()
    # Insertar tras SOI (+ APP0 si existe): EXIF con GPS, XMP con GPS y un comentario.
    pos = 2
    if base[2:4] == b'\xff\xe0':
        pos = 4 + struct.unpack('>H', base[4:6])[0]
    extra = seg(0xE1, exif_with_gps()) + seg(0xE1, XMP) + seg(0xFE, b'Comentario de prueba')
    open(os.path.join(OUT, 'foto-gps.jpg'), 'wb').write(base[:pos] + extra + base[pos:])
    open(os.path.join(OUT, 'foto-truncada.jpg'), 'wb').write((base[:pos] + extra + base[pos:])[:-200])
    print('fixtures creados en', os.path.normpath(OUT))

main()
