const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const mysql = require("mysql2/promise");
const nodemailer = require("nodemailer");

const app = express();
const port = Number(process.env.PORT) || 3000;
const jwtSecret = process.env.JWT_SECRET || "development-only-change-me";
const adminEmails = new Set(
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);
const maximumCoverImageBytes = 5 * 1024 * 1024;
const starterCatalogBooks = [
  {
    title: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    category: "Fantasy",
    price: 12,
    description:
      "Alice follows a curious rabbit into a dreamlike world of strange creatures, wordplay, and unexpected adventures.",
    colors: ["#6b8f71", "#263f4c"],
  },
  {
    title: "Dracula",
    author: "Bram Stoker",
    category: "Gothic Fiction",
    price: 15,
    description:
      "A group of friends confronts the mysterious Count Dracula as his journey from Transylvania brings danger to England.",
    colors: ["#8a454a", "#30283f"],
  },
  {
    title: "The Adventures of Sherlock Holmes",
    author: "Arthur Conan Doyle",
    category: "Mystery",
    price: 14,
    description:
      "Detective Sherlock Holmes and Dr. Watson investigate a collection of puzzling cases in Victorian London.",
    colors: ["#7b765c", "#343b42"],
  },
  {
    title: "Moby-Dick",
    author: "Herman Melville",
    category: "Adventure",
    price: 16,
    description:
      "Ishmael joins Captain Ahab's voyage aboard the Pequod, where the pursuit of a great white whale tests the crew.",
    colors: ["#4c7887", "#203747"],
  },
  {
    title: "The Time Machine",
    author: "H. G. Wells",
    category: "Science Fiction",
    price: 12,
    description:
      "An inventor travels far into Earth's future and discovers how humanity has changed over time.",
    colors: ["#82734c", "#353b49"],
  },
  {
    title: "The War of the Worlds",
    author: "H. G. Wells",
    category: "Science Fiction",
    price: 14,
    description:
      "A narrator struggles to survive after Martian machines arrive and throw everyday life into chaos.",
    colors: ["#a15e48", "#343346"],
  },
  {
    title: "The Count of Monte Cristo",
    author: "Alexandre Dumas",
    category: "Adventure",
    price: 18,
    description:
      "Wrongfully imprisoned, Edmond Dantès escapes and builds a new identity while seeking justice for his betrayal.",
    colors: ["#8c6746", "#39434c"],
  },
  {
    title: "The Scarlet Letter",
    author: "Nathaniel Hawthorne",
    category: "Classics",
    price: 13,
    description:
      "In a strict Puritan community, Hester Prynne faces public judgment while protecting the truth about her family.",
    colors: ["#a64f4d", "#46343b"],
  },
  {
    title: "Treasure Island",
    author: "Robert Louis Stevenson",
    category: "Adventure",
    price: 13,
    description:
      "Young Jim Hawkins sets sail in search of buried treasure and finds himself caught in a dangerous pirate plot.",
    colors: ["#6e8162", "#2d4148"],
  },
  {
    title: "The Wonderful Wizard of Oz",
    author: "L. Frank Baum",
    category: "Fantasy",
    price: 13,
    description:
      "Dorothy and her companions travel through Oz, meeting unusual friends as they search for a way home.",
    colors: ["#638c7a", "#39435e"],
  },
];
const useDatabase = Boolean(
  process.env.DB_HOST &&
  process.env.DB_USER &&
  process.env.DB_NAME
);
const configuredCorsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [];
const localHosts = new Set(["localhost", "127.0.0.1"]);

