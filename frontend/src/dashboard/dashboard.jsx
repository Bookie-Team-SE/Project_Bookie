import React, { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import SiteNav from "../components/site-nav";
import { books as starterBooks } from "../data/books";
import { getCatalogBooks } from "../data/catalog";
import {
  getBorrowedBookLoans,
  returnBorrowedBookLoan,
} from "../data/borrowedBooks";
import {
  addNotification,
  getNotifications,
  markNotificationsRead,
} from "../data/notifications";
import { getSavedBookIds, persistSavedBookIds } from "../data/savedBooks";
import "./dashboard.css";

const recommendations = [
  {
    id: 1,
    title: "The Secret History",
    author: "Donna Tartt",
    category: "Literary fiction",
    tone: "navy",
  },
  {
    id: 4,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Classics",
    tone: "gold",
  },
  {
    id: 5,
    title: "The Picture of Dorian Gray",
    author: "Oscar Wilde",
    category: "Gothic fiction",
    tone: "plum",
  },
];
const REMINDER_WINDOW_DAYS = 3;

const accountLinks = [
  ["▦", "Overview"],
  ["◷", "Borrow history"],
  ["▤", "Purchases"],
  ["♡", "Saved books"],
  ["♙", "Profile"],
  ["♧", "Notifications"],
  ["♜", "Security"],
];

const sectionSlugs = {
  Overview: "overview",
  "Borrow history": "borrow-history",
  Purchases: "purchases",
  "Saved books": "saved-books",
  Profile: "profile",
  Notifications: "notifications",
  Security: "security",
};

const sectionNames = {
  overview: "Overview",
  "borrow-history": "Borrow history",
  purchases: "Purchases",
  "saved-books": "Saved books",
  profile: "Profile",
  notifications: "Notifications",
  security: "Security",
};

function getCurrentUser() {
  const savedUser =
    localStorage.getItem("bookieUser") ||
    sessionStorage.getItem("bookieUser");

  if (!savedUser) {
    return null;
  }

  try {
    return JSON.parse(savedUser);
  } catch (error) {
    console.error("Could not read the saved user profile:", error);
    return null;
  }
}

function BookCover({ title, author, tone, coverImage, compact = false }) {
  return (
    <div
      className={`book-cover book-cover--${tone}${compact ? " book-cover--compact" : ""}${coverImage ? " book-cover--with-image" : ""}`}
      aria-label={`${title} by ${author}`}
      role="img"
    >
      {coverImage ? (
        <img src={coverImage} alt="" />
      ) : (
        <>
          <span className="book-cover-mark">B</span>
          <span className="book-cover-title">{title}</span>
          <span className="book-cover-author">{author}</span>
        </>
      )}
    </div>
  );
}

function getDashboardBorrowedBooks(bookCatalog = starterBooks) {
  return getBorrowedBookLoans()
    .map((loan) => {
      const book = bookCatalog.find((item) => item.id === loan.bookId);
      const dueAt = new Date(loan.dueAt);
      if (!book || Number.isNaN(dueAt.getTime())) return null;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDay = new Date(dueAt);
      dueDay.setHours(0, 0, 0, 0);
      const daysRemaining = Math.round(
        (dueDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
      );
      const daysLeft =
        daysRemaining < 0
          ? `${Math.abs(daysRemaining)} days overdue`
          : daysRemaining === 0
            ? "Due today"
            : `${daysRemaining} days left`;
      const dueDate = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(dueAt);

      return {
        ...book,
        dueAt: loan.dueAt,
        due: `Due ${dueDate}`,
        dueDate,
        daysLeft,
        daysRemaining,
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
}

function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalogBooks, setCatalogBooks] = useState(starterBooks);
  const [catalogError, setCatalogError] = useState("");
  const [borrowedBooks, setBorrowedBooks] = useState(() =>
    getDashboardBorrowedBooks(starterBooks)
  );
  const [savedBookIds, setSavedBookIds] = useState(getSavedBookIds);
  const [savedBooksError, setSavedBooksError] = useState("");
  const [borrowActionError, setBorrowActionError] = useState("");
  const [returnNotice, setReturnNotice] = useState("");
  const [notifications, setNotifications] = useState(getNotifications);
  const [notificationStoreError, setNotificationStoreError] = useState("");
  const activeSection = sectionNames[searchParams.get("section")] || "Overview";
  const userName = getCurrentUser()?.username || "Reader";
  const savedBooks = catalogBooks.filter((book) => savedBookIds.includes(book.id));
  const borrowNotice = location.state?.borrowNotice || "";
  const nextDueBook = borrowedBooks[0];
  const nextBook = nextDueBook || catalogBooks.find((book) => book.id === 6) || catalogBooks[0];
  const reminderBooks = borrowedBooks.filter(
    (book) => book.daysRemaining <= REMINDER_WINDOW_DAYS
  );
  const notificationBadgeCount =
    notifications.filter((notification) => !notification.read).length +
    reminderBooks.length;

  useEffect(() => {
    let active = true;
    getCatalogBooks()
      .then((loadedBooks) => {
        if (active) {
          setCatalogBooks(loadedBooks);
          setBorrowedBooks(getDashboardBorrowedBooks(loadedBooks));
          setCatalogError("");
        }
      })
      .catch((error) => {
        console.error("Could not load catalogue books:", error);
        if (active) {
          setCatalogError("New catalogue books could not be loaded. Please try again later.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSectionChange = (label) => {
    try {
      if (label === "Notifications") {
        setNotifications(markNotificationsRead());
        setNotificationStoreError("");
      } else if (activeSection === "Notifications") {
        setNotifications(getNotifications());
      }
    } catch (error) {
      console.error("Could not update notifications:", error);
      setNotificationStoreError("Could not update notifications. Please try again.");
    }
    setSearchParams({ section: sectionSlugs[label] });
  };

  const handleSignOut = () => {
    localStorage.removeItem("bookieToken");
    localStorage.removeItem("bookieUser");
    sessionStorage.removeItem("bookieToken");
    sessionStorage.removeItem("bookieUser");
    navigate("/login", { replace: true });
  };

  const handleRemoveSavedBook = (bookId) => {
    const nextSavedBookIds = savedBookIds.filter((id) => id !== bookId);

    try {
      persistSavedBookIds(nextSavedBookIds);
      setSavedBookIds(nextSavedBookIds);
      setSavedBooksError("");
    } catch (error) {
      console.error("Could not remove saved book:", error);
      setSavedBooksError("Could not update saved books. Please try again.");
    }
  };

  const handleReturnBook = (book) => {
    if (!window.confirm(`Return "${book.title}" now?`)) return;

    try {
      const wasReturned = returnBorrowedBookLoan(book.id);
      if (!wasReturned) {
        throw new Error("The loan could not be found.");
      }

      setBorrowedBooks(getDashboardBorrowedBooks(catalogBooks));
      setReturnNotice(`${book.title} has been returned.`);
      setBorrowActionError("");
      try {
        setNotifications(
          addNotification({
            type: "return",
            title: "Book returned",
            message: `You returned ${book.title}.`,
          })
        );
        setNotificationStoreError("");
      } catch (notificationError) {
        console.error("Could not save the return notification:", notificationError);
        setReturnNotice(
          `${book.title} has been returned, but its notification could not be saved.`
        );
      }
    } catch (error) {
      console.error("Could not return borrowed book:", error);
      setBorrowActionError(`Could not return ${book.title}. Please try again.`);
      setReturnNotice("");
    }
  };

  return (
    <div className="dashboard">
      <SiteNav activePage="library" userName={userName} />
      {catalogError && (
        <p className="dashboard-catalog-error" role="alert">{catalogError}</p>
      )}

      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <p className="dashboard-sidebar__label">Your account</p>
          <nav aria-label="Account navigation">
            {accountLinks.map(([icon, label]) => (
              <button
                type="button"
                className={`dashboard-sidebar__link${activeSection === label ? " is-active" : ""}`}
                key={label}
                aria-current={activeSection === label ? "page" : undefined}
                aria-label={
                  label === "Notifications" && notificationBadgeCount > 0
                    ? `${label}, ${notificationBadgeCount} alerts`
                    : label
                }
                onClick={() => handleSectionChange(label)}
              >
                <span aria-hidden="true">{icon}</span>
                <span className="dashboard-sidebar__link-label">{label}</span>
                {label === "Notifications" && notificationBadgeCount > 0 && (
                  <span className="dashboard-notification-badge" aria-hidden="true">
                    {notificationBadgeCount > 99 ? "99+" : notificationBadgeCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <button
            className="dashboard-signout"
            type="button"
            onClick={handleSignOut}
          >
            <span aria-hidden="true">↪</span>
            Sign out
          </button>
        </aside>

        {activeSection === "Overview" ? (
        <main className="dashboard-content">
          <section className="dashboard-welcome">
            <div>
              <p className="dashboard-eyebrow">Your reading life, all in one place</p>
              <h1>Welcome back, {userName}.</h1>
              <p className="dashboard-welcome__copy">
                Your next chapter starts here. Make yourself at home.
              </p>
            </div>
            <div className="dashboard-welcome__decoration" aria-hidden="true">
              <span>BOOKS</span>
              <strong>Find your<br />next favorite.</strong>
              <i>✦</i>
            </div>
          </section>

          <section className="dashboard-stats" aria-label="Reading activity">
            <article className="dashboard-stat">
              <span className="dashboard-stat__icon dashboard-stat__icon--blue">▣</span>
              <div>
                <strong>{borrowedBooks.length}</strong>
                <span>Currently borrowed</span>
              </div>
              <small>{borrowedBooks.length ? "Keep turning pages" : "Start with a good story"}</small>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat__icon dashboard-stat__icon--gold">◷</span>
              <div>
                <strong>0</strong>
                <span>Pending request</span>
              </div>
              <small>Nothing waiting right now</small>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat__icon dashboard-stat__icon--green">✓</span>
              <div>
                <strong>0</strong>
                <span>Books returned</span>
              </div>
              <small>Your reading record</small>
            </article>
          </section>

          <Link
            className="dashboard-notice"
            to={nextDueBook ? "/dashboard?section=borrow-history" : "/discover"}
            aria-label={nextDueBook ? "View your borrow history" : "Discover books to borrow"}
          >
            <span className="dashboard-notice__icon" aria-hidden="true">!</span>
            <p>
              {nextDueBook ? (
                <>
                  <strong>Coming up:</strong> {nextDueBook.title} is due{" "}
                  {nextDueBook.dueDate}. Click to review your loan.
                </>
              ) : (
                <>
                  <strong>Ready for a new read?</strong> Browse the catalog to
                  start a 21-day loan.
                </>
              )}
            </p>
            <span className="dashboard-notice__arrow" aria-hidden="true">→</span>
          </Link>

          <section className="dashboard-reading">
            <div className="dashboard-section-heading">
              <div>
                <p className="dashboard-eyebrow">Currently on loan</p>
                <h2>On your bedside table</h2>
              </div>
              <Link
                className="dashboard-text-link"
                to="/dashboard?section=borrow-history"
              >
                Your loans <b>→</b>
              </Link>
            </div>
            <div className="dashboard-reading__grid">
              <div className="dashboard-borrowed-list">
                {borrowedBooks.length ? (
                  borrowedBooks.slice(0, 2).map((book) => (
                    <Link
                      className="dashboard-borrowed-book"
                      key={book.id}
                      to={`/book/${book.id}`}
                      aria-label={`View ${book.title} details`}
                    >
                      <BookCover {...book} compact />
                      <div className="dashboard-borrowed-book__details">
                        <h3>{book.title}</h3>
                        <p>{book.author}</p>
                        <span>{book.due}</span>
                        <small>{book.daysLeft}</small>
                      </div>
                      <span className="dashboard-book-arrow" aria-hidden="true">↗</span>
                    </Link>
                  ))
                ) : (
                  <div className="dashboard-account-empty">
                    <h2>No books on loan yet</h2>
                    <p>Find a book you love and borrow it for 21 days.</p>
                    <button type="button" onClick={() => navigate("/discover")}>
                      Discover books
                    </button>
                  </div>
                )}
              </div>

              <article className="dashboard-goal">
                <p className="dashboard-goal__eyebrow">A little every day</p>
                <div className="dashboard-goal__count">
                  <strong>9</strong><span> / 12 books</span>
                </div>
                <div
                  className="dashboard-goal__track"
                  role="progressbar"
                  aria-label="2026 reading goal"
                  aria-valuemin="0"
                  aria-valuemax="12"
                  aria-valuenow="9"
                >
                  <span />
                </div>
                <p>Three more stories to reach your goal.</p>
                <small>Your 2026 reading goal is 75% complete.</small>
              </article>
            </div>
          </section>

          <Link className="dashboard-next" to={`/book/${nextBook.id}`}>
            <div className="dashboard-next__copy">
              <p className="dashboard-eyebrow">
                {nextDueBook ? "Currently on loan" : "A book to discover"}
              </p>
              <h2>{nextDueBook ? "Your current chapter" : "Your next chapter"}</h2>
              <p>{nextBook.title}</p>
              <span>
                <i />
                {nextDueBook ? `${nextDueBook.daysLeft} · due ${nextDueBook.dueDate}` : "Explore this classic"}
              </span>
            </div>
            <BookCover {...nextBook} compact />
            <span className="dashboard-next__status">
              {nextDueBook ? "View loan" : "Explore book"}
            </span>
          </Link>

          <section className="dashboard-recommendations">
            <div className="dashboard-section-heading">
              <div>
                <p className="dashboard-eyebrow">Selected for you</p>
                <h2>Picked for your next chapter</h2>
              </div>
              <Link className="dashboard-text-link" to="/discover">
                Explore books <b>→</b>
              </Link>
            </div>
            <div className="dashboard-recommendations__grid">
              {recommendations.map((book) => (
                <Link
                  className="dashboard-recommendation"
                  key={book.title}
                  to={`/book/${book.id}`}
                  aria-label={`View ${book.title} details`}
                >
                  <BookCover {...book} />
                  <div className="dashboard-recommendation__details">
                    <p>{book.category}</p>
                    <h3>{book.title}</h3>
                    <span>{book.author}</span>
                    <span className="dashboard-recommendation__arrow" aria-hidden="true">↗</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </main>
        ) : (
          <main className="dashboard-content">
            <section className="dashboard-account-page">
              <p className="dashboard-eyebrow">YOUR ACCOUNT</p>
              <h1>{activeSection}</h1>
              <p className="dashboard-account-page__intro">
                {activeSection === "Borrow history" && "Review the books currently on loan to you."}
                {activeSection === "Purchases" && "Your completed book orders will appear here."}
                {activeSection === "Saved books" && "Keep track of books you want to read next."}
                {activeSection === "Profile" && "Your account details."}
                {activeSection === "Notifications" && "Updates about your reading activity."}
                {activeSection === "Security" && "Account security options."}
              </p>

              {activeSection === "Borrow history" && (
                <>
                  {borrowNotice && (
                    <p className="dashboard-borrow-notice" role="status">
                      {borrowNotice}
                    </p>
                  )}
                  {returnNotice && (
                    <p className="dashboard-borrow-notice" role="status">
                      {returnNotice}
                    </p>
                  )}
                  {borrowActionError && (
                    <p className="dashboard-borrow-error" role="alert">
                      {borrowActionError}
                    </p>
                  )}
                  {borrowedBooks.length ? (
                    <div className="dashboard-borrowed-list">
                      {borrowedBooks.map((book) => (
                        <article className="dashboard-borrowed-book" key={book.id}>
                          <Link
                            className="dashboard-borrowed-book__link"
                            to={`/book/${book.id}`}
                            aria-label={`View ${book.title} details`}
                          >
                            <BookCover {...book} compact />
                            <div className="dashboard-borrowed-book__details">
                              <h3>{book.title}</h3>
                              <p>{book.author}</p>
                              <span>{book.due}</span>
                              <small>{book.daysLeft}</small>
                            </div>
                          </Link>
                          <button
                            className="dashboard-borrowed-book__return"
                            type="button"
                            onClick={() => handleReturnBook(book)}
                          >
                            Return book
                          </button>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="dashboard-account-empty">
                      <h2>No books on loan yet</h2>
                      <p>Borrow a book from Discover and it will appear here.</p>
                      <button type="button" onClick={() => navigate("/discover")}>
                        Discover books
                      </button>
                    </div>
                  )}
                </>
              )}

              {activeSection === "Purchases" && (
                <div className="dashboard-account-empty">
                  <h2>No purchases yet</h2>
                  <p>When you purchase a book, its order details will show up here.</p>
                  <button type="button" onClick={() => navigate("/discover")}>
                    Browse books
                  </button>
                </div>
              )}

              {activeSection === "Saved books" && (
                <>
                  {savedBooksError && (
                    <p className="dashboard-saved-error" role="alert">{savedBooksError}</p>
                  )}
                  {savedBooks.length ? (
                    <div className="dashboard-saved-list">
                      {savedBooks.map((book) => (
                        <article className="dashboard-saved-book" key={book.id}>
                          <BookCover {...book} compact />
                          <div className="dashboard-saved-book__details">
                            <span>{book.category}</span>
                            <h2>{book.title}</h2>
                            <p>by {book.author}</p>
                            <strong>{book.price}</strong>
                            <button
                              className="dashboard-saved-book__view"
                              type="button"
                              onClick={() => navigate(`/book/${book.id}`)}
                            >
                              View book
                            </button>
                          </div>
                          <button
                            className="dashboard-saved-book__remove"
                            type="button"
                            aria-label={`Remove ${book.title} from saved books`}
                            onClick={() => handleRemoveSavedBook(book.id)}
                          >
                            Remove
                          </button>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="dashboard-account-empty">
                      <h2>Your saved list is empty</h2>
                      <p>Visit Discover and press the heart on a book to save it here.</p>
                      <button type="button" onClick={() => navigate("/discover")}>
                        Discover books
                      </button>
                    </div>
                  )}
                </>
              )}

              {activeSection === "Profile" && (
                <div className="dashboard-profile-card">
                  <div>
                    <span>Username</span>
                    <strong>{getCurrentUser()?.username || "Reader"}</strong>
                  </div>
                  <div>
                    <span>Email address</span>
                    <strong>{getCurrentUser()?.email || "Not provided"}</strong>
                  </div>
                </div>
              )}

              {activeSection === "Notifications" && (
                <>
                  {notificationStoreError && (
                    <p className="dashboard-borrow-error" role="alert">
                      {notificationStoreError}
                    </p>
                  )}
                  {reminderBooks.length > 0 && (
                    <div className="dashboard-notification-list">
                      {reminderBooks.map((book) => {
                        const overdueDays = Math.abs(book.daysRemaining);
                        const title =
                          book.daysRemaining < 0
                            ? "Book overdue"
                            : book.daysRemaining === 0
                              ? "Due today"
                              : "Due soon";
                        const message =
                          book.daysRemaining < 0
                            ? `${book.title} was due ${book.dueDate} (${overdueDays} ${
                                overdueDays === 1 ? "day" : "days"
                              } overdue). Please return it as soon as possible.`
                            : book.daysRemaining === 0
                              ? `${book.title} is due today. Please return it today.`
                              : `${book.title} is due ${book.dueDate}, in ${
                                  book.daysRemaining
                                } ${book.daysRemaining === 1 ? "day" : "days"}.`;

                        return (
                          <article
                            className={`dashboard-notification-card${
                              book.daysRemaining <= 0
                                ? " dashboard-notification-card--urgent"
                                : ""
                            }`}
                            key={book.id}
                          >
                            <span className="dashboard-notice__icon" aria-hidden="true">!</span>
                            <div>
                              <h2>{title}</h2>
                              <p>{message}</p>
                              <Link
                                className="dashboard-notification-card__link"
                                to="/dashboard?section=borrow-history"
                              >
                                Open borrow history
                              </Link>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {!reminderBooks.length && borrowedBooks.length > 0 && (
                    <div className="dashboard-account-empty">
                      <h2>No reminders just yet</h2>
                      <p>
                        In-app reminders appear when a loan is due within {REMINDER_WINDOW_DAYS} days.
                        Your next book, {nextDueBook.title}, is due {nextDueBook.dueDate}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchParams({ section: "borrow-history" })}
                      >
                        View borrow history
                      </button>
                    </div>
                  )}
                  {notifications.length > 0 && (
                    <section className="dashboard-notification-activity">
                      <h2>Recent activity</h2>
                      <div className="dashboard-notification-list">
                        {notifications.map((notification) => (
                          <article className="dashboard-notification-card" key={notification.id}>
                            <span className="dashboard-notice__icon" aria-hidden="true">
                              {notification.type === "return" ? "✓" : "•"}
                            </span>
                            <div>
                              <h2>{notification.title}</h2>
                              <p>{notification.message}</p>
                              <small>
                                {new Intl.DateTimeFormat("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                }).format(new Date(notification.createdAt))}
                                {!notification.read && (
                                  <span className="dashboard-notification-new">New</span>
                                )}
                              </small>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  )}
                  {!reminderBooks.length &&
                    !borrowedBooks.length &&
                    !notifications.length && (
                      <div className="dashboard-account-empty">
                        <h2>You’re all caught up</h2>
                        <p>There are no recent activities or upcoming due dates.</p>
                      </div>
                    )}
                </>
              )}

              {activeSection === "Security" && (
                <div className="dashboard-security-card">
                  <div className="dashboard-security-card__summary">
                    <span className="dashboard-security-card__icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M12 3.5 19 6v5.2c0 4.4-2.8 7.7-7 9.3-4.2-1.6-7-4.9-7-9.3V6l7-2.5Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                        <path
                          d="m9 12 2 2 4-4"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <div className="dashboard-security-card__copy">
                      <p className="dashboard-security-card__eyebrow">
                        SESSION MANAGEMENT
                      </p>
                      <h2>Your session is active</h2>
                      <p>
                        You’re signed in to Bookie in this browser. Sign out if
                        you’re using a shared device.
                      </p>
                    </div>
                    <span className="dashboard-security-card__status">
                      <i aria-hidden="true" />
                      Signed in
                    </span>
                  </div>
                  <div className="dashboard-security-card__action">
                    <div>
                      <h3>End this session</h3>
                      <p>This will sign you out on the current device.</p>
                    </div>
                    <button type="button" onClick={handleSignOut}>
                      Sign out <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </main>
        )}
      </div>

      <footer className="dashboard-footer">
        <span>© 2026 Bookie. A good book deserves another chapter.</span>
        <span>Made for readers, wherever their next chapter takes them.</span>
      </footer>
    </div>
  );
}

export default Dashboard;
