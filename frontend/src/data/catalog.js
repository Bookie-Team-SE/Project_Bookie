import axios from "axios";
import { books as starterBooks } from "./books";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export async function getAddedBooks() {
  const response = await axios.get(`${API_BASE_URL}/books`);
  if (!Array.isArray(response.data.books)) {
    throw new TypeError("The book catalogue response is invalid.");
  }
  return response.data.books;
}

export async function getCatalogBooks() {
  return [...starterBooks, ...(await getAddedBooks())];
}
