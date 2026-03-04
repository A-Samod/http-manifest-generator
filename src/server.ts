import express, { Express } from 'express';
import { createManifestRoutes } from './routes/manifest.routes';
import { errorHandler, notFoundHandler, requestLogger } from './middleware/error.middleware';

/**
 * Creates and configures the Express application
 */
function createApp(): Express {
  const app = express();

  // Middleware
  app.use(express.json()); 
  app.use(requestLogger); 

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API routes
  app.use('/', createManifestRoutes());

  // Error handlers
  app.use(notFoundHandler);
  app.use(errorHandler); 

  return app;
}

/**
 * Starts the server
 */
function startServer(): void {
  const app = createApp();
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

export { createApp, startServer };
