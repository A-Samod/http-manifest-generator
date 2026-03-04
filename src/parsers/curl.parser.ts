import { HttpMethod } from '../types/manifest.types';

/**
 * Parsed cURL command data
 */
export interface ParsedCurl {
  method: HttpMethod;
  url: string;
  path: string;
  queryParams: Map<string, string[]>;
  headers: Map<string, string>;
  body: string | null;
}

/**
 * Custom error for cURL parsing failures
 */
export class CurlParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CurlParseError';
  }
}

/**
 * Parses a cURL command and extracts HTTP request information
 */
export class CurlParser {
  /**
   * Main parsing method
   * @param curlCommand - The cURL command string to parse
   * @returns Parsed cURL data
   * @throws CurlParseError if parsing fails
   */
  parse(curlCommand: string): ParsedCurl {
    const trimmed = curlCommand.trim();
    
    if (!trimmed.startsWith('curl')) {
      throw new CurlParseError('Command must start with "curl"');
    }

    const method = this.extractMethod(trimmed);
    const url = this.extractUrl(trimmed);
    const headers = this.extractHeaders(trimmed);
    const body = this.extractBody(trimmed);
    const { path, queryParams } = this.parseUrl(url);

    return {
      method,
      url,
      path,
      queryParams,
      headers,
      body,
    };
  }

  /**
   * Extracts the HTTP method from the cURL command
   */
  private extractMethod(curlCommand: string): HttpMethod {
    const methodMatch = curlCommand.match(/-X\s+(\w+)|--request\s+(\w+)/i);
    
    if (methodMatch) {
      const method = (methodMatch[1] || methodMatch[2]).toUpperCase();
      return this.validateMethod(method);
    }

    // Check if -d or --data is present (implies POST)
    if (/-d\s|--data\s|--data-raw\s/.test(curlCommand)) {
      return 'POST';
    }

    // Default to GET
    return 'GET';
  }

  /**
   * Validates that the method is a valid HTTP method
   */
  private validateMethod(method: string): HttpMethod {
    const validMethods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
    
    if (validMethods.includes(method as HttpMethod)) {
      return method as HttpMethod;
    }
    
    throw new CurlParseError(`Invalid HTTP method: ${method}`);
  }

  /**
   * Extracts the URL from the cURL command
   */
  private extractUrl(curlCommand: string): string {
    const urlMatch = curlCommand.match(/(https?:\/\/[^\s'"]+)/);
    
    if (!urlMatch) {
      throw new CurlParseError('No valid URL found in cURL command');
    }

    return urlMatch[1];
  }

  /**
   * Extracts headers from the cURL command
   */
  private extractHeaders(curlCommand: string): Map<string, string> {
    const headers = new Map<string, string>();
    
    // Match -H 'Header: Value' or --header "Header: Value"
    const headerRegex = /(?:-H|--header)\s+['"]([^'"]+)['"]/g;
    let match;

    while ((match = headerRegex.exec(curlCommand)) !== null) {
      const headerLine = match[1];
      const colonIndex = headerLine.indexOf(':');
      
      if (colonIndex > 0) {
        const name = headerLine.substring(0, colonIndex).trim();
        const value = headerLine.substring(colonIndex + 1).trim();
        headers.set(name, value);
      }
    }

    return headers;
  }

  /**
   * Extracts the request body from the cURL command
   */
  private extractBody(curlCommand: string): string | null {
    // Match -d 'data' or --data "data" or --data-raw "data"
    const singleQuoteRegex = /(?:-d|--data|--data-raw)\s+'([^']+)'/;
    const singleMatch = curlCommand.match(singleQuoteRegex);
    
    if (singleMatch) {
      return this.unescapeJson(singleMatch[1]);
    }

    // Try double quotes - handle escaped characters including escaped quotes
    const doubleQuoteRegex = /(?:-d|--data|--data-raw)\s+"((?:[^"\\]|\\.)*)"/;
    const doubleMatch = curlCommand.match(doubleQuoteRegex);
    
    if (doubleMatch) {
      return this.unescapeJson(doubleMatch[1]);
    }

    return null;
  }

  /**
   * Parses a URL into path and query parameters
   */
  private parseUrl(url: string): { path: string; queryParams: Map<string, string[]> } {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname;
      const queryParams = new Map<string, string[]>();

      // Parse query parameters
      urlObj.searchParams.forEach((value, key) => {
        if (queryParams.has(key)) {
          queryParams.get(key)!.push(value);
        } else {
          queryParams.set(key, [value]);
        }
      });

      return { path, queryParams };
    } catch (error) {
      throw new CurlParseError(`Invalid URL format: ${url}`);
    }
  }

  /**
   * Unescapes JSON strings
   */
  private unescapeJson(str: string): string {
    return str
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t');
  }
}
