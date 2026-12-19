import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createPreset, createTool, FactoryError, validateFactory } from './factory.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const USAGE = `Uso:
  pnpm new:tool <id> --category <categoría> --title "<título>"
  pnpm new:preset <herramienta> <slug> --title "<título>"
  node packages/factory/src/cli.ts validate`;

function main(): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { category: { type: 'string' }, title: { type: 'string' } },
  });
  const [command, a, b] = positionals;
  if (command === 'tool' && a) {
    const file = createTool(root, {
      id: a,
      category: values.category ?? '',
      title: values.title ?? '',
    });
    console.log(`Creada: ${relative(root, file)}`);
  } else if (command === 'preset' && a && b) {
    const file = createPreset(root, { tool: a, slug: b, title: values.title ?? '' });
    console.log(`Creado: ${relative(root, file)} (estado NEEDS_REVIEW hasta tener fuente)`);
  } else if (command === 'validate') {
    const errors = validateFactory(root);
    for (const e of errors) console.error(`✗ ${e}`);
    if (errors.length) return 1;
    console.log('factory/ OK');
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
