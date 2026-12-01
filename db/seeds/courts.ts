import type { DataSource } from 'typeorm';

const courts = [
  [1, 'Cancha Azogues'],
  [2, 'Cancha Cuenca'],
  [3, 'Cancha Biblian'],
  [4, 'Cancha Cañar'],
  [5, 'Cancha Loja'],
] as const;

export const seedCourts = async (dataSource: DataSource): Promise<void> => {
  for (const [id, name] of courts) {
    await dataSource.query(
      'INSERT INTO court (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
      [id, name],
    );
  }
};
