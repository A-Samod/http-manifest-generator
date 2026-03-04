import { ManifestBuilder } from '../src/builders/manifest.builder';
import { ParsedCurl } from '../src/parsers/curl.parser';

describe('ManifestBuilder', () => {
  let builder: ManifestBuilder;

  beforeEach(() => {
    builder = new ManifestBuilder();
  });

  describe('build', () => {
    it('should build a basic GET manifest', () => {
      const parsedCurl: ParsedCurl = {
        method: 'GET',
        url: 'https://api.example.com/users',
        path: '/users',
        queryParams: new Map(),
        headers: new Map(),
        body: null,
      };

      const manifest = builder.build(parsedCurl);

      expect(manifest.method).toBe('GET');
      expect(manifest.path).toBe('/users');
      expect(manifest.url).toBe('https://api.example.com/users');
      expect(manifest.name).toBe('GET Users');
      expect(manifest.queryParameters).toEqual([]);
      expect(manifest.headers).toEqual([]);
      expect(manifest.body).toBeUndefined();
    });

    it('should build manifest with query parameters', () => {
      const queryParams = new Map([
        ['q', ['test']],
        ['limit', ['10']],
        ['active', ['true']],
      ]);

      const parsedCurl: ParsedCurl = {
        method: 'GET',
        url: 'https://api.example.com/search',
        path: '/search',
        queryParams,
        headers: new Map(),
        body: null,
      };

      const manifest = builder.build(parsedCurl);

      expect(manifest.queryParameters).toHaveLength(3);
      
      const qParam = manifest.queryParameters.find(p => p.name === 'q');
      expect(qParam?.values).toEqual(['test']);
      expect(qParam?.field.type).toBe('string');

      const limitParam = manifest.queryParameters.find(p => p.name === 'limit');
      expect(limitParam?.field.type).toBe('number');

      const activeParam = manifest.queryParameters.find(p => p.name === 'active');
      expect(activeParam?.field.type).toBe('boolean');
    });

    it('should build manifest with headers', () => {
      const headers = new Map([
        ['Authorization', 'Bearer token123'],
        ['Content-Type', 'application/json'],
      ]);

      const parsedCurl: ParsedCurl = {
        method: 'POST',
        url: 'https://api.example.com/data',
        path: '/data',
        queryParams: new Map(),
        headers,
        body: null,
      };

      const manifest = builder.build(parsedCurl);

      expect(manifest.headers).toHaveLength(2);
      expect(manifest.headers).toContainEqual({
        name: 'Authorization',
        value: 'Bearer token123',
      });
      expect(manifest.headers).toContainEqual({
        name: 'Content-Type',
        value: 'application/json',
      });
    });

    it('should build body schema with primitive types', () => {
      const bodyString = JSON.stringify({
        name: 'John',
        age: 30,
        active: true,
      });

      const parsedCurl: ParsedCurl = {
        method: 'POST',
        url: 'https://api.example.com/users',
        path: '/users',
        queryParams: new Map(),
        headers: new Map([['Content-Type', 'application/json']]),
        body: bodyString,
      };

      const manifest = builder.build(parsedCurl);

      expect(manifest.body).toBeDefined();
      expect(manifest.body?.contentType).toBe('application/json');
      expect(manifest.body?.schema.type).toBe('object');
      
      if (manifest.body?.schema.type === 'object') {
        expect(manifest.body.schema.fields.name.type).toBe('string');
        expect(manifest.body.schema.fields.age.type).toBe('number');
        expect(manifest.body.schema.fields.active.type).toBe('boolean');
      }
    });

    it('should build body schema with nested objects', () => {
      const bodyString = JSON.stringify({
        user: {
          name: 'John',
          email: 'john@example.com',
        },
      });

      const parsedCurl: ParsedCurl = {
        method: 'POST',
        url: 'https://api.example.com/data',
        path: '/data',
        queryParams: new Map(),
        headers: new Map(),
        body: bodyString,
      };

      const manifest = builder.build(parsedCurl);

      if (manifest.body?.schema.type === 'object') {
        const userField = manifest.body.schema.fields.user;
        expect(userField.type).toBe('object');
        
        if (userField.type === 'object') {
          expect(userField.fields.name.type).toBe('string');
          expect(userField.fields.email.type).toBe('string');
        }
      }
    });

    it('should build body schema with arrays', () => {
      const bodyString = JSON.stringify({
        tags: ['typescript', 'express', 'node'],
        scores: [95, 87, 92],
      });

      const parsedCurl: ParsedCurl = {
        method: 'POST',
        url: 'https://api.example.com/data',
        path: '/data',
        queryParams: new Map(),
        headers: new Map(),
        body: bodyString,
      };

      const manifest = builder.build(parsedCurl);

      if (manifest.body?.schema.type === 'object') {
        const tagsField = manifest.body.schema.fields.tags;
        expect(tagsField.type).toBe('array');
        
        if (tagsField.type === 'array') {
          expect(tagsField.itemType.type).toBe('string');
        }

        const scoresField = manifest.body.schema.fields.scores;
        expect(scoresField.type).toBe('array');
        
        if (scoresField.type === 'array') {
          expect(scoresField.itemType.type).toBe('number');
        }
      }
    });

    it('should build body schema with complex nested structure', () => {
      const bodyString = JSON.stringify({
        user: {
          name: 'John',
          addresses: [
            {
              street: '123 Main St',
              city: 'Boston',
            },
          ],
        },
      });

      const parsedCurl: ParsedCurl = {
        method: 'POST',
        url: 'https://api.example.com/users',
        path: '/users',
        queryParams: new Map(),
        headers: new Map(),
        body: bodyString,
      };

      const manifest = builder.build(parsedCurl);

      if (manifest.body?.schema.type === 'object') {
        const userField = manifest.body.schema.fields.user;
        expect(userField.type).toBe('object');

        if (userField.type === 'object') {
          expect(userField.fields.name.type).toBe('string');
          
          const addressesField = userField.fields.addresses;
          expect(addressesField.type).toBe('array');

          if (addressesField.type === 'array') {
            expect(addressesField.itemType.type).toBe('object');
            
            if (addressesField.itemType.type === 'object') {
              expect(addressesField.itemType.fields.street.type).toBe('string');
              expect(addressesField.itemType.fields.city.type).toBe('string');
            }
          }
        }
      }
    });

    it('should generate proper name for nested paths', () => {
      const parsedCurl: ParsedCurl = {
        method: 'GET',
        url: 'https://api.example.com/api/v1/users/profile',
        path: '/api/v1/users/profile',
        queryParams: new Map(),
        headers: new Map(),
        body: null,
      };

      const manifest = builder.build(parsedCurl);

      expect(manifest.name).toBe('GET Api V1 Users Profile');
    });

    it('should handle repeated query parameters (Fix #3)', () => {
      const queryParams = new Map([
        ['tag', ['typescript', 'express', 'node']],
      ]);

      const parsedCurl: ParsedCurl = {
        method: 'GET',
        url: 'https://api.example.com/search',
        path: '/search',
        queryParams,
        headers: new Map(),
        body: null,
      };

      const manifest = builder.build(parsedCurl);

      const tagParam = manifest.queryParameters.find(p => p.name === 'tag');
      expect(tagParam?.values).toEqual(['typescript', 'express', 'node']);
      expect(tagParam?.field.type).toBe('string');
    });
  });
});
