# CATÁLOGO de herramientas base y presets

Ideas, no compromisos. Sin volúmenes de búsqueda: la prioridad la decidirán los datos reales de Search Console (F5–F6).

**Marcas:**
- 📄 **Fuente** — necesita fuente oficial en `factory/sources/` (sin ella: `NEEDS_REVIEW`).
- ⚖️ **Licencia** — depende de una librería/códec/datos cuya licencia hay que comprobar (MIT/Apache/BSD; GPL/LGPL/AGPL solo con OK).
- Sin marca: lógica propia, sin datos de terceros.

Nombres de plataformas solo como referencia descriptiva ("tamaño para Instagram"), sin logos ni marcas en el diseño.

## 1. Imágenes
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Comprimir imagen | a 100 KB, 200 KB, 500 KB, 1 MB; para email; para formulario web | |
| Convertir formato | HEIC→JPG, WebP→PNG, PNG→JPG, AVIF→JPG, JPG→WebP | ⚖️ (decodificador HEIC/AVIF) |
| Redimensionar / recortar | tamaños por red social (perfil, portada, historia, publicación) | 📄 |
| Foto de carnet | DNI, pasaporte, visados por país (medida, fondo, posición de la cara) | 📄 |
| Quitar metadatos | quitar GPS, quitar todo el EXIF, ver EXIF | |
| Rotar / voltear | corregir orientación EXIF, girar 90° | |
| Marca de agua | texto, imagen, mosaico | |
| Favicon / iconos | favicon.ico, iconos PWA, apple-touch-icon | 📄 (medidas recomendadas) |
| Quitar fondo | retrato, producto | ⚖️ (modelo en navegador) |

## 2. PDF
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Unir PDF | unir 2, unir varios, ordenar páginas | ⚖️ |
| Dividir / extraer páginas | por rango, una por archivo | ⚖️ |
| Comprimir PDF | a 1 MB, a 2 MB, para sede electrónica | ⚖️, 📄 (límites de sedes) |
| Imágenes ↔ PDF | JPG a PDF, PDF a JPG/PNG | ⚖️ |
| Rotar / numerar páginas | numerar, girar todas | ⚖️ |
| Quitar metadatos PDF | autor, fechas | ⚖️ |

## 3. Texto (sin IA)
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Contador | palabras, caracteres, tiempo de lectura | |
| Límites de caracteres | título SEO, meta descripción, SMS | 📄 |
| Mayúsculas/minúsculas | tipo oración, título, MAYÚSCULAS | |
| Limpiar texto | quitar espacios dobles, saltos de línea, tildes | |
| Comparar textos | diferencias línea a línea | ⚖️ (librería diff) |
| Ordenar / quitar duplicados | líneas, alfabético | |

## 4. Redes sociales (sin IA)
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Contador con límite | límite de caracteres por plataforma y tipo de publicación | 📄 |
| Vista previa de recorte | zona segura de portada, avatar circular | 📄 |
| Fuentes de texto Unicode | negrita, cursiva para bio | |
| Generador de hashtags (manual) | ordenar, contar, quitar duplicados | |
| ❌ Excluido | generadores de capturas falsas de chats/perfiles | — |

## 5. Desarrolladores
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Formatear/validar | JSON, YAML, XML, CSV | ⚖️ |
| Codificar/decodificar | Base64, URL, HTML entities, JWT (solo leer) | |
| Hash | MD5, SHA-1, SHA-256 | 📄 (especificación) |
| Generadores | UUID v4/v7, contraseñas, lorem ipsum | 📄 (RFC UUID) |
| Expresiones regulares | probar regex, ejemplos comunes | |
| Conversores | timestamp Unix, colores HEX/RGB/HSL | |

## 6. Documentos (España primero)
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Validar identificador | DNI, NIE, CIF/NIF (letra de control) | 📄 |
| Validar IBAN | IBAN España, IBAN de otros países | 📄 |
| Calculadora de IVA | tipo general, reducido, superreducido; por país | 📄 |
| Factura simple (en local) | autónomo, con/sin IRPF | 📄 (retenciones) |
| Plantillas de carta | reclamación, baja de servicio | 📄 (si cita normativa) |

## 7. Juegos
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Sorteos | ruleta, sacar nombres, dados, moneda | |
| Generador de equipos | por número, por tamaño | |
| Marcadores/temporizadores | tabla de puntos, cronómetro de turno | |
| Pasatiempos | sopa de letras, bingo imprimible | ⚖️ (listas de palabras) |

## 8. E-commerce
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Imagen de producto | fondo blanco, medidas por marketplace | 📄 |
| Calculadora de margen | margen, markup, precio con IVA | 📄 (IVA) |
| Comisiones de plataforma | por marketplace/pasarela | 📄 |
| Código de barras / QR | EAN-13, QR de URL | ⚖️, 📄 (especificación EAN) |

## 9. Educación
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Calculadora de notas | media ponderada, nota necesaria | |
| Conversión de notas | entre sistemas/países | 📄 |
| Generador de fichas | tablas de multiplicar, operaciones | |
| Citas bibliográficas | APA, MLA, Chicago | 📄 (manual de estilo) |

## 10. Audio y vídeo
| Herramienta base | Presets de ejemplo | Marcas |
|---|---|---|
| Convertir audio | a MP3, a WAV, a OGG | ⚖️ (códecs) |
| Recortar audio/vídeo | tono de llamada, fragmento | ⚖️ |
| Comprimir vídeo | para email, para mensajería (límite de tamaño) | ⚖️, 📄 |
| Extraer audio de vídeo | MP4 a MP3 | ⚖️ |
| Vídeo para redes | formato vertical, duración máxima | 📄, ⚖️ |
