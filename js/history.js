const STORAGE_KEY = 'icr-spin-history';

function isSpinRecord(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.colorId === 'string' &&
    typeof value.spunAt === 'string' &&
    Number.isFinite(Date.parse(value.spunAt))
  );
}

export function loadSpinHistory() {
  let serialized;
  try {
    serialized = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    throw new Error('Saved spin history is unavailable in this browser.', { cause: error });
  }

  if (!serialized) return [];

  let records;
  try {
    records = JSON.parse(serialized);
  } catch (error) {
    throw new Error('Saved spin history could not be read.', { cause: error });
  }

  if (!Array.isArray(records) || !records.every(isSpinRecord)) {
    throw new Error('Saved spin history has an invalid format.');
  }

  return records;
}

export function saveSpinHistory(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (error) {
    throw new Error('This spin could not be saved. Check this browser’s available storage.', { cause: error });
  }
}
