import { prisma, Prisma } from "@varkaya/database";
import { deliverEmail, PermanentError, type Mail } from "./email";
import { deliverWebhook, webhooksEnabled } from "./n8n";
import { notifyAdmins } from "./notify";

/**
 * Emails and messages to n8n are saved first and sent afterwards. A mail server that is down, or a restart in
 * the middle, then only delays them. Several copies of the API can work on the list without doing anything twice.
 */
type NewJob = { type: "email"; payload: Mail; expiresAt?: Date } | { type: "webhook"; payload: { path: string; body: Record<string, unknown> }; expiresAt?: Date };

export const emailJob = (payload: Mail, expiresAt?: Date): NewJob => ({ type: "email", payload, expiresAt });
export const webhookJob = (path: string, body: Record<string, unknown>): NewJob | null => (webhooksEnabled ? { type: "webhook", payload: { path, body } } : null);

/** Give the transaction of an order as "db", so that the order and its messages are saved together or not at all. */
export async function saveJobs(jobs: (NewJob | null)[], db: Prisma.TransactionClient = prisma) {
  const data = jobs.filter((j) => j !== null).map((j) => ({ type: j.type, payload: JSON.parse(JSON.stringify(j.payload)) as Prisma.InputJsonValue, expiresAt: j.expiresAt }));
  if (data.length) await db.job.createMany({ data });
}

/** Saves and starts at once. For use outside a transaction. */
export async function queue(...jobs: (NewJob | null)[]) {
  await saveJobs(jobs);
  startWaitingJobs();
}

const MAX_ATTEMPTS = 8;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const BATCH = 10;
/** 1, 3, 9, 27 minutes and so on, up to 6 hours. Together they cover a mail server that is down for a night. */
const retryDelay = (attempts: number) => Math.min(MINUTE * 3 ** (attempts - 1), 6 * HOUR);

interface JobRow { id: string; type: string; payload: unknown; attempts: number; expiresAt: Date | null }

async function run(job: JobRow) {
  try {
    if (job.expiresAt && job.expiresAt <= new Date()) throw new PermanentError("It ran out before it could be sent");
    if (job.type === "email") await deliverEmail(job.payload as Mail);
    else if (job.type === "webhook") {
      const { path, body } = job.payload as { path: string; body: Record<string, unknown> };
      await deliverWebhook(path, body, job.id);
    } else throw new PermanentError(`Unknown job type ${job.type}`);
    await prisma.job.deleteMany({ where: { id: job.id } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const final = err instanceof PermanentError || job.attempts >= MAX_ATTEMPTS;
    console.error(`${job.type} ${job.id} failed (attempt ${job.attempts}${final ? ", giving up" : ""}):`, message);
    await prisma.job.updateMany({
      where: { id: job.id },
      data: { lastError: message.slice(0, 500), lockedUntil: null, ...(final ? { failedAt: new Date() } : { runAt: new Date(Date.now() + retryDelay(job.attempts)) }) },
    });
    if (final && job.type === "email") {
      const { to, subject } = job.payload as Mail;
      await notifyAdmins({ type: "alert", title: "An email could not be sent", message: `"${subject}" to ${to}. Please check the address, or contact the customer another way.` });
    }
  }
}

/** Sends what is due. Returns how many it took. */
export async function runDueJobs(): Promise<number> {
  const now = new Date();
  const jobs = await prisma.$queryRaw<JobRow[]>`
    UPDATE "jobs" SET "attempts" = "attempts" + 1, "lockedUntil" = ${new Date(now.getTime() + 2 * MINUTE)}
    WHERE "id" IN (
      SELECT "id" FROM "jobs"
      WHERE "failedAt" IS NULL AND "runAt" <= ${now} AND ("lockedUntil" IS NULL OR "lockedUntil" < ${now})
      ORDER BY "runAt" LIMIT ${BATCH} FOR UPDATE SKIP LOCKED)
    RETURNING "id", "type", "payload", "attempts", "expiresAt"`;
  await Promise.all(jobs.map(run));
  return jobs.length;
}

/** Removes what has no use any more, so these tables do not grow for ever. */
export async function cleanUp(now = Date.now()) {
  const before = (days: number) => ({ lt: new Date(now - days * 24 * HOUR) });
  await prisma.rateLimitHit.deleteMany({ where: { resetAt: { lt: new Date(now) } } });
  await prisma.job.deleteMany({ where: { failedAt: before(30) } });
  await prisma.notification.deleteMany({ where: { read: true, createdAt: before(180) } });
}

let started = false;
let working: Promise<void> | null = null;
let again = false;
const timers: NodeJS.Timeout[] = [];

export function startWaitingJobs() {
  if (!started) return;
  if (working) {
    again = true;
    return;
  }
  working = (async () => {
    do {
      again = false;
      while ((await runDueJobs()) === BATCH && started);
    } while (again && started);
  })()
    .catch((err) => console.error("Background jobs failed:", err instanceof Error ? err.message : err))
    .finally(() => { working = null; });
}

export function startJobs() {
  started = true;
  startWaitingJobs();
  timers.push(setInterval(startWaitingJobs, 10_000), setInterval(() => void cleanUp().catch((err) => console.error("Clean-up failed:", err)), HOUR));
}

/** Resolves when the running jobs are finished. Waiting ones are sent by the next copy of the API. */
export async function stopJobs() {
  started = false;
  timers.splice(0).forEach(clearInterval);
  await working;
}
