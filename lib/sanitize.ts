const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeMessage(value: string) {
  return value.replace(CONTROL_CHARACTERS, "").replace(/\r\n/g, "\n").trim();
}

export function sanitizeSingleLine(value: string) {
  return sanitizeMessage(value).replace(/\s+/g, " ");
}
