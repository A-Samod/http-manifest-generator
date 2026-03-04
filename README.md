# HTTP Manifest Generator

TypeScript-based Express API that converts a cURL command into a strongly typed HTTP manifest.

## Overview

This project was built for the interview challenge. It exposes a single endpoint:

- `POST /generate-manifest`

The API accepts a cURL command, parses the HTTP request details, and returns a schema-driven manifest describing:

- endpoint metadata
- query parameters
- headers
- request body schema

## Tech Stack

- TypeScript
- Express
- Zod
- Jest

## Assignment Alignment

This implementation covers the required criteria:

- Strict TypeScript configuration with `strict`, `noImplicitAny`, and `strictNullChecks`
- Strongly typed recursive field system using discriminated unions
- cURL parsing for method, URL, path, query params, headers, and JSON body
- Clean separation of controller, service, parser, builder, and domain types
- Runtime request validation with Zod
- Global error handling with appropriate HTTP status codes

Bonus items included:

- Unit tests for parser and manifest builder
- Basic request logging
- Path segment naming that handles parameter-like segments such as `:id` and `{id}`

## Setup

### Prerequisites

- Node.js 16 or higher
- npm

### Install

```bash
npm install
```

### Run in Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Run Production Build

```bash
npm start
```

### Run Tests

```bash
npm test
```

## API

### Endpoint

`POST /generate-manifest`

### Request Body

```json
{
  "curl": "curl -X POST https://api.example.com/search?q=test -H 'Authorization: Bearer token' -H 'Content-Type: application/json' -d '{\"text\":\"hello\"}'"
}
```

### Example Response

```json
{
  "name": "POST Search",
  "method": "POST",
  "url": "https://api.example.com/search?q=test",
  "path": "/search",
  "queryParameters": [
    {
      "name": "q",
      "values": ["test"],
      "field": {
        "type": "string"
      }
    }
  ],
  "headers": [
    {
      "name": "Authorization",
      "value": "Bearer token"
    },
    {
      "name": "Content-Type",
      "value": "application/json"
    }
  ],
  "body": {
    "contentType": "application/json",
    "schema": {
      "type": "object",
      "fields": {
        "text": {
          "type": "string"
        }
      }
    }
  }
}
```

## Architecture

### Project Structure

```text
src/
  builders/
    manifest.builder.ts
  controllers/
    manifest.controller.ts
  middleware/
    error.middleware.ts
  parsers/
    curl.parser.ts
  routes/
    manifest.routes.ts
  services/
    manifest.service.ts
  types/
    manifest.types.ts
  validators/
    request.validator.ts
  server.ts

tests/
  curl.parser.test.ts
  manifest.builder.test.ts
```

### Architectural Decisions

- Controllers are intentionally thin and only handle HTTP request/response concerns.
- Validation is performed at the boundary using Zod before business logic runs.
- The service layer orchestrates the workflow so controllers do not contain parsing or manifest-generation logic.
- cURL parsing is isolated from manifest building so parsing rules and output schema logic can evolve independently.
- Domain types live in `src/types/` to centralize the contract and enforce consistent compile-time guarantees across the app.
- Error handling is centralized in middleware so all failures produce consistent API responses.

### Request Processing Flow

1. The controller receives the HTTP request.
2. Zod validates the incoming payload.
3. The service orchestrates parsing and manifest generation.
4. The cURL parser extracts HTTP request details.
5. The manifest builder converts parsed data into the typed manifest.
6. Errors are handled by centralized middleware.

## Type Modeling Decisions

The core design uses a recursive discriminated union for manifest fields.

Primitive field types:

- `string`
- `number`
- `boolean`
- `null`

Complex field types:

- `array` requires `itemType`
- `object` requires `fields`

This design was chosen because the `type` property acts as a discriminant, allowing TypeScript to narrow each field safely at compile time.

It enforces the key constraints required by the assessment:

- `{ type: "array" }` is invalid because `itemType` is required
- `{ type: "object" }` is invalid because `fields` is required
- primitive fields cannot include object-only properties like `fields`

The model is recursive, which allows nested JSON bodies to be represented naturally:

- objects contain `fields` of type `Record<string, Field>`
- arrays contain an `itemType` which is itself a `Field`

This makes the schema system extensible because new field variants can be added as additional union members without changing the overall design.

## Error Handling

The API returns structured error responses.

- `400 Bad Request`
  - invalid request payload
  - malformed JSON request body
  - invalid cURL syntax
  - unsupported method
  - missing URL
- `422 Unprocessable Entity`
  - body exists but cannot be converted into a manifest schema
- `500 Internal Server Error`
  - unexpected failures

## Testing

Unit tests cover:

- cURL parsing behavior
- method detection
- header extraction
- JSON body extraction
- escaped double-quoted JSON payloads
- repeated query parameter preservation
- recursive body schema inference
- parser and builder error cases
