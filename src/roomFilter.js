export function parseMinCapacity(raw) {
  if (raw === null || raw === undefined) {
    return {valid: true, value: null, error: ''};
  }
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    return {valid: true, value: null, error: ''};
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: 'Số người dự họp phải là số nguyên dương (ví dụ: 8).',
    };
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return {
      valid: false,
      value: null,
      error: 'Số người dự họp quá lớn.',
    };
  }
  if (parsed < 1) {
    return {
      valid: false,
      value: null,
      error: 'Số người dự họp phải lớn hơn hoặc bằng 1.',
    };
  }
  return {valid: true, value: parsed, error: ''};
}
