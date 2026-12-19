import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { parseArgs } from 'node:util';
import {
  createPreset,
  createPresets,
  createSource,
  createTool,
  FactoryError,
  findRoot,
  loadFactory,
  publishablePresets,
  validateFactory,
} from './factory.ts';

const root = findRoot(import.meta.dirname);
const USAGE = `Uso:
  pnpm new:tool <id> --category <categoría> --title "<título>" [--needs-source]
  pnpm new:preset <herramienta> <slug> --title "<título>" [--description "<texto>"]
  pnpm new:presets <lote.json>   (lista de presets; todo o nada)
  pnpm new:source <id> --title "<título>" --publisher "<organismo>" --url <https://…> --quote "<extracto literal>"
  node packages/factory/src/cli.ts validate`;

function main(): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      category: { type: 'string' },
      title: { type: 'string' },
      description: { type: 'string' },
      'needs-source': { type: 'boolean' },
      publisher: { type: 'string' },
      url: { type: 'string' },
      quote: { type: 'string' },
    },
  });
  const [command, a, b] = positionals;
  const title = values.title ?? '';
  if (command === 'tool' && a) {
    const file = createTool(root, {
      id: a,
      category: values.category ?? '',
      title,
      needsSource: values['needs-source'] ?? false,
    });
    console.log(`Creada: ${relative(root, file)} (añade sus parámetros en "params")`);
  } else if (command === 'preset' && a && b) {
    const file = createPreset(root, { tool: a, slug: b, title, description: values.description });
    console.log(`Creado: ${relative(root, file)} (NEEDS_REVIEW hasta completarlo)`);
  } else if (command === 'presets' && a) {
    const list = JSON.parse(readFileSync(a, 'utf8'));
    const files = createPresets(root, list);
    console.log(`Creados ${files.length} presets`);
  } else if (command === 'source' && a) {
    const file = createSource(root, {
      id: a,
      title,
      publisher: values.publisher ?? '',
      url: values.url ?? '',
      quote: values.quote ?? '',
    });
    console.log(`Creada: ${relative(root, file)}`);
  } else if (command === 'validate') {
    const f = loadFactory(root);
    const errors = validateFactory(f);
    for (const e of errors) console.error(`✗ ${e}`);
    if (errors.length) return 1;
    const pub = publishablePresets(f).length;
    console.log(
      `factory/ OK · ${f.tools.length} herramientas · ${pub}/${f.presets.length} presets publicables`,
    );
  } else {
    console.error(USAGE);
    return 1;
  }
  return 0;
}

try {
  process.exitCode = main();
} catch (e) {
  console.error(e instanceof FactoryError ? `Error: ${e.message}` : e);
  process.exitCode = 1;
}
