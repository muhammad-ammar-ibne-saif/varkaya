import nodemailer from "nodemailer";
import { SITE_URL } from "./config";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  // Never let a slow mail server hold on to memory and connections
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.EMAIL_FROM || "Varkaya <noreply@varkaya.com>";
const BRAND = "VARKAYA";
const PRIMARY = "#1F1B18";
const CREAM = "#FAF7F2";

export interface Mail { to: string; subject: string; html: string; replyTo?: string }

/** Trying again cannot help. */
export class PermanentError extends Error {}

const isConfigured = !!(process.env.SMTP_USER || process.env.SMTP_HOST);

/** Throws when the email was not accepted. */
export async function deliverEmail(mail: Mail) {
  if (!isConfigured) {
    console.warn("Email is not set up (SMTP_HOST and SMTP_USER), so nothing was sent");
    return;
  }
  try {
    await transporter.sendMail({ from: FROM, ...mail });
  } catch (err) {
    // The receiving server refused this address or message. Sign-in problems (53x) can be repaired by the shop.
    const { responseCode = 0, message } = err as { responseCode?: number; message: string };
    if (responseCode >= 550 && responseCode < 560) throw new PermanentError(message);
    throw err;
  }
}

function escHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function baseTemplate(title: string, body: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;">
  <tr><td style="background:${CREAM};border-bottom:3px solid ${PRIMARY};padding:24px 32px;text-align:center;">
    <img src="${SITE_URL}/logo.png" alt="${BRAND}" width="180" style="display:inline-block;width:180px;max-width:100%;height:auto;border:0;color:${PRIMARY};font-size:22px;letter-spacing:4px;font-weight:600;">
  </td></tr>
  <tr><td style="padding:32px;">
    ${body}
  </td></tr>
  <tr><td style="background:#1F1B18;padding:20px 32px;text-align:center;">
    <span style="color:rgba(255,255,255,0.4);font-size:11px;">&copy; ${new Date().getFullYear()} ${BRAND}. All rights reserved.</span>
  </td></tr>
</table>
</body>
</html>`;
}

export function orderEmail(to: string, order: {
  orderNumber: string;
  customerName: string;
  items: { name: string; quantity: number; price: number; size?: string; color?: string }[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  paymentLabel: string;
  paymentInstructions?: string;
  shippingAddress: { address: string; city: string; province: string };
}): Mail {
  const itemRows = order.items.map((item) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px;">${escHtml(item.name)}${item.size ? ` (${escHtml(item.size)})` : ""}${item.color ? ` — ${escHtml(item.color)}` : ""}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px;text-align:center;">${item.quantity}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px;text-align:right;">Rs. ${(item.price * item.quantity).toLocaleString()}</td>
    </tr>
  `).join("");

  // Wallet orders are only confirmed once the payment arrives.
  const heading = order.paymentInstructions ? "Order Received" : "Order Confirmed";

  const body = `
    <h2 style="font-size:20px;color:#1F1B18;margin:0 0 8px;">${heading}!</h2>
    <p style="font-size:13px;color:#666;margin:0 0 24px;">Thank you, ${escHtml(order.customerName)}. Your order <strong>${escHtml(order.orderNumber)}</strong> has been received.</p>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr style="background:#f9f6f3;">
        <td style="padding:8px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#999;">Item</td>
        <td style="padding:8px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#999;text-align:center;">Qty</td>
        <td style="padding:8px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#999;text-align:right;">Amount</td>
      </tr>
      ${itemRows}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr><td style="font-size:13px;color:#666;padding:4px 0;">Subtotal</td><td style="text-align:right;font-size:13px;padding:4px 0;">Rs. ${order.subtotal.toLocaleString()}</td></tr>
      ${order.discount > 0 ? `<tr><td style="font-size:13px;color:#5B6B4A;padding:4px 0;">Discount</td><td style="text-align:right;font-size:13px;color:#5B6B4A;padding:4px 0;">-Rs. ${order.discount.toLocaleString()}</td></tr>` : ""}
      <tr><td style="font-size:13px;color:#666;padding:4px 0;">Shipping</td><td style="text-align:right;font-size:13px;padding:4px 0;">${order.shippingCost === 0 ? "Free" : `Rs. ${order.shippingCost.toLocaleString()}`}</td></tr>
      <tr><td style="font-size:15px;font-weight:600;color:#1F1B18;padding:8px 0;border-top:2px solid #1F1B18;">Total</td><td style="text-align:right;font-size:15px;font-weight:600;color:#1F1B18;padding:8px 0;border-top:2px solid #1F1B18;">Rs. ${order.total.toLocaleString()}</td></tr>
    </table>

    <div style="background:#f9f6f3;padding:16px;margin-bottom:16px;">
      <p style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#999;margin:0 0 8px;">Shipping To</p>
      <p style="font-size:13px;color:#333;margin:0;">${escHtml(order.shippingAddress.address)}, ${escHtml(order.shippingAddress.city)}, ${escHtml(order.shippingAddress.province)}</p>
    </div>
    <div style="background:#f9f6f3;padding:16px;">
      <p style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#999;margin:0 0 8px;">Payment Method</p>
      <p style="font-size:13px;color:#333;margin:0;">${escHtml(order.paymentLabel)}</p>
      ${order.paymentInstructions ? `<p style="font-size:13px;color:#333;margin:8px 0 0;">${escHtml(order.paymentInstructions)}</p>` : ""}
    </div>
  `;

  return {
    to,
    subject: `${heading} — ${order.orderNumber}`,
    html: baseTemplate("Order Confirmation", body),
  };
}

