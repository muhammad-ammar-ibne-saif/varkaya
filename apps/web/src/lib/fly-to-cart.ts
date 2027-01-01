// The pieces drop into a Varkaya bag, and the bag flies to the cart icon.
const OXBLOOD = "rgb(var(--vk-primary))";
const BACK = `<svg viewBox="0 0 240 260" width="100%" height="100%"><path d="M78 74V44a42 42 0 0184 0v30" fill="none" stroke="#17181A" stroke-width="5"/><path d="M14 66h212l-12 26H26z" fill="#35080B"/></svg>`;
const FRONT = `<svg viewBox="0 0 240 260" width="100%" height="100%" style="display:block"><path d="M14 66h212l-9 190H23z" fill="${OXBLOOD}"/><path d="M190 66h36l-9 190h-22z" fill="#000" opacity=".22"/><path d="M14 66h212l-.4 7H14.400z" fill="#fff" opacity=".16"/><path d="M62 78V58a58 52 0 01112 0v20" fill="none" stroke="#17181A" stroke-width="5"/></svg>`;
const CART = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5 8h14l1 12.500H4z"/><path d="M8.500 10.500V7a3.500 3.500 0 017 0v3.500"/></svg>`;

function box(css: string, html = ""): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = css;
  el.innerHTML = html;
  return el;
}
const done = (animation: Animation) => animation.finished.catch(() => undefined);

let flying = false;

/** Resolves when the bag has reached the cart. Shows nothing to visitors who prefer less movement. */
export async function flyToCart(pictures: string[], from?: Element | null): Promise<void> {
  if (flying || !document.body.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  flying = true;
  const [width, height] = [window.innerWidth, window.innerHeight];
  const start = (from ?? document.body).getBoundingClientRect();
  const size = Math.min(230, width * 0.44);
  const center = Math.max(size / 2 + 12, Math.min(width - size / 2 - 12, start.left + start.width / 2));
  const top = Math.max(90, Math.min(start.bottom, height - 14) - size * 1.1);

  const layer = box("position:fixed;inset:0;z-index:95;pointer-events:none;overflow:hidden");
  layer.setAttribute("aria-hidden", "true");
  const group = box(`position:absolute;left:${center - size / 2}px;top:${top}px;width:${size}px;height:${size * 1.083}px`);
  const [back, front] = [BACK, FRONT].map((art) => box("position:absolute;inset:0", art));
  const logo = new Image();
  logo.src = "/logo.png";
  logo.style.cssText = "position:absolute;left:20%;top:56%;width:56%;height:auto;filter:brightness(0) invert(1)";
  front.append(logo);

  const [w, h] = [size * 1.05, size * 1.42];
  const pieces = pictures.filter(Boolean).slice(0, 5).map((src) => {
    const picture = new Image();
    picture.src = src;
    picture.style.cssText = `position:absolute;left:${(size - w) / 2}px;top:0;width:${w}px;height:${h}px;max-width:none;object-fit:contain;opacity:0`;
    return picture;
  });
  group.append(back, ...pieces, front);
  layer.append(group);
  document.body.append(layer);

  try {
    for (const part of [back, front]) part.animate([{ transform: "translateY(130%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.2,1.1)", fill: "both" });
    await Promise.all(pieces.map((piece, i) => {
      const lean = i % 2 ? -1 : 1;
      return done(piece.animate([
        { transform: `translateY(${-h * 0.82}px)`, opacity: 0 },
        { transform: `translateY(${-h * 0.86}px) scale(.96)`, opacity: 1, offset: 0.22 },
        { transform: `translateY(${-h * 0.74}px) rotate(${lean * 9}deg) scale(.62)`, opacity: 1, offset: 0.6 },
        { transform: `translateY(${-h * 0.08}px) rotate(${lean * 4}deg) scale(.34)`, opacity: 1 },
      ], { duration: 850, delay: 160 + i * 220, easing: "cubic-bezier(.5,0,.4,1)", fill: "both" }));
    }));

    let cart: Element | null = [...document.querySelectorAll("[data-cart]")].find((el) => el.getBoundingClientRect().width > 0) ?? null;
    let target = cart?.getBoundingClientRect();
    if (!cart || !target || target.bottom < 0 || target.top > height) {
      // No cart icon on the screen, so one comes down to meet the bag.
      cart = box("position:absolute;right:18px;top:18px;width:58px;height:58px;border-radius:50%;background:#fff;color:#17181A;display:grid;place-items:center;box-shadow:0 12px 30px rgba(23,24,26,.35)", CART);
      layer.insertBefore(cart, group);
      target = cart.getBoundingClientRect();
    }
    const x = target.left + target.width / 2 - center;
    const y = target.top + target.height / 2 - (top + size * 0.6);
    await done(group.animate([
      { transform: "none" },
      { transform: "translateY(8px) scale(1.04, .95)", offset: 0.18 },
      { transform: `translate(${x * 0.45}px, ${y * 0.75 - 40}px) rotate(-10deg) scale(.55)`, offset: 0.62 },
      { transform: `translate(${x}px, ${y}px) scale(.08)`, opacity: 0.9 },
    ], { duration: 780, easing: "cubic-bezier(.45,0,.3,1)", fill: "both" }));
    group.remove();
    const bounce = done(cart.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" }));
    void bounce.then(() => layer.remove());
  } catch {
    layer.remove();
  } finally {
    flying = false;
  }
}
