/**
 * Utility function to mark data as sensitive - use this in console.log statements
 * Example: console.log('User data:', { email: markAsSensitive('user@example.com'), name: 'John' })
 */
export function markAsSensitive<T>(value: T): { __sensitive: true; value: T } {
  return { __sensitive: true, value };
}

/**
 * Check if an object is marked as sensitive
 */
function isSensitiveData(obj: any): obj is { __sensitive: true; value: any } {
  return obj && typeof obj === "object" && obj.__sensitive === true;
}

/**
 * Get sanitized version of a sensitive value
 */
function getSanitizedValue(value: any): string {
  if (value === null || value === undefined) {
    return "[null]";
  }

  if (typeof value === "string") {
    if (value.length <= 4) {
      return "[redacted]";
    }
    // Show first 2 and last 2 characters, mask the rest
    return `${value.slice(0, 2)}***${value.slice(-2)}`;
  }

  if (typeof value === "number") {
    return "[redacted]";
  }

  if (typeof value === "object") {
    return "[object]";
  }

  return "[redacted]";
}

/**
 * Enhanced sanitize function that handles sensitive data markers
 */
export function sanitize<T>(obj: T): T {
  if (
    !process.env.ENV ||
    process.env.ENV === "LOCAL" ||
    process.env.ENV === "DEVELOPMENT"
  ) {
    return obj;
  }

  // Handle sensitive data markers
  if (isSensitiveData(obj)) {
    return getSanitizedValue(obj.value) as any;
  }

  // Handle primitive types
  if (!obj || typeof obj !== "object") {
    return obj;
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map((item) => {
      if (isSensitiveData(item)) {
        return getSanitizedValue(item.value);
      }
      if (item && typeof item === "object") {
        return sanitize(item);
      }
      return item;
    }) as any;
  }

  // Handle objects
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (isSensitiveData(v)) {
      out[k] = getSanitizedValue(v.value);
    } else if (v && typeof v === "object") {
      out[k] = sanitize(v as any);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}
