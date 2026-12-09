import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import SiteNav from "../components/site-nav";
import { books } from "../data/books";
import { getCatalogBooks } from "../data/catalog";
import {
  createBorrowedBookLoan,
  getBorrowedBookIds,
} from "../data/borrowedBooks";
import { addNotification, markNotificationsRead } from "../data/notifications";
import { getSavedBookIds, persistSavedBookIds } from "../data/savedBooks";
import "./discover.css";

const sidebarLinks = [
  ["⌕", "Discover", "/discover"],
  ["▦", "Overview", "/dashboard?section=overview"],
  ["◷", "Borrow history", "/dashboard?section=borrow-history"],
  ["▤", "Purchases", "/dashboard?section=purchases"],
  ["♡", "Saved books", "/dashboard?section=saved-books"],
  ["♙", "Profile", "/dashboard?section=profile"],
  ["♧", "Notifications", "/dashboard?section=notifications"],
  ["♜", "Security", "/dashboard?section=security"],
];

const sortOptions = [
  {
    value: "featured",
    label: "Editor's picks",
    detail: "Hand-picked for curious readers",
    icon: "✦",
  },
  {
    value: "price-asc",
    label: "Price: Low to High",
    detail: "Start with the lowest price",
    icon: "↑",
  },
  {
    value: "price-desc",
    label: "Price: High to Low",
    detail: "Start with the highest price",
    icon: "↓",
  },
  {
    value: "newest",
    label: "Newest Arrivals",
    detail: "Recently added to the shelf",
    icon: "◷",
  },
];

