const STORAGE_KEY = "bookieSavedBookIds";

export function getSavedBookIds() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const ids = JSON.parse(stored);
    if (!Array.isArray(ids) || ids.some((id) => !Number.isSafeInteger(id))) {
      throw new TypeError("Saved book data must be an array of book IDs.");
    }

    return [...new Set(ids)];
  } catch (error) {
    console.error("Could not read saved books from local storage:", error);
    return [];
  }
}

export function persistSavedBookIds(ids) {
  if (!Array.isArray(ids) || ids.some((id) => !Number.isSafeInteger(id))) {
    throw new TypeError("Saved books must be an array of book IDs.");
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(ids)]));
}
