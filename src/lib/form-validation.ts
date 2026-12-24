const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[+0-9()\-\s]+$/;

export function validatePhoneInput(value: string, locale: "en" | "uk" = "uk"): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return locale === "uk" ? "Введіть номер телефону." : "Phone number is required.";
  }
  if (!PHONE_CHARS_RE.test(trimmed)) {
    return locale === "uk"
      ? "Номер може містити лише цифри, пробіли, дужки, дефіс та «+»."
      : "Use digits, spaces, parentheses, hyphens, or + only.";
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return locale === "uk"
      ? "Введіть коректний номер телефону (10–15 цифр, напр. +380 67 804 94 95)."
      : "Enter a valid phone number (10–15 digits).";
  }
  return null;
}

export function validateEmailInput(
  value: string,
  options: { required?: boolean; locale?: "en" | "uk" } = {}
): string | null {
  const { required = false, locale = "uk" } = options;
  const trimmed = value.trim();
  if (!trimmed) {
    if (required) {
      return locale === "uk" ? "Введіть електронну пошту." : "Email is required.";
    }
    return null;
  }
  if (!EMAIL_RE.test(trimmed)) {
    return locale === "uk"
      ? "Некоректний формат пошти (напр. name@gmail.com)."
      : "Enter a valid email address (e.g. name@gmail.com).";
  }
  return null;
}
