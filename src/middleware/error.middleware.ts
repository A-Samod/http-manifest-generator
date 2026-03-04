import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { CurlParseError } from '../parsers/curl.parser';
import { ManifestBuildError } from '../builders/manifest.builder';

/**
 * Standard error response structure
 */
interface ErrorResponse {
  error: {
    message: string;
    type: string;
    details?: unknown;
  };
}

/**
 * Global error handler middleware
 */
export function errorHandler(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Error occurred:', error);

  // Zod validation errors (400 Bad Request)
  if (error instanceof ZodError) {
    const errorResponse: ErrorResponse = {
      error: {
        message: 'Validation failed',
        type: 'ValidationError',
        details: error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message,
        })),
      },
    };
    res.status(400).json(errorResponse);
    return;
  }

  // cURL parsing errors (400 Bad Request)
  if (error instanceof CurlParseError) {
    const errorResponse: ErrorResponse = {
      error: {
        message: error.message,
        type: 'CurlParseError',
      },
    };
    res.status(400).json(errorResponse);
    return;
  }

  // Manifest building errors (422 Unprocessable Entity)
  if (error instanceof ManifestBuildError) {
    const errorResponse: ErrorResponse = {
      error: {
        message: error.message,
        type: 'ManifestBuildError',
      },
    };
    res.status(422).json(errorResponse);
    return;
  }

  // SyntaxError from express.json() for malformed JSON (400 Bad Request)
  if (error instanceof SyntaxError && 'body' in error) {
    const errorResponse: ErrorResponse = {
      error: {
        message: 'Invalid JSON in request body',
        type: 'SyntaxError',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
    };
    res.status(400).json(errorResponse);
    return;
  }

  // Generic errors (500 Internal Server Error)
  const errorResponse: ErrorResponse = {
    error: {
      message: 'An unexpected error occurred',
      type: 'InternalServerError',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    },
  };
  res.status(500).json(errorResponse);
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      message: `Route ${req.method} ${req.path} not found`,
      type: 'NotFoundError',
    },
  });
}

/**
 * Request logging middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });
  
  next();
}
