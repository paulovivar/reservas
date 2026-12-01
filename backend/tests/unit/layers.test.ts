import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const src = fileURLToPath(new URL('../../src/', import.meta.url));

/** Lo que cada capa no puede importar, según la estructura de plan.md. */
it.each([
  ['domain', /@nestjs|typeorm|express|\/(application|infrastructure|presentation)\//],
  ['application', /@nestjs|typeorm|express|\/(infrastructure|presentation)\//],
  ['infrastructure', /\/presentation\//],
  ['presentation', /\/infrastructure\//],
])('%s respeta la dirección de las dependencias', (layer, forbidden) => {
  const files = globSync(`${layer}/**/*.ts`, { cwd: src });
  expect(files.length).toBeGreaterThan(0);
  const violations = files.flatMap((file) =>
    readFileSync(join(src, file), 'utf8')
      .split('\n')
      .filter((line) => /(from|import) '/.test(line) && forbidden.test(line))
      .map((line) => `${file}: ${line}`),
  );
  expect(violations).toEqual([]);
});
