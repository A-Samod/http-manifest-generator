import { Router } from 'express';
import { ManifestController } from '../controllers/manifest.controller';

/**
 * Creates and configures manifest routes
 */
export function createManifestRoutes(): Router {
  const router = Router();
  const controller = new ManifestController();

  /**
   * POST /generate-manifest
   * Generates an HTTP Manifest from a cURL command
   */
  router.post('/generate-manifest', controller.generateManifest);

  return router;
}
