import {
  Field,
  HttpManifest,
  QueryParameter,
  Header,
  HttpMethod,
} from '../types/manifest.types';
import { ParsedCurl } from '../parsers/curl.parser';

/**
 * Custom error for manifest building failures
 */
export class ManifestBuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ManifestBuildError';
  }
}

/**
 * Builds a strongly-typed HTTP Manifest from parsed cURL data
 */
export class ManifestBuilder {
  /**
   * Builds a complete HTTP Manifest
   * @param parsedCurl - Parsed cURL command data
   * @returns Strongly-typed HTTP Manifest
   */
  build(parsedCurl: ParsedCurl): HttpManifest {
    const name = this.generateName(parsedCurl.path, parsedCurl.method);
    const queryParameters = this.buildQueryParameters(parsedCurl.queryParams);
    const headers = this.buildHeaders(parsedCurl.headers);
    const body = this.buildBody(parsedCurl.body, parsedCurl.headers);

    return {
      name,
      method: parsedCurl.method,
      url: parsedCurl.url,
      path: parsedCurl.path,
      queryParameters,
      headers,
      body,
    };
  }

  /**
   * Generates a descriptive name for the manifest
   */
  private generateName(path: string, method: HttpMethod): string {
    const pathParts = path.split('/').filter(part => part.length > 0);
    
    if (pathParts.length === 0) {
      return `${method} Root`;
    }

    // Create a readable name from the path
    const resourceName = pathParts
      .map(part => {
        if (part.startsWith(':') || part.startsWith('{')) {
          return 'Item';
        }
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join(' ');

    return `${method} ${resourceName}`;
  }

  /**
   * Builds query parameters with field types
   */
  private buildQueryParameters(queryParams: Map<string, string[]>): QueryParameter[] {
    const parameters: QueryParameter[] = [];

    queryParams.forEach((values, name) => {
      const firstValue = values[0] || '';
      parameters.push({
        name,
        values,
        field: this.inferFieldType(firstValue),
      });
    });

    return parameters;
  }

  /**
   * Builds headers array
   */
  private buildHeaders(headersMap: Map<string, string>): Header[] {
    const headers: Header[] = [];

    headersMap.forEach((value, name) => {
      headers.push({ name, value });
    });

    return headers;
  }

  /**
   * Builds the body schema from JSON string
   */
  private buildBody(
    bodyString: string | null,
    headers: Map<string, string>
  ): HttpManifest['body'] {
    if (!bodyString) {
      return undefined;
    }

    // Determine content type
    const contentType = headers.get('Content-Type') || 'application/json';

    // Parse JSON body and convert to Field schema
    try {
      const bodyJson = JSON.parse(bodyString);
      const schema = this.jsonToField(bodyJson);

      return {
        contentType,
        schema,
      };
    } catch (error) {
      throw new ManifestBuildError(`Failed to parse JSON body: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Recursively converts JSON data to Field type system
   */
  private jsonToField(value: unknown): Field {
    // Null type
    if (value === null) {
      return { type: 'null' };
    }

    // String type
    if (typeof value === 'string') {
      return { type: 'string' };
    }

    // Number type
    if (typeof value === 'number') {
      return { type: 'number' };
    }

    // Boolean type
    if (typeof value === 'boolean') {
      return { type: 'boolean' };
    }

    // Array type - REQUIRES itemType
    if (Array.isArray(value)) {
      if (value.length === 0) {
        // Empty array - default to string items
        return {
          type: 'array',
          itemType: { type: 'string' },
        };
      }

      // Infer type from first element
      return {
        type: 'array',
        itemType: this.jsonToField(value[0]),
      };
    }

    // Object type - REQUIRES fields
    if (typeof value === 'object') {
      const fields: Record<string, Field> = {};

      for (const [key, val] of Object.entries(value)) {
        fields[key] = this.jsonToField(val);
      }

      return {
        type: 'object',
        fields,
      };
    }

    throw new ManifestBuildError(`Unsupported value type: ${typeof value}`);
  }

  /**
   * Infers field type from a string value
   * Used for query parameters
   */
  private inferFieldType(value: string): Field {
    // Try to parse as number
    if (!isNaN(Number(value)) && value.trim() !== '') {
      return { type: 'number' };
    }

    // Try to parse as boolean
    if (value.toLowerCase() === 'true' || value.toLowerCase() === 'false') {
      return { type: 'boolean' };
    }

    // Default to string
    return { type: 'string' };
  }
}