function isAllowedCorsOrigin(origin) {
  if (!origin || !configuredCorsOrigins.length || configuredCorsOrigins.includes(origin)) {
    return true;
  }

  try {
    const requestOrigin = new URL(origin);
    if (!localHosts.has(requestOrigin.hostname)) {
      return false;
    }

    return configuredCorsOrigins.some((configuredOrigin) => {
      try {
        const configured = new URL(configuredOrigin);
        return (
          localHosts.has(configured.hostname) &&
          configured.protocol === requestOrigin.protocol &&
          configured.port === requestOrigin.port
        );
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedCorsOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
  })
);
app.use(express.json({ limit: "7mb" }));

const users = new Map();
const passwordResetTokens = new Map();
let pool;

async function initializeDatabase() {
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT,
      username VARCHAR(50) NOT NULL,
      email VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY users_email_unique (email)
    )
  `);

  const legacyDemoEmail = "admin@bookie.com";
  const legacyDemoPassword = "temporary_demo_password";
  const [legacyDemoUsers] = await pool.query(
    "SELECT id FROM users WHERE email = ? AND password = ? LIMIT 1",
    [legacyDemoEmail, legacyDemoPassword]
  );
  if (legacyDemoUsers.length > 0) {
    const passwordHash = await bcrypt.hash(legacyDemoPassword, 12);
    await pool.query(
      "UPDATE users SET password = ? WHERE id = ? AND password = ?",
      [passwordHash, legacyDemoUsers[0].id, legacyDemoPassword]
    );
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
      user_id INT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (token_hash),
      KEY password_reset_tokens_user_id (user_id),
      CONSTRAINT password_reset_tokens_user_fk
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS book_catalog (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      author VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      description MEDIUMTEXT NOT NULL,
      isbn VARCHAR(32) NULL,
      cover_image MEDIUMBLOB NOT NULL,
      cover_mime_type VARCHAR(32) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB AUTO_INCREMENT=7
  `);

  const starterRows = starterCatalogBooks.map((book, index) => [
    index + 7,
    book.title,
    book.author,
    book.category,
    book.price.toFixed(2),
    book.description,
    null,
    Buffer.from(createBookCoverSvg(book), "utf8"),
    "image/svg+xml",
  ]);
  await pool.query(
    `INSERT IGNORE INTO book_catalog
       (id, title, author, category, price, description, isbn, cover_image, cover_mime_type)
     VALUES ?`,
    [starterRows]
  );
}

async function findUserByEmail(email) {
  if (useDatabase) {
    const [rows] = await pool.query(
      "SELECT id, username, email, password FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    return rows[0] || null;
  }

  return users.get(email) || null;
}

async function createUser(username, email, passwordHash) {
  if (useDatabase) {
    const [result] = await pool.query(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, passwordHash]
    );
    return {
      id: result.insertId,
      username,
      email,
    };
  }

  const user = {
    id: users.size + 1,
    username,
    email,
    password: passwordHash,
  };
  users.set(email, user);
  return user;
}

function validateRegistration(body) {
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (username.length < 3 || username.length > 50) {
    return "Username must be between 3 and 50 characters.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "A valid email address is required.";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  return null;
}

function escapeSvgText(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function createBookCoverSvg(book) {
  const words = book.title.split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const nextLine = line ? `${line} ${word}` : word;
    if (line && nextLine.length > 19) {
      lines.push(line);
      line = word;
    } else {
      line = nextLine;
    }
  }
  if (line) lines.push(line);

  const titleMarkup = lines
    .map(
      (titleLine, index) =>
        `<text x="58" y="${585 + index * 48}" fill="#fffaf0" font-family="Georgia,serif" font-size="38" font-weight="700">${escapeSvgText(titleLine)}</text>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><defs><linearGradient id="cover" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${book.colors[0]}"/><stop offset="1" stop-color="${book.colors[1]}"/></linearGradient></defs><rect width="600" height="900" fill="url(#cover)"/><circle cx="438" cy="254" r="154" fill="none" stroke="#fffaf0" stroke-opacity=".22" stroke-width="2"/><circle cx="438" cy="254" r="112" fill="none" stroke="#fffaf0" stroke-opacity=".16" stroke-width="2"/><path d="M58 120h484M58 810h484" stroke="#e5ba68" stroke-width="3"/><text x="58" y="82" fill="#e5ba68" font-family="Arial,sans-serif" font-size="20" letter-spacing="5">BOOKIE CLASSICS</text>${titleMarkup}<text x="58" y="774" fill="#e9e3d6" font-family="Arial,sans-serif" font-size="23" letter-spacing="2">${escapeSvgText(book.author.toUpperCase())}</text><text x="58" y="856" fill="#fffaf0" fill-opacity=".72" font-family="Arial,sans-serif" font-size="15" letter-spacing="4">A STORY TO KEEP</text></svg>`;
}

function getCatalogBookRows(rows) {
  return rows.map((book) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    category: book.category,
    price: `$${Number(book.price).toFixed(2)}`,
    description: book.description,
    isbn: book.isbn,
    available: true,
    tone: "navy",
    coverImage: `data:${book.cover_mime_type};base64,${Buffer.from(book.cover_image).toString("base64")}`,
  }));
}

