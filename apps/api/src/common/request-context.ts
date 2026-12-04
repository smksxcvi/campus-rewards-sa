import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  requestId: string;
  sourceIp?: string;
}

/**
 * Request-scoped context for correlation IDs. Kept deliberately small: it must
 * never carry credentials, cookies or personal data.
 */
export const requestContext = new AsyncLocalStorage<RequestContext>();

export function currentRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

export function currentSourceIp(): string | undefined {
  return requestContext.getStore()?.sourceIp;
}
