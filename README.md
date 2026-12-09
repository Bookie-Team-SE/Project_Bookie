# Project_Bookie

BOOKIE – Book Borrowing and Selling System
Borrow the Story. Buy the Favorite.

BOOKIE is a web-based book borrowing and selling system designed to make reading more affordable and convenient. It allows users to borrow books for a certain period or purchase books they want to keep.
BOOKIE also helps manage book borrowing, returning, and purchasing activities in one platform.

# 🎯 Project Overview

# The Problem
Buying every book can be expensive, especially for students and people who enjoy reading regularly. Some readers only want to read a book temporarily rather than purchase it.
Additionally, managing book borrowing, returning, and sales manually can take time and lead to mistakes.

# Our Solution

 -BOOKIE provides a platform where users can:
 -Borrow books instead of purchasing every book.
 -Return borrowed books and track their borrowing status.
 -Purchase books they want to own permanently.

# Our goal is to make books more accessible while providing a convenient way to manage borrowing and selling activities.

 Main Features
 1. Book Borrowing
 -Browse available books.
 -Borrow books for a specific period.
 -Manage borrowing activities.

 2. Book Returning and Status Updates
 -Return borrowed books.
 -Update borrowing and returning statuses.
 -Track the current status of borrowed books.

 3. Book Buying
 -Browse books available for purchase.
 -Select and purchase books.
 -Buy books to keep permanently.

# Technologies Used
- frontend :react js
- backend :node js + express js
- database :MySQL

# Deployment
 BOOKIE is planned to be deployed using Vercel.

# Development Team
. Gen11-SE-Team12
. Name :
1. Dan Thidamorokat
2. Kong Theara
3. Vun Devit 
4. Sorm Monyreaksmey

## Password reset email setup

The forgot-password flow requires an SMTP email provider. Add the following
provider settings to `backend/.env` (see `backend/.env.example` for the
available variables):

- `FRONTEND_URL` - the frontend origin, such as `http://localhost:5173`
- `SMTP_HOST`, `SMTP_PORT`, and `SMTP_SECURE`
- `SMTP_USER` and `SMTP_PASS` when the provider requires authentication
- `SMTP_FROM` - the sender address accepted by the provider

Keep SMTP credentials private and do not commit `backend/.env`. Restart the
backend after configuring these values. Reset links expire after one hour and
can only be used once.

## Book catalogue and cover images

The six original starter books are defined in the frontend. The backend also
seeds ten public-domain classics into the MySQL `book_catalog` table when it
starts. Their covers use original illustrated artwork, not scans of published
editions. Additional books added by an administrator, including their uploaded
cover images, are stored in the same table and loaded into Discover and book
details. The seed entries are inserted only when their IDs are missing.

To allow an administrator to add books:

1. Register a Bookie account for the administrator.
2. Add that account's email address to `ADMIN_EMAILS` in `backend/.env`.
   Multiple addresses can be separated by commas.
3. Restart the backend and sign in again.
4. Open **Add books** in the top navigation to add a title, author, category,
   price, description, ISBN, and a PNG, JPEG, or WebP cover image (up to 5 MB).

Only emails in `ADMIN_EMAILS` can save catalogue books. When no MySQL
connection is configured, the shared book catalogue is unavailable rather
than being stored temporarily in memory.