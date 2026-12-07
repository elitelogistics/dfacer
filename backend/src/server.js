import app from './app.js';
import { config } from './config/env.js';

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log('======================================');
  console.log('       DNYF FACER API SERVER');
  console.log('======================================');
  console.log(`Environment: ${config.nodeEnv}`);
  console.log(`Port:        ${config.port}`);
  console.log(`Local API:   http://127.0.0.1:${config.port}`);
  console.log(`Health:      http://127.0.0.1:${config.port}/health`);
  console.log(`API v1:      http://127.0.0.1:${config.port}/api/v1`);
  console.log(`Supabase:    ${config.supabaseUrl ? 'Configured' : 'Not configured'}`);
  console.log('======================================');
});

function shutdown(signal) {
  console.log(`\n${signal}: shutting down DNYF Facer API...`);

  server.close(error => {
    if (error) {
      console.error(error);
      process.exit(1);
    }

    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
