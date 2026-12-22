export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** 0300 1234567, 0300-1234567, +92 300 1234567 */
export const isPakistaniMobile = (value: string) => /^(\+?92|0)3\d{9}$/.test(value.replace(/[\s-]/g, ""));

/** Where to go after signing in. Only pages of this site are accepted. */
export const nextPage = (value: string | undefined) => (value && /^\/[a-z]/i.test(value) ? value : "/account");