export function statusEmail(to: string, data: {
  customerName: string;
  orderNumber: string;
  status: string;
  trackingNumber?: string;
}): Mail {
  const statusMessages: Record<string, string> = {
    processing: "is being prepared for shipment",
    shipped: "has been shipped",
    delivered: "has been delivered",
    cancelled: "has been cancelled",
  };

  const message = statusMessages[data.status] || `status has been updated to "${data.status}"`;

  const body = `
    <h2 style="font-size:20px;color:#1F1B18;margin:0 0 8px;">Order Update</h2>
    <p style="font-size:13px;color:#666;margin:0 0 24px;">Hi ${escHtml(data.customerName)}, your order <strong>${escHtml(data.orderNumber)}</strong> ${message}.</p>
    ${data.trackingNumber ? `<div style="background:#f9f6f3;padding:16px;margin-bottom:16px;">
      <p style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#999;margin:0 0 8px;">Tracking Number</p>
      <p style="font-size:16px;font-weight:600;color:#1F1B18;margin:0;font-family:monospace;">${escHtml(data.trackingNumber)}</p>
    </div>` : ""}
    <p style="font-size:13px;color:#666;">If you have any questions, please don't hesitate to contact us.</p>
  `;

  return {
    to,
    subject: `Order ${data.orderNumber} — ${data.status.charAt(0).toUpperCase() + data.status.slice(1)}`,
    html: baseTemplate("Order Update", body),
  };
}

export function welcomeEmail(to: string, name: string): Mail {
  const body = `
    <h2 style="font-size:20px;color:#1F1B18;margin:0 0 8px;">Welcome to Varkaya!</h2>
    <p style="font-size:13px;color:#666;margin:0 0 24px;">Hi ${escHtml(name)}, thank you for creating your account. You now have access to:</p>
    <ul style="font-size:13px;color:#666;padding-left:20px;margin:0 0 24px;">
      <li style="margin-bottom:8px;">Order tracking and history</li>
      <li style="margin-bottom:8px;">Wishlist to save your favourite pieces</li>
      <li style="margin-bottom:8px;">Size suggestions based on your measurements</li>
      <li style="margin-bottom:8px;">Exclusive promotions and early access</li>
    </ul>
    <a href="${SITE_URL}/products"
       style="display:inline-block;background:${PRIMARY};color:${CREAM};padding:12px 32px;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:600;">
      Start Shopping
    </a>
  `;

  return {
    to,
    subject: `Welcome to Varkaya, ${name}!`,
    html: baseTemplate("Welcome", body),
  };
}

export function passwordResetEmail(to: string, name: string, resetToken: string): Mail {
  const resetUrl = `${SITE_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;

  const body = `
    <h2 style="font-size:20px;color:#1F1B18;margin:0 0 8px;">Reset Your Password</h2>
    <p style="font-size:13px;color:#666;margin:0 0 24px;">Hi ${escHtml(name)}, we received a request to reset your password. Click the button below to set a new one.</p>
    <a href="${resetUrl}"
       style="display:inline-block;background:${PRIMARY};color:${CREAM};padding:12px 32px;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:600;margin-bottom:24px;">
      Reset Password
    </a>
    <p style="font-size:12px;color:#999;margin-top:24px;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
  `;

  return {
    to,
    subject: "Reset Your Varkaya Password",
    html: baseTemplate("Password Reset", body),
  };
}

export function contactEmail(to: string, data: { name: string; email: string; message: string }): Mail {
  return {
    to,
    replyTo: data.email,
    subject: `Website message from ${data.name}`,
    html: baseTemplate("Website Message", `
      <h2 style="font-size:20px;color:#1F1B18;margin:0 0 8px;">Message from ${escHtml(data.name)}</h2>
      <p style="font-size:13px;color:#666;margin:0 0 24px;">${escHtml(data.email)}</p>
      <p style="font-size:13px;color:#333;white-space:pre-wrap;">${escHtml(data.message)}</p>`),
  };
}

/** The plan itself is a page of the shop, so it looks the same everywhere and can be improved later. */
export function outfitPlanEmail(to: string): Mail {
  return {
    to,
    subject: "Your outfit plan: three pieces, five days",
    html: baseTemplate("Your outfit plan", `
      <h2 style="font-size:24px;color:#17181A;margin:0 0 12px;">Three pieces, five days</h2>
      <p style="font-size:16px;line-height:1.55;color:#3A3D40;margin:0 0 20px;">Here is the plan you asked for. One shirt and two trousers, with a scarf or a tie to change them each morning.</p>
      <p style="margin:0 0 24px;"><a href="${SITE_URL}/outfit-plan" style="display:inline-block;background:#5A0F14;color:#ffffff;text-decoration:none;padding:16px 28px;font-size:16px;">Open the plan</a></p>
      <p style="font-size:13px;line-height:1.5;color:#55595C;margin:0;">You receive this email once, because your address was entered on our website. If that was not you, you can ignore it.</p>`),
  };
}
