import { migrate } from "@varkaya/database/migrate";

let state: "not needed" | "running" | "current" | "failed" = "not needed";
/** Shown by the health check. */
export const databaseUpdateState = () => state;

/**
 * Applies the migrations that this version of the API needs, before it starts to answer.
 * Throws when that fails, so that the version which is already running stays in charge.
 */
export async function updateDatabase(): Promise<void> {
  state = "running";
  try {
    await migrate();
    state = "current";
    console.log("The database is up to date");
  } catch (err) {
    state = "failed";
    throw err;
  }
}
