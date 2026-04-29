import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL!;

let _client: ConvexHttpClient | null = null;

export function convex() {
  if (!_client) _client = new ConvexHttpClient(CONVEX_URL);
  return _client;
}

export function queryRef(name: string) {
  return makeFunctionReference<"query">(name);
}

export function mutationRef(name: string) {
  return makeFunctionReference<"mutation">(name);
}
