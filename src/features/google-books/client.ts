import "server-only";
import { IsbnSchema } from "@/lib/schema/book";
import {
  GoogleBooksVolumesListSchema,
  type GoogleBooksImageLinks,
} from "./schemas";

/** @see https://developers.google.com/books/docs/v1/reference/volumes/list */
const GOOGLE_BOOKS_VOLUMES_LIST_URL =
  "https://www.googleapis.com/books/v1/volumes";

function toHttpsUrl(url: string): string {
  return url.startsWith("http:") ? url.replace(/^http:/, "https:") : url;
}

function pickCoverUrl(imageLinks: GoogleBooksImageLinks | undefined): string {
  if (!imageLinks) return "";
  const raw = imageLinks.thumbnail ?? imageLinks.smallThumbnail ?? "";
  return raw ? toHttpsUrl(raw) : "";
}

/**
 * ISBN で books.volumes.list を検索し、表紙 URL のみ返す。
 * クエリは `q=isbn:{isbn}`（@see https://developers.google.com/books/docs/v1/using#PerformingSearch）
 * 見つからない・失敗時は空文字。
 */
export async function fetchCoverImageUrlByIsbn(isbn: string): Promise<string> {
  const parsedIsbn = IsbnSchema.safeParse(isbn);
  if (!parsedIsbn.success) {
    throw new Error("Invalid ISBN");
  }

  const params = new URLSearchParams({
    q: `isbn:${parsedIsbn.data}`,
    maxResults: "1",
    printType: "books",
    projection: "lite",
  });

  try {
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`,
      {
        headers: { "X-Goog-Api-Key": process.env.GOOGLE_BOOKS_API_KEY! },
      },
    );
    if (!res.ok) {
      console.error(`Google Books volumes.list failed: ${res.status}`);
      return "";
    }

    const raw = await res.json();
    const parsed = GoogleBooksVolumesListSchema.safeParse(raw);
    if (!parsed.success) {
      console.error("Failed to parse Google Books volumes.list response");
      return "";
    }

    const { totalItems, items } = parsed.data;
    if (totalItems === 0 || !items?.length) {
      return "";
    }

    return pickCoverUrl(items[0].volumeInfo?.imageLinks);
  } catch (error) {
    console.error("Google Books volumes.list error", error);
    return "";
  }
}