function Discover() {
  const navigate = useNavigate();
  const [catalogBooks, setCatalogBooks] = useState(books);
  const [catalogError, setCatalogError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [forSaleOnly, setForSaleOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortOrder, setSortOrder] = useState("featured");
  const [sortOpen, setSortOpen] = useState(false);
  const sortControlRef = useRef(null);
  const sortTriggerRef = useRef(null);
  const [savedBookIds, setSavedBookIds] = useState(getSavedBookIds);
  const [savedBooksError, setSavedBooksError] = useState("");
  const [borrowedBookIds] = useState(getBorrowedBookIds);
  const [borrowError, setBorrowError] = useState("");
  const booksPerPage = 6;
  const selectedSort = sortOptions.find((option) => option.value === sortOrder);

  useEffect(() => {
    let active = true;
    getCatalogBooks()
      .then((loadedBooks) => {
        if (active) {
          setCatalogBooks(loadedBooks);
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

  const handleSidebarLinkClick = (label) => {
    if (label !== "Notifications") return;

    try {
      markNotificationsRead();
    } catch (error) {
      console.error("Could not mark notifications as read:", error);
    }
  };

  useEffect(() => {
    if (!sortOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!sortControlRef.current?.contains(event.target)) {
        setSortOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setSortOpen(false);
        sortTriggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [sortOpen]);

  const handleBorrow = (book) => {
    setBorrowError("");

    try {
      const { loan, isNew } = createBorrowedBookLoan(book.id);
      const dueDate = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(loan.dueAt));
      let notificationNotice = "";

      if (isNew) {
        try {
          addNotification({
            type: "borrow",
            title: "Book borrowed",
            message: `You borrowed ${book.title}. Return it by ${dueDate}.`,
          });
        } catch (notificationError) {
          console.error("Could not save the borrow notification:", notificationError);
          notificationNotice = " The notification could not be saved.";
        }
      }

      navigate("/dashboard?section=borrow-history", {
        state: {
          borrowNotice: isNew
            ? `${book.title} has been added to your loans. It is due ${dueDate}.${notificationNotice}`
            : `${book.title} is already in your loan history.`,
        },
      });
    } catch (error) {
      console.error("Could not save borrowed book:", error);
      setBorrowError("We couldn't save this loan. Please try again.");
    }
  };

  const handleBuy = (book) => {
    navigate("/checkout", { state: { book, from: "/discover" } });
  };

  const toggleSavedBook = (bookId) => {
    const nextSavedBookIds = savedBookIds.includes(bookId)
      ? savedBookIds.filter((id) => id !== bookId)
      : [...savedBookIds, bookId];

    try {
      persistSavedBookIds(nextSavedBookIds);
      setSavedBookIds(nextSavedBookIds);
      setCurrentPage(1);
      setSavedBooksError("");
    } catch (error) {
      console.error("Could not update saved books:", error);
      setSavedBooksError("Could not save this book. Please try again.");
    }
  };

  const clearFilters = () => {
    setAvailableOnly(false);
    setForSaleOnly(false);
    setSavedOnly(false);
    setSelectedCategory("");
    setCurrentPage(1);
  };

  const handleSignOut = () => {
    localStorage.removeItem("bookieToken");
    localStorage.removeItem("bookieUser");
    sessionStorage.removeItem("bookieToken");
    sessionStorage.removeItem("bookieUser");
    navigate("/login", { replace: true });
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const categories = [...new Set(catalogBooks.map((book) => book.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  const filteredBooks = catalogBooks.filter((book) => {
    const matchesSearch = [
      book.title,
      book.author,
      book.isbn,
      book.category,
    ].some((value) => value?.toLowerCase().includes(normalizedSearch));
    const matchesAvailability = !availableOnly || book.available === true;
    const matchesSale = !forSaleOnly || (book.forSale !== false && Boolean(book.price));
    const matchesSaved = !savedOnly || savedBookIds.includes(book.id);
    const matchesCategory = !selectedCategory || book.category === selectedCategory;

    return (
      matchesSearch &&
      matchesAvailability &&
      matchesSale &&
      matchesSaved &&
      matchesCategory
    );
  });
  const sortedBooks = [...filteredBooks].sort((a, b) => {
    if (sortOrder === "price-asc") {
      return Number.parseFloat(a.price.replace(/[^\d.]/g, "")) -
        Number.parseFloat(b.price.replace(/[^\d.]/g, ""));
    }

    if (sortOrder === "price-desc") {
      return Number.parseFloat(b.price.replace(/[^\d.]/g, "")) -
        Number.parseFloat(a.price.replace(/[^\d.]/g, ""));
    }

    if (sortOrder === "newest") {
      return b.id - a.id;
    }

    return Number(b.editorPick) - Number(a.editorPick) || a.id - b.id;
  });
  const totalPages = Math.ceil(sortedBooks.length / booksPerPage);
  const paginatedBooks = sortedBooks.slice(
    (currentPage - 1) * booksPerPage,
    currentPage * booksPerPage
  );
  const firstResult = filteredBooks.length
    ? (currentPage - 1) * booksPerPage + 1
    : 0;
  const lastResult = Math.min(currentPage * booksPerPage, filteredBooks.length);

  return (
    <div className="discover-page">
      <SiteNav activePage="discover" />
      <div className="discover-layout">
        <aside className="discover-sidebar">
          <p className="discover-sidebar__label">Explore &amp; your account</p>
          <nav aria-label="Discover and account navigation">
            {sidebarLinks.map(([icon, label, path]) => (
                <Link
                  className={`discover-sidebar__link${label === "Discover" ? " is-active" : ""}`}
                  key={label}
                  to={path}
                  aria-current={label === "Discover" ? "page" : undefined}
                  onClick={() => handleSidebarLinkClick(label)}
                >
                  <span aria-hidden="true">{icon}</span>
                  {label}
                </Link>
            ))}
          </nav>
          <button
            className="discover-sidebar__signout"
            type="button"
            onClick={handleSignOut}
          >
            <span aria-hidden="true">↪</span>
            Sign out
          </button>
        </aside>

        <main className="discover-main">
      {/* Banner */}
      <header className="discover-banner">
        <div className="banner-content">
          <div className="banner-text">
            <p className="banner-eyebrow">The Bookie Edit · Timeless Stories</p>
            <h1>Some stories stay with you.</h1>
            <p className="banner-copy">
              Discover books to borrow for a while, or keep for a lifetime.
            </p>
          </div>
          <div className="banner-sidebar">
            <p className="banner-eyebrow">Curated for the curious</p>
            <h3>Old souls. New perspectives.</h3>
            <button
              className="banner-text-link"
              type="button"
              onClick={() => navigate("/dashboard")}
            >
              Back to my library <span>→</span>
            </button>
          </div>
        </div>
      </header>

      {/* Search & Filters */}
      <section className="discover-toolbar">
        <div className="toolbar-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by title, author, or ISBN"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
          <button
            className="search-clear"
            type="button"
            aria-label="Clear search"
            disabled={!searchQuery}
            onClick={() => {
              setSearchQuery("");
              setCurrentPage(1);
            }}
          >
            ×
          </button>
        </div>

        <div className="toolbar-filters">
          <button
            className={`toolbar-pill${availableOnly ? " is-active" : ""}`}
            type="button"
            aria-pressed={availableOnly}
            onClick={() => {
              setAvailableOnly((current) => !current);
              setCurrentPage(1);
            }}
          >
            <span aria-hidden="true">{availableOnly ? "✓" : ""}</span>
            Available to Borrow
          </button>
          <button
            className={`toolbar-pill${forSaleOnly ? " is-active" : ""}`}
            type="button"
            aria-pressed={forSaleOnly}
            onClick={() => {
              setForSaleOnly((current) => !current);
              setCurrentPage(1);
            }}
          >
            <span aria-hidden="true">{forSaleOnly ? "✓" : ""}</span>
            For Sale
          </button>
          <button
            className={`toolbar-pill${savedOnly ? " is-active" : ""}`}
            type="button"
            aria-pressed={savedOnly}
            onClick={() => {
              setSavedOnly((current) => !current);
              setCurrentPage(1);
            }}
          >
            <span aria-hidden="true">{savedOnly ? "♥" : "♡"}</span>
            Saved
          </button>
          <label className={`toolbar-pill toolbar-category${selectedCategory ? " is-active" : ""}`}>
            Category
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(event) => {
                setSelectedCategory(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          {(availableOnly || forSaleOnly || savedOnly || selectedCategory) && (
            <button
              className="toolbar-clear"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>
      {savedBooksError && (
        <p className="discover-save-error" role="alert">{savedBooksError}</p>
      )}
      {catalogError && (
        <p className="discover-borrow-error" role="alert">{catalogError}</p>
      )}
      {borrowError && (
        <p className="discover-borrow-error" role="alert">{borrowError}</p>
      )}

      {/* Bookshelf Header */}
      <section className="discover-header">
        <div>
          <h2>The bookshelf</h2>
          <p>{filteredBooks.length} {filteredBooks.length === 1 ? "book" : "books"} to discover</p>
        </div>
        <div className="discover-sort">
          <span className="discover-sort__label">REFINE YOUR SHELF</span>
          <div
            className="discover-sort__control"
            ref={sortControlRef}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setSortOpen(false);
              }
            }}
          >
            <button
              ref={sortTriggerRef}
              className={`discover-sort__trigger${sortOpen ? " is-open" : ""}`}
              type="button"
              aria-expanded={sortOpen}
              aria-controls="book-sort-options"
              onClick={() => setSortOpen((isOpen) => !isOpen)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setSortOpen(true);
                }
              }}
            >
              <span className="discover-sort__trigger-icon" aria-hidden="true">↕</span>
              <span className="discover-sort__trigger-copy">
                <span>Sort by</span>
                <strong>{selectedSort.label}</strong>
              </span>
              <span className="discover-sort__chevron" aria-hidden="true">⌄</span>
            </button>
            {sortOpen && (
              <div
                className="discover-sort__options"
                id="book-sort-options"
                role="group"
                aria-label="Sort books"
              >
                <span className="discover-sort__options-heading">CHOOSE ORDER</span>
                {sortOptions.map((option) => (
                  <button
                    className={`discover-sort__option${sortOrder === option.value ? " is-selected" : ""}`}
                    key={option.value}
                    type="button"
                    aria-pressed={sortOrder === option.value}
                    onClick={() => {
                      setSortOrder(option.value);
                      setCurrentPage(1);
                      setSortOpen(false);
                    }}
                  >
                    <span className="discover-sort__option-icon" aria-hidden="true">
                      {option.icon}
                    </span>
                    <span className="discover-sort__option-copy">
                      <strong>{option.label}</strong>
                      <small>{option.detail}</small>
                    </span>
                    {sortOrder === option.value && (
                      <span className="discover-sort__check" aria-hidden="true">✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Book Grid */}
      {filteredBooks.length ? (
      <section className="discover-grid">
        {paginatedBooks.map((book) => (
          <article key={book.id} className="book-card">
            <div className="book-card__topline">
              <div className="book-card__badge">
                <span role="img" aria-label={book.available ? "available" : "unavailable"}>
                  {book.available ? "✓" : "×"}
                </span>{" "}
                {book.available ? "Available" : "Unavailable"}
              </div>
              <button
                className={`book-card__fav${savedBookIds.includes(book.id) ? " is-saved" : ""}`}
                type="button"
                aria-label={`${savedBookIds.includes(book.id) ? "Remove" : "Save"} ${book.title} ${savedBookIds.includes(book.id) ? "from" : "to"} saved books`}
                aria-pressed={savedBookIds.includes(book.id)}
                onClick={() => toggleSavedBook(book.id)}
              >
                {savedBookIds.includes(book.id) ? "♥" : "♡"}
              </button>
            </div>
            <Link to={`/book/${book.id}`} className="book-card__cover-link">
              <div className={`book-cover book-cover--${book.tone}${book.coverImage ? " book-cover--with-image" : ""}`}>
                {book.coverImage ? (
                  <img src={book.coverImage} alt={`Cover of ${book.title}`} />
                ) : (
                  <>
                    <span className="book-cover-mark">B</span>
                    <span className="book-cover-title">{book.title}</span>
                    <span className="book-cover-author">{book.author}</span>
                  </>
                )}
              </div>
            </Link>
            <div className="book-card__info">
              <div className="book-card__meta">
                <span className="book-card__category">{book.category}</span>
                <span className="book-card__price">{book.price}</span>
              </div>
              <Link
                to={`/book/${book.id}`}
                className="book-card__title"
              >
                {book.title}
              </Link>
              <p className="book-card__author">{book.author}</p>
              <div className="book-card__actions">
                <button
                  className="btn-borrow"
                  type="button"
                  disabled={!book.available || borrowedBookIds.includes(book.id)}
                  onClick={(e) => {
                    e.preventDefault();
                    handleBorrow(book);
                  }}
                >
                  {!book.available
                    ? "Unavailable"
                    : borrowedBookIds.includes(book.id)
                      ? "Already borrowed"
                      : "Borrow"}
                </button>
                {book.forSale !== false && book.price && (
                  <button
                    className="btn-buy"
                    onClick={(e) => {
                      e.preventDefault();
                      handleBuy(book);
                    }}
                  >
                    Buy
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
      ) : (
        <div className="discover-empty" role="status">
          <h3>No matching books</h3>
          <p>Try another search or clear some filters to see more books.</p>
          {(availableOnly || forSaleOnly || savedOnly || selectedCategory) && (
            <button className="toolbar-clear" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Pagination & Count */}
      <section className="discover-pagination">
        <span className="pagination-count">
          {filteredBooks.length
            ? `Showing ${firstResult}-${lastResult} of ${filteredBooks.length} books`
            : "No books to show"}
        </span>
        {totalPages > 1 && <div className="pagination-controls">
          <button disabled={currentPage === 1} onClick={() => setCurrentPage(1)}>
            ←
          </button>
          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ‹
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
            <button
              key={page}
              className={currentPage === page ? "is-active" : ""}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            ›
          </button>
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
          >
            →
          </button>
        </div>}
      </section>

      <footer className="discover-footer">
        <span>© 2026 Bookie. A good book deserves another chapter.</span>
        <div style={{ display: "flex", gap: "20px", fontSize: "12px", color: "#788487" }}>
          <span>Help & support</span>
          <span>Privacy</span>
          <span>Terms</span>
        </div>
      </footer>
        </main>
      </div>
    </div>
  );
}

export default Discover;