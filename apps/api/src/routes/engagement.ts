import { z } from "zod";
import { prisma } from "@varkaya/database";
import { DEFAULT_SETTINGS } from "../lib/default-content";
import { contactEmail, outfitPlanEmail } from "../lib/email";
import { createRouter, HttpError } from "../lib/http";
import { emailJob, queue } from "../lib/jobs";
import { notifyAdmins } from "../lib/notify";
import { messageLimiter } from "../middleware/rate-limit";

export const engagementRouter = createRouter();

const email = z.string().trim().toLowerCase().email().max(254);
const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  message: z.string().trim().min(10).max(1800),
});

/** Messages go to the address that is shown in the shop, unless the server is told otherwise. */
async function contactAddress(): Promise<string> {
  if (process.env.CONTACT_EMAIL) return process.env.CONTACT_EMAIL;
  const saved = (await prisma.siteSetting.findUnique({ where: { key: "contact" } }))?.value as { email?: unknown } | null | undefined;
  const address = email.safeParse(saved?.email);
  return address.success ? address.data : (DEFAULT_SETTINGS.contact as { email: string }).email;
}

engagementRouter.post("/contact", messageLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Please fill in your name, email and a message of at least 10 characters");
  const { name, message } = parsed.data;

  // Saved before replying, so the message is kept even when email is down.
  await notifyAdmins({ type: "customer", title: `Message from ${name}`, message: `${message}\n\nReply to: ${parsed.data.email}`, data: { email: parsed.data.email } });
  res.status(201).json({ success: true });
  contactAddress().then((to) => queue(emailJob(contactEmail(to, parsed.data)))).catch((err) => console.error("The contact email could not be saved:", err));
});

/** Sends the free outfit plan. Only people who also ask for news become subscribers. */
engagementRouter.post("/outfit-plan", messageLimiter, async (req, res) => {
  const parsed = email.safeParse(req.body?.email);
  if (!parsed.success) throw new HttpError(400, "Enter a valid email address");
  if (req.body.news === true) await prisma.newsletterSubscriber.upsert({ where: { email: parsed.data }, update: {}, create: { email: parsed.data } });
  await queue(emailJob(outfitPlanEmail(parsed.data)));
  res.status(201).json({ success: true });
});

engagementRouter.post("/newsletter", messageLimiter, async (req, res) => {
  const parsed = email.safeParse(req.body?.email);
  if (!parsed.success) throw new HttpError(400, "Enter a valid email address");
  await prisma.newsletterSubscriber.upsert({ where: { email: parsed.data }, update: {}, create: { email: parsed.data } });
  res.status(201).json({ success: true });
});
