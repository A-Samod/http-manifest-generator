import { z } from 'zod';

/**
 * Zod schema for validating the incoming request to generate manifest
 */
export const GenerateManifestRequestSchema = z.object({
  curl: z.string()
    .min(1, 'cURL command cannot be empty')
    .refine(
      (val) => val.trim().startsWith('curl'),
      'Request must be a valid cURL command starting with "curl"'
    ),
});

/**
 * Type inferred from the Zod schema
 */
export type GenerateManifestRequest = z.infer<typeof GenerateManifestRequestSchema>;

/**
 * Validates the request payload
 * @param data - The request body to validate
 * @returns Validated and typed request data
 * @throws ZodError if validation fails
 */
export function validateGenerateManifestRequest(data: unknown): GenerateManifestRequest {
  return GenerateManifestRequestSchema.parse(data);
}
