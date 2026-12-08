const STORAGE_PREFIX = "bookieBorrowedBookLoans";
const LOAN_DURATION_DAYS = 21;

function getStorageKey() {
  const savedUser =
    localStorage.getItem("bookieUser") ||
    sessionStorage.getItem("bookieUser");

  if (!savedUser) return STORAGE_PREFIX;

  try {
    const user = JSON.parse(savedUser);
    if (typeof user.email === "string" && user.email.trim()) {
      return `${STORAGE_PREFIX}:${user.email.trim().toLowerCase()}`;
    }
  } catch (error) {
    console.error("Could not identify the account for borrowed books:", error);
  }

  return STORAGE_PREFIX;
}

function isValidLoan(loan) {
  return (
    loan &&
    Number.isSafeInteger(loan.bookId) &&
    typeof loan.borrowedAt === "string" &&
    !Number.isNaN(Date.parse(loan.borrowedAt)) &&
    typeof loan.dueAt === "string" &&
    !Number.isNaN(Date.parse(loan.dueAt))
  );
}

export function getBorrowedBookLoans() {
  try {
    const stored = localStorage.getItem(getStorageKey());
    if (!stored) return [];

    const loans = JSON.parse(stored);
    if (!Array.isArray(loans) || loans.some((loan) => !isValidLoan(loan))) {
      throw new TypeError("Borrowed book data must contain valid loan records.");
    }

    return loans;
  } catch (error) {
    console.error("Could not read borrowed books from local storage:", error);
    return [];
  }
}

export function createBorrowedBookLoan(bookId) {
  if (!Number.isSafeInteger(bookId)) {
    throw new TypeError("A valid book ID is required to borrow a book.");
  }

  const storageKey = getStorageKey();
  const loans = getBorrowedBookLoans();
  const existingLoan = loans.find((loan) => loan.bookId === bookId);
  if (existingLoan) {
    return { loan: existingLoan, isNew: false };
  }

  const borrowedAt = new Date();
  const dueAt = new Date(
    borrowedAt.getTime() + LOAN_DURATION_DAYS * 24 * 60 * 60 * 1000
  );
  const loan = {
    bookId,
    borrowedAt: borrowedAt.toISOString(),
    dueAt: dueAt.toISOString(),
  };

  localStorage.setItem(storageKey, JSON.stringify([...loans, loan]));
  return { loan, isNew: true };
}

export function returnBorrowedBookLoan(bookId) {
  if (!Number.isSafeInteger(bookId)) {
    throw new TypeError("A valid book ID is required to return a book.");
  }

  const storageKey = getStorageKey();
  const loans = getBorrowedBookLoans();
  const remainingLoans = loans.filter((loan) => loan.bookId !== bookId);
  if (remainingLoans.length === loans.length) return false;

  localStorage.setItem(storageKey, JSON.stringify(remainingLoans));
  return true;
}

export function getBorrowedBookIds() {
  return getBorrowedBookLoans().map((loan) => loan.bookId);
}
