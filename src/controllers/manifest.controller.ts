import { Request, Response, NextFunction } from 'express';
import { ManifestService } from '../services/manifest.service';
import { validateGenerateManifestRequest } from '../validators/request.validator';

/**
 * Controller for manifest generation endpoints
 * Handles HTTP requests and responses
 */
export class ManifestController {
  private manifestService: ManifestService;

  constructor() {
    this.manifestService = new ManifestService();
  }

  /**
   * Handles POST /generate-manifest request
   * @param req - Express request object
   * @param res - Express response object
   * @param next - Express next function for error handling
   */
  generateManifest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Validate request body using Zod
      const validatedRequest = validateGenerateManifestRequest(req.body);

      // Call service to generate manifest
      const manifest = this.manifestService.generateManifest(validatedRequest.curl);

      // Return successful response
      res.status(200).json(manifest);
    } catch (error) {
      next(error);
    }
  };
}
