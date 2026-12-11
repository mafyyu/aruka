import "server-only";

import { fetchCoverImageUrlByIsbn } from "@/features/books/google-books/client";
import { fetchNdlBook } from "@/features/books/ndl/parser";
import { BookSchema, type Book } from "@/lib/schema/book";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * `books` テーブルから ISBN で 1 件取得する。
 * 行が無い場合は `null`、DB エラーまたはスキーマ不整合時は例外を投げる。
 */
export async function findBookInDb(
  supabase: SupabaseClient,
  isbn: string,
): Promise<Book | null> {
  const { data, error } = await supabase
    .from("books")
    .select("isbn, title, titleKana, author, publisherName, image, caption")
    .eq("isbn", isbn)
    .maybeSingle();

  if (error) {
    console.error(error);
    throw new Error("Failed to fetch book from database");
  }

  if (!data) {
    return null;
  }

  const parsed = BookSchema.safeParse(data);
  if (!parsed.success) {
    console.error("Invalid book row in database", parsed.error.issues);
    throw new Error("Invalid book in database");
  }

  return parsed.data;
}

/**
 * ISBN から書誌を取得し、`Book` 形に整える（DB に未登録のとき用）。
 * 該当が無い場合は `null`、取得や検証の失敗時は例外を投げる。
 */
export async function getBookByIsbn(isbn: string): Promise<Book | null> {
  const [ndlBook, coverUrl] = await Promise.all([
    fetchNdlBook(isbn),
    fetchCoverImageUrlByIsbn(isbn),
  ]);

  if (!ndlBook) {
    return null;
  }

  const book = {
    title: ndlBook.title,
    titleKana: ndlBook.titleKana ?? "",
    author: ndlBook.author,
    publisherName: ndlBook.publisherName,
    isbn: ndlBook.isbn,
    image: coverUrl,
    caption: "",
  };

  const parsed = BookSchema.safeParse(book);
  if (!parsed.success) {
    console.error("Failed to validate book response");
    throw new Error("Invalid book response");
  }

  return parsed.data;
}

/**
 * `books` テーブルに書誌を登録する。同一 ISBN が既にある場合は上書きしない。
 * insert に失敗した場合は例外を投げる。
 */
export async function insertBookToDb(
  supabase: SupabaseClient,
  book: Book,
): Promise<void> {
  const { error } = await supabase.from("books").upsert(
    {
      isbn: book.isbn,
      title: book.title,
      titleKana: book.titleKana,
      author: book.author,
      publisherName: book.publisherName,
      image: book.image,
      caption: book.caption,
    },
    { onConflict: "isbn", ignoreDuplicates: true },
  );

  if (error) {
    console.error(error);
    throw new Error("Failed to insert book into database");
  }
}
