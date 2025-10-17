import { loadEnv } from './config/env';

// Load ENV
loadEnv();

console.log("🚀 Running Node version:", process.version);


// Debug environment variables immediately after loading
console.log('ENV VARS ON STARTUP:', {
  twillioSid: process.env.TWILLIO_ACCOUNT_SID?.slice(0, 8) || 'MISSING',
  nodeEnv: process.env.NODE_ENV
});

import 'reflect-metadata';
import { dataSourceFactory } from './database';
import { setupApp } from './app';
import { firebaseMessagingFactory } from './services/firebase';
import { config } from './domain/token/key';
import { setupCronJobs } from './background/cron';
import { PaymentSchedulerService } from "./domain/milestone/payment-scheduler.service";

async function main() {
  try {
    const port = determinePort();
    const dataSource = await dataSourceFactory();
    
    const app = await initializeServices(dataSource);
    await startServer(app, port);
    
  } catch (err) {
    handleStartupError(err);
  }
}

function determinePort() {
  const portMap = {
    development: 8000,
    staging: 8001,
    production: 8002
  };
  return portMap[config.environment] || 8000;
}

async function initializeServices(
  dataSource: Awaited<ReturnType<typeof dataSourceFactory>>
) {
  const entityManager = dataSource.manager;
  const firebaseMessaging = firebaseMessagingFactory();

  // Initialize cron jobs with the dependencies
  setupCronJobs({ entityManager, firebaseMessaging });

  // Initialize the payment scheduler with Firebase messaging
  PaymentSchedulerService.initializeScheduler(entityManager, firebaseMessaging);
  console.log('Payment scheduler initialized with Firebase messaging');

  return setupApp({
    entityManager,
    firebaseMessaging,
  });
}

async function startServer(app: Awaited<ReturnType<typeof setupApp>>, port: number) {
  await app.listen({ host: '0.0.0.0', port });
  console.log(`✅ Server running on port ${port} in ${config.environment} mode`);
  return app;
}

function handleStartupError(err: unknown) {
  console.error('‼️ Critical startup failure', err);
  process.exit(2);
}

main();