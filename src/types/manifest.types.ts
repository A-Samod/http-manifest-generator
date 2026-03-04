/**
 * Strongly Typed HTTP Manifest System
 * 
 * This file implements a recursive type system that enforces compile-time guarantees:
 * - Array types MUST have itemType
 * - Object types MUST have fields
 * - Primitive types cannot have object-specific properties
 * - System is extensible for future types
 */

/**
 * Represents a string field
 */
export type StringField = {
  type: 'string';
  description?: string;
};

/**
 * Represents a number field
 */
export type NumberField = {
  type: 'number';
  description?: string;
};

/**
 * Represents a boolean field
 */
export type BooleanField = {
  type: 'boolean';
  description?: string;
};

/**
 * Represents a null field
 */
export type NullField = {
  type: 'null';
  description?: string;
};

/**
 * Represents an array field - REQUIRES itemType
 * TypeScript will error if itemType is missing
 */
export type ArrayField = {
  type: 'array';
  itemType: Field; // REQUIRED - enforced at compile time
  description?: string;
};

/**
 * Represents an object field - REQUIRES fields
 * TypeScript will error if fields is missing
 */
export type ObjectField = {
  type: 'object';
  fields: Record<string, Field>; // REQUIRED - enforced at compile time
  description?: string;
};

/**
 * Main Field type - discriminated union of all possible field types
 * This is recursive and allows nested structures
 */
export type Field =
  | StringField
  | NumberField
  | BooleanField
  | NullField
  | ArrayField
  | ObjectField;

/**
 * Represents an HTTP query parameter
 * Supports multiple values for the same parameter name
 */
export type QueryParameter = {
  name: string;
  values: string[];
  field: Field;
};

/**
 * Represents an HTTP header
 */
export type Header = {
  name: string;
  value: string;
};

/**
 * HTTP methods supported
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

/**
 * Complete HTTP Manifest structure
 */
export type HttpManifest = {
  name: string;
  method: HttpMethod;
  url: string;
  path: string;
  queryParameters: QueryParameter[];
  headers: Header[];
  body?: {
    contentType: string;
    schema: Field;
  };
};

/**
 * Type guard to check if a field is an ArrayField
 */
export function isArrayField(field: Field): field is ArrayField {
  return field.type === 'array';
}

/**
 * Type guard to check if a field is an ObjectField
 */
export function isObjectField(field: Field): field is ObjectField {
  return field.type === 'object';
}

/**
 * Type guard to check if a field is a primitive
 */
export function isPrimitiveField(field: Field): field is StringField | NumberField | BooleanField | NullField {
  return ['string', 'number', 'boolean', 'null'].includes(field.type);
}
