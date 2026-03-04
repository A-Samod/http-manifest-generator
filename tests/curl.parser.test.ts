import { CurlParser, CurlParseError } from '../src/parsers/curl.parser';

describe('CurlParser', () => {
  let parser: CurlParser;

  beforeEach(() => {
    parser = new CurlParser();
  });

  describe('parse', () => {
    it('should parse a simple GET request', () => {
      const curl = "curl https://api.example.com/users";
      const result = parser.parse(curl);

      expect(result.method).toBe('GET');
      expect(result.url).toBe('https://api.example.com/users');
      expect(result.path).toBe('/users');
      expect(result.queryParams.size).toBe(0);
      expect(result.headers.size).toBe(0);
      expect(result.body).toBeNull();
    });

    it('should parse POST request with headers and body', () => {
      const curl = `curl -X POST https://api.example.com/search?q=test -H 'Authorization: Bearer token' -H 'Content-Type: application/json' -d '{"text":"hello"}'`;
      const result = parser.parse(curl);

      expect(result.method).toBe('POST');
      expect(result.url).toBe('https://api.example.com/search?q=test');
      expect(result.path).toBe('/search');
      expect(result.queryParams.get('q')).toEqual(['test']);
      expect(result.headers.get('Authorization')).toBe('Bearer token');
      expect(result.headers.get('Content-Type')).toBe('application/json');
      expect(result.body).toBe('{"text":"hello"}');
    });

    it('should parse query parameters correctly', () => {
      const curl = "curl 'https://api.example.com/search?q=test&limit=10&active=true'";
      const result = parser.parse(curl);

      expect(result.queryParams.size).toBe(3);
      expect(result.queryParams.get('q')).toEqual(['test']);
      expect(result.queryParams.get('limit')).toEqual(['10']);
      expect(result.queryParams.get('active')).toEqual(['true']);
    });

    it('should handle escaped JSON in body', () => {
      const curl = `curl -X POST https://api.example.com/data -d '{\\"name\\":\\"John\\",\\"age\\":30}'`;
      const result = parser.parse(curl);

      expect(result.body).toBe('{"name":"John","age":30}');
    });

    it('should detect POST method when -d flag is present', () => {
      const curl = `curl https://api.example.com/data -d '{"test":"value"}'`;
      const result = parser.parse(curl);

      expect(result.method).toBe('POST');
    });

    it('should parse PUT request', () => {
      const curl = "curl -X PUT https://api.example.com/users/123";
      const result = parser.parse(curl);

      expect(result.method).toBe('PUT');
      expect(result.path).toBe('/users/123');
    });

    it('should parse DELETE request', () => {
      const curl = "curl -X DELETE https://api.example.com/users/123";
      const result = parser.parse(curl);

      expect(result.method).toBe('DELETE');
    });

    it('should throw error for invalid command', () => {
      const invalidCurl = "wget https://example.com";
      
      expect(() => parser.parse(invalidCurl)).toThrow(CurlParseError);
      expect(() => parser.parse(invalidCurl)).toThrow('Command must start with "curl"');
    });

    it('should throw error when no URL is found', () => {
      const invalidCurl = "curl -H 'Header: Value'";
      
      expect(() => parser.parse(invalidCurl)).toThrow(CurlParseError);
      expect(() => parser.parse(invalidCurl)).toThrow('No valid URL found');
    });

    it('should handle multiple headers', () => {
      const curl = `curl https://api.example.com -H 'Accept: application/json' -H 'User-Agent: MyApp' -H 'X-Custom: value'`;
      const result = parser.parse(curl);

      expect(result.headers.size).toBe(3);
      expect(result.headers.get('Accept')).toBe('application/json');
      expect(result.headers.get('User-Agent')).toBe('MyApp');
      expect(result.headers.get('X-Custom')).toBe('value');
    });

    it('should parse --request flag for method', () => {
      const curl = "curl --request PATCH https://api.example.com/users/1";
      const result = parser.parse(curl);

      expect(result.method).toBe('PATCH');
    });

    it('should throw error for invalid HTTP method', () => {
      const curl = "curl -X INVALID https://api.example.com";
      
      expect(() => parser.parse(curl)).toThrow(CurlParseError);
      expect(() => parser.parse(curl)).toThrow('Invalid HTTP method');
    });

    it('should handle double-quoted JSON with escaped quotes (Fix #1)', () => {
      const curl = 'curl -X POST https://api.example.com/data -d "{\\"text\\":\\"hello\\"}"';
      const result = parser.parse(curl);

      expect(result.body).toBe('{"text":"hello"}');
      expect(result.method).toBe('POST');
    });

    it('should preserve repeated query parameters (Fix #3)', () => {
      const curl = "curl 'https://api.example.com/search?tag=a&tag=b&tag=c'";
      const result = parser.parse(curl);

      expect(result.queryParams.get('tag')).toEqual(['a', 'b', 'c']);
      expect(result.queryParams.size).toBe(1);
    });
  });
});