function validateNewBook(body) {
  const data = body && typeof body === "object" ? body : {};
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const author = typeof data.author === "string" ? data.author.trim() : "";
  const category = typeof data.category === "string" ? data.category.trim() : "";
  const description =
    typeof data.description === "string" ? data.description.trim() : "";
  const isbn = typeof data.isbn === "string" ? data.isbn.trim() : "";
  const price =
    typeof data.price === "number" ||
    (typeof data.price === "string" && data.price.trim())
      ? Number(data.price)
      : Number.NaN;

  if (!title || title.length > 255) return "Title is required (255 characters max).";
  if (!author || author.length > 255) return "Author is required (255 characters max).";
  if (!category || category.length > 100) return "Category is required (100 characters max).";
  if (!Number.isFinite(price) || price < 0 || price > 99999999.99) {
    return "Enter a valid non-negative price.";
  }
  if (description.length > 60000) return "Description must be 60,000 characters or fewer.";
  if (isbn.length > 32) return "ISBN must be 32 characters or fewer.";

  const imageMatch =
    typeof data.coverImage === "string"
      ? data.coverImage.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/)
      : null;
  if (!imageMatch) return "Upload a PNG, JPEG, or WebP cover image.";

  const imageBuffer = Buffer.from(imageMatch[2], "base64");
  if (!imageBuffer.length || imageBuffer.length > maximumCoverImageBytes) {
    return "Cover images must be 5 MB or smaller.";
  }

  const mimeType = imageMatch[1];
  const isPng =
    mimeType === "image/png" &&
    imageBuffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg =
    mimeType === "image/jpeg" &&
    imageBuffer[0] === 0xff &&
    imageBuffer[1] === 0xd8 &&
    imageBuffer[2] === 0xff;
  const isWebp =
    mimeType === "image/webp" &&
    imageBuffer.toString("ascii", 0, 4) === "RIFF" &&
    imageBuffer.toString("ascii", 8, 12) === "WEBP";

  if (!isPng && !isJpeg && !isWebp) {
    return "The selected file is not a valid PNG, JPEG, or WebP image.";
  }

  return {
    title,
    author,
    category,
    price: price.toFixed(2),
    description,
    isbn: isbn || null,
    imageBuffer,
    mimeType,
  };
}

function requireAdmin(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ message: "Sign in with an admin account to add books." });
  }

  let claims;
  try {
    claims = jwt.verify(match[1], jwtSecret);
  } catch {
    return res.status(401).json({ message: "Your session is invalid or expired. Please sign in again." });
  }

  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
  if (!email || !adminEmails.has(email)) {
    return res.status(403).json({ message: "Only configured administrators can add books." });
  }

  next();
}

function getSmtpConfiguration() {
  const host = process.env.SMTP_HOST && process.env.SMTP_HOST.trim();
  const from = process.env.SMTP_FROM && process.env.SMTP_FROM.trim();
  const username = process.env.SMTP_USER && process.env.SMTP_USER.trim();
  const password = process.env.SMTP_PASS;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;

  if (
    !host ||
    !from ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    Boolean(username) !== Boolean(password)
  ) {
    return null;
  }

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    from,
    auth: username ? { user: username, pass: password } : undefined,
  };
}

