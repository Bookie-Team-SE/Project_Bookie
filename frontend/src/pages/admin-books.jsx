import { useEffect, useState } from "react";
import axios from "axios";
import SiteNav from "../components/site-nav";
import { API_BASE_URL, getAddedBooks } from "../data/catalog";
import "./admin-books.css";

const emptyForm = {
  title: "",
  author: "",
  category: "",
  price: "",
  description: "",
  isbn: "",
  coverImage: "",
};

function getToken() {
  return (
    localStorage.getItem("bookieToken") ||
    sessionStorage.getItem("bookieToken") ||
    ""
  );
}

function AdminBooks() {
  const [form, setForm] = useState(emptyForm);
  const [addedBooks, setAddedBooks] = useState([]);
  const [imageName, setImageName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getAddedBooks()
      .then((books) => {
        if (active) setAddedBooks(books);
      })
      .catch((requestError) => {
        console.error("Could not load catalogue books:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Could not load saved books. Check the backend connection."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    setError("");
    setNotice("");
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The cover image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("The image could not be read. Please choose another file.");
        return;
      }
      setForm((current) => ({ ...current, coverImage: reader.result }));
      setImageName(file.name);
    };
    reader.onerror = () => setError("The image could not be read. Please try again.");
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/books`, form, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setAddedBooks((current) => [response.data.book, ...current]);
      setForm(emptyForm);
      setImageName("");
      event.target.reset();
      setNotice("Book saved. It will now appear in Discover.");
    } catch (requestError) {
      console.error("Could not save catalogue book:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Could not save the book. Check the backend connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-books-page">
      <SiteNav activePage="admin" />
      <main className="admin-books-content">
        <header className="admin-books-heading">
          <p>BOOKIE CATALOGUE</p>
          <h1>Add a book</h1>
          <span>
            Add its details and cover image. Saved books stay in the shared
            catalogue and are available in Discover.
          </span>
        </header>

        <form className="admin-books-form" onSubmit={handleSubmit}>
          {error && <p className="admin-books-message is-error" role="alert">{error}</p>}
          {notice && <p className="admin-books-message is-success" role="status">{notice}</p>}

          <div className="admin-books-fields">
            <label>
              Book title
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                maxLength={255}
                required
              />
            </label>
            <label>
              Author
              <input
                name="author"
                value={form.author}
                onChange={handleChange}
                maxLength={255}
                required
              />
            </label>
            <label>
              Category
              <input
                name="category"
                value={form.category}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>
            <label>
              Price (USD)
              <input
                name="price"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              ISBN (optional)
              <input
                name="isbn"
                value={form.isbn}
                onChange={handleChange}
                maxLength={32}
              />
            </label>
            <label className="admin-books-image">
              Cover image
              <input
                name="cover"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageChange}
                required
              />
              <small>
                {imageName || "PNG, JPEG, or WebP; maximum 5 MB"}
              </small>
            </label>
            {form.coverImage && (
              <img className="admin-books-preview" src={form.coverImage} alt="Selected book cover preview" />
            )}
            <label className="admin-books-description">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                maxLength={60000}
                rows={5}
              />
            </label>
          </div>

          <button className="admin-books-submit" type="submit" disabled={saving}>
            {saving ? "Saving book..." : "Save book to catalogue"}
          </button>
        </form>

        <section className="admin-books-list">
          <h2>Books in the catalogue</h2>
          {loading ? (
            <p>Loading saved books...</p>
          ) : addedBooks.length ? (
            <ul>
              {addedBooks.map((book) => (
                <li key={book.id}>
                  <img src={book.coverImage} alt="" />
                  <span><strong>{book.title}</strong><small>{book.author}</small></span>
                  <span>{book.price}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No extra books have been added yet.</p>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminBooks;
