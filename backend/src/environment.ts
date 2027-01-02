/**
 * Settings the backend runs on. Every one is an environment variable of the
 * container, and each is read when it is needed rather than at import time: a
 * value that is absent should fail the request that wanted it instead of the
 * whole module.
 */
export type Environment = {
  /** The game's Postgres connection string. */
  readonly databaseUrl: string;

  /** Key this site's session tokens are signed with. */
  readonly jwtSecret: string;
};

/** Reads one setting, refusing a value that is absent or blank. */
function readSetting(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

/** Reads the settings every request needs. */
export function readEnvironment(): Environment {
  return {
    databaseUrl: readSetting('DATABASE_URL'),
    jwtSecret: readSetting('JWT_SECRET'),
  };
}

/** The secret used to verify registration challenges with Cloudflare. */
export function readTurnstileSecret(): string {
  return readSetting('TURNSTILE_SECRET_KEY');
}

/** Where the game's HTTP API is, and the key its `/web` routes take. */
export type GameApiSettings = {
  /** Base URL of the game's HTTP API, without a trailing slash. */
  readonly url: string;

  /** Key shared with the game's HTTP API (its `WEB_SERVICE_KEY`). */
  readonly serviceKey: string;
};

/**
 * Reads the game API's settings. The URL defaults to the API's in-cluster
 * Service, since both deployments run on the same k3s node; the key has no
 * default, so a deployment without one fails only the routes that need it.
 */
export function readGameApiSettings(): GameApiSettings {
  const url = process.env.MGO2_API_URL?.trim() || 'http://mgo2-http.mgo2.svc.cluster.local';

  return {
    url: url.replace(/\/+$/, ''),
    serviceKey: readSetting('MGO2_SERVICE_KEY'),
  };
}
