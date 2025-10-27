import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";

// Simple in-memory session storage
class SimpleSessionStorage {
  private storage: Map<string, any> = new Map();

  async storeSession(session: any) {
    this.storage.set(session.id, session);
  }

  async loadSession(id: string) {
    return this.storage.get(id);
  }

  async deleteSession(id: string) {
    this.storage.delete(id);
  }

  async deleteSessions(ids: string[]) {
    ids.forEach(id => this.storage.delete(id));
  }

  async findSessionsByShop(shop: string) {
    return Array.from(this.storage.values()).filter((s: any) => s.shop === shop);
  }
}

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.October25,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new SimpleSessionStorage() as any,
  isOnline: false,
});

export default shopify;
export const apiVersion = ApiVersion.October25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;