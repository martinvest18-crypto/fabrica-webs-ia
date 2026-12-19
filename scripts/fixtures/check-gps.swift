// Lector independiente (ImageIO de macOS): imprime GPS, orientación y marca de cámara de cada archivo.
// Uso: swift scripts/fixtures/check-gps.swift <archivo.jpg>...
import Foundation
import ImageIO

for path in CommandLine.arguments.dropFirst() {
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
        let props = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [String: Any] else {
    print("\(path): no legible"); continue
  }
  let gps = props[kCGImagePropertyGPSDictionary as String] as? [String: Any]
  let tiff = props[kCGImagePropertyTIFFDictionary as String] as? [String: Any]
  let w = props[kCGImagePropertyPixelWidth as String] ?? "?"
  print("\(URL(fileURLWithPath: path).lastPathComponent): \(w)px gps=\(gps.map { "\($0[kCGImagePropertyGPSLatitude as String] ?? "?"),\($0[kCGImagePropertyGPSLongitude as String] ?? "?")" } ?? "no") orient=\(props[kCGImagePropertyOrientation as String] ?? "-") make=\(tiff?[kCGImagePropertyTIFFMake as String] ?? "-")")
}
