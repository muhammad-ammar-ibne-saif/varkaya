import { describe, expect, it } from "vitest";
import { orderEmail, passwordResetEmail, statusEmail } from "./email";

const order = {
  orderNumber: "VK-1", customerName: "<b>Sara</b>", items: [{ name: "Polo", quantity: 2, price: 3500, size: "M" }],
  subtotal: 7000, shippingCost: 0, discount: 500, total: 6500, paymentLabel: "JazzCash",
  shippingAddress: { address: "1 Street", city: "Lahore", province: "Punjab" },
};

describe("emails", () => {
  it("shows the amounts and makes customer text harmless", () => {
    const mail = orderEmail("a@example.com", order);
    expect(mail.to).toBe("a@example.com");
    expect(mail.subject).toBe("Order Confirmed — VK-1");
    expect(mail.html).toContain("Polo (M)");
    expect(mail.html).toContain("Rs. 6,500");
    expect(mail.html).toContain("&lt;b&gt;Sara");
    expect(mail.html).not.toContain("<b>Sara");
  });
  it("does not call an unpaid wallet order confirmed", () => {
    expect(orderEmail("a@example.com", { ...order, paymentInstructions: "Send Rs. 6,500" }).subject).toContain("Received");
  });
  it("names the tracking number and keeps the reset token intact", () => {
    expect(statusEmail("a@example.com", { customerName: "S", orderNumber: "VK-1", status: "shipped", trackingNumber: "TCS9" }).html).toContain("TCS9");
    expect(passwordResetEmail("a@example.com", "S", "a.b+c").html).toContain("token=a.b%2Bc");
  });
});
