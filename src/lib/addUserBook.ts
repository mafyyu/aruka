import z from "zod";
import { BookSchema } from "./schema/book";

type Book = z.infer<typeof BookSchema>;

// ステータスコードを呼び出し側で判定できるようにするエラー
export class AddUserBookError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "AddUserBookError";
  }
}

export async function addUserBook(book: Book, isOwned: boolean) {
  const res = await fetch("/api/user-books", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      isbn: book.isbn,
      isOwned: isOwned,
    }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new AddUserBookError(error.error ?? "Failed to add book", res.status);
  }

  return res.json();
}
