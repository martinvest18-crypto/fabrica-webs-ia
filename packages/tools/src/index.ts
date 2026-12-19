import { type Params, type ToolDefinition, ToolError, type ToolResult } from './engine.ts';
import { comprimirImagen } from './imagen/comprimir.ts';
import { convertirImagen } from './imagen/convertir.ts';
import { girarImagen } from './imagen/girar.ts';
import { recortarImagen } from './imagen/recortar.ts';
import { redimensionarImagen } from './imagen/redimensionar.ts';
import { metadatosFoto } from './metadatos-foto/index.ts';

export { type Params, type ToolDefinition, ToolError, type ToolResult };

/** Registro: id de factory/tools/<id>.json → implementación. */
export const TOOLS: Record<string, ToolDefinition> = {
  'metadatos-foto': metadatosFoto,
  'comprimir-imagen': comprimirImagen,
  'convertir-imagen': convertirImagen,
  'redimensionar-imagen': redimensionarImagen,
  'recortar-imagen': recortarImagen,
  'girar-imagen': girarImagen,
};

export async function runTool(id: string, input: Uint8Array, params: Params): Promise<ToolResult> {
  const tool = TOOLS[id];
  if (!tool) throw new ToolError(`Herramienta desconocida: ${id}.`);
  if (input.length === 0) throw new ToolError('El archivo está vacío.');
  if (input.length > tool.maxBytes)
    throw new ToolError(
      `El archivo es demasiado grande (máximo ${Math.round(tool.maxBytes / 1048576)} MB).`,
    );
  return tool.run(input, params);
}
