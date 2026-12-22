export const JWT_SECRET: string = process.env.JWT_SECRET ?? (() => {
  throw new Error("JWT_SECRET environment variable is required");
})();

// The example values are public in the repository, and whoever knows the secret can forge sign-ins.
export const isProduction = process.env.NODE_ENV === "production" || !!process.env.RAILWAY_ENVIRONMENT || !!process.env.RAILWAY_ENVIRONMENT_NAME;
if (isProduction && (JWT_SECRET.length < 32 || /change-me|generate-a-secure/i.test(JWT_SECRET))) {
  throw new Error("JWT_SECRET is an example value or shorter than 32 characters. Set a long random one (see .env.example).");
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

// Compared against when no account matches, so both login failures take equally long.
export const DUMMY_HASH = "$2a$12$aSSZx/G669BnrIFMWpUnXON8mhUmp7zy6/Y4w6JggmHQemgDWXl3W";

export const LOW_STOCK_THRESHOLD = 5;
