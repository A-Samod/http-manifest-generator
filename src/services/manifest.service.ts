import { HttpManifest } from '../types/manifest.types';
import { CurlParser } from '../parsers/curl.parser';
import { ManifestBuilder } from '../builders/manifest.builder';

/**
 * Service layer for manifest generation
 */
export class ManifestService {
  private curlParser: CurlParser;
  private manifestBuilder: ManifestBuilder;

  constructor() {
    this.curlParser = new CurlParser();
    this.manifestBuilder = new ManifestBuilder();
  }

  /**
   * Generates an HTTP Manifest from a cURL command
   * @param curlCommand - The cURL command string
   * @returns Strongly-typed HTTP Manifest
   */
  generateManifest(curlCommand: string): HttpManifest {
    // Parse the cURL command
    const parsedCurl = this.curlParser.parse(curlCommand);

    // Build the manifest from parsed data
    const manifest = this.manifestBuilder.build(parsedCurl);

    return manifest;
  }
}
