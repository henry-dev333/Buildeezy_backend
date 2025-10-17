import { DataSource } from 'typeorm';
import { dataSourceOptions } from './dataSource';

export { dataSourceFactory };

async function dataSourceFactory() {
  const dataSource = new DataSource(dataSourceOptions);
  await dataSource.initialize();
  console.log('✅ Database connected successfully');
  return dataSource;
}