async function sendPasswordResetEmail(configuration, email, resetUrl) {
  const transporter = nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: configuration.secure,
    auth: configuration.auth,
  });

  await transporter.sendMail({
    from: configuration.from,
    to: email,
    subject: "Reset your Bookie password",
    text: `Use this link to reset your Bookie password. It expires in one hour:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Use the link below to reset your Bookie password. It expires in one hour.</p><p><a href="${resetUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}

async function storePasswordResetToken(userId, tokenHash, expiresAt) {
  if (useDatabase) {
    await pool.query(
      "DELETE FROM password_reset_tokens WHERE user_id = ?",
      [userId]
    );
    await pool.query(
      "INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
      [tokenHash, userId, expiresAt]
    );
    return;
  }

  for (const [savedHash, reset] of passwordResetTokens) {
    if (reset.userId === userId) passwordResetTokens.delete(savedHash);
  }
  passwordResetTokens.set(tokenHash, { userId, expiresAt: expiresAt.getTime() });
}

async function removePasswordResetToken(tokenHash) {
  if (useDatabase) {
    await pool.query(
      "DELETE FROM password_reset_tokens WHERE token_hash = ?",
      [tokenHash]
    );
    return;
  }

  passwordResetTokens.delete(tokenHash);
}

async function consumePasswordResetToken(tokenHash, passwordHash) {
  if (useDatabase) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.query(
        `SELECT user_id
         FROM password_reset_tokens
         WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP
         FOR UPDATE`,
        [tokenHash]
      );

      if (!rows.length) {
        await connection.rollback();
        return false;
      }

      const userId = rows[0].user_id;
      await connection.query(
        "UPDATE users SET password = ? WHERE id = ?",
        [passwordHash, userId]
      );
      await connection.query(
        "DELETE FROM password_reset_tokens WHERE user_id = ?",
        [userId]
      );
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  const reset = passwordResetTokens.get(tokenHash);
  if (!reset || reset.expiresAt <= Date.now()) {
    passwordResetTokens.delete(tokenHash);
    return false;
  }

  const user = [...users.values()].find((item) => item.id === reset.userId);
  if (!user) {
    passwordResetTokens.delete(tokenHash);
    return false;
  }

  user.password = passwordHash;
  users.set(user.email, user);
  for (const [savedHash, savedReset] of passwordResetTokens) {
    if (savedReset.userId === user.id) passwordResetTokens.delete(savedHash);
  }
  return true;
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    database: useDatabase ? "mysql" : "memory",
  });
});

app.get("/api/books", async (_req, res, next) => {
  if (!useDatabase) {
    return res.status(503).json({
      message: "The persistent book catalogue requires MySQL. Configure the DB settings and restart the backend.",
    });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, title, author, category, price, description, isbn,
              cover_image, cover_mime_type
       FROM book_catalog
       ORDER BY created_at DESC, id DESC`
    );
    return res.json({ books: getCatalogBookRows(rows) });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/books", requireAdmin, async (req, res, next) => {
  if (!useDatabase) {
    return res.status(503).json({
      message: "The persistent book catalogue requires MySQL. Configure the DB settings and restart the backend.",
    });
  }

  try {
    const book = validateNewBook(req.body);
    if (typeof book === "string") {
      return res.status(400).json({ message: book });
    }

    const [result] = await pool.query(
      `INSERT INTO book_catalog
         (title, author, category, price, description, isbn, cover_image, cover_mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        book.title,
        book.author,
        book.category,
        book.price,
        book.description,
        book.isbn,
        book.imageBuffer,
        book.mimeType,
      ]
    );

    return res.status(201).json({
      message: "Book saved to the catalogue.",
      book: {
        id: result.insertId,
        title: book.title,
        author: book.author,
        category: book.category,
        price: `$${book.price}`,
        description: book.description,
        isbn: book.isbn,
        available: true,
        tone: "navy",
        coverImage: `data:${book.mimeType};base64,${book.imageBuffer.toString("base64")}`,
      },
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/users/register", async (req, res, next) => {
  try {
    const validationError = validateRegistration(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const username = req.body.username.trim();
    const email = req.body.email.trim().toLowerCase();
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return res.status(409).json({ message: "Email address is already registered." });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await createUser(username, email, passwordHash);

    return res.status(201).json({
      message: "Registration successful!",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: adminEmails.has(user.email.toLowerCase()),
      },
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/users/login", async (req, res, next) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    return res.json({
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: adminEmails.has(user.email.toLowerCase()),
      },
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/users/forgot-password", async (req, res, next) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "A valid email address is required." });
    }

    const smtpConfiguration = getSmtpConfiguration();
    if (!smtpConfiguration) {
      return res.status(503).json({
        message:
          process.env.NODE_ENV === "production"
            ? "Password reset email is currently unavailable. Please contact support."
            : "Password reset email is not configured. Add SMTP settings to backend/.env and restart the backend.",
      });
    }

    const user = await findUserByEmail(email);
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
        .trim()
        .replace(/\/+$/, "");
      const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

      await storePasswordResetToken(user.id, tokenHash, expiresAt);
      try {
        await sendPasswordResetEmail(smtpConfiguration, email, resetUrl);
      } catch (error) {
        await removePasswordResetToken(tokenHash);
        throw error;
      }
    }

    return res.json({
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/users/reset-password", async (req, res, next) => {
  try {
    const token = typeof req.body.token === "string" ? req.body.token.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ message: "This password reset link is invalid or expired." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters." });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const passwordHash = await bcrypt.hash(password, 12);
    const reset = await consumePasswordResetToken(tokenHash, passwordHash);
    if (!reset) {
      return res.status(400).json({ message: "This password reset link is invalid or expired." });
    }

    return res.json({ message: "Password changed. You can now sign in." });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  if (useDatabase && error && (error.code === "ER_DUP_ENTRY" || error.errno === 1062)) {
    return res.status(409).json({ message: "Email address is already registered." });
  }

  console.error(error);
  return res.status(500).json({
    message:
      useDatabase
        ? "Database operation failed."
        : "An unexpected server error occurred.",
  });
});

async function start() {
  if (useDatabase) {
    await initializeDatabase();
  }

  app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
    console.log(`Storage: ${useDatabase ? "MySQL" : "in-memory development mode"}`);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Failed to start backend:", error.message);
    process.exit(1);
  });
}

module.exports = { app, start };
