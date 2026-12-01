import { existsSync } from 'node:fs';
import { createDataSource } from './dataSource.ts';
import { seedCourts } from './seeds/courts.ts';

const envFile = new URL('.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

const variable = process.argv[2] === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
const url = process.env[variable];
if (!url) throw new Error(`Falta la variable ${variable}`);

const dataSource = await createDataSource(url).initialize();
try {
  const applied = await dataSource.runMigrations();
  await seedCourts(dataSource);
  console.log(`Migraciones aplicadas: ${applied.length}. Canchas sembradas.`);
} finally {
  await dataSource.destroy();
}
