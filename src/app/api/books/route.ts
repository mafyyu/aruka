import { NextRequest, NextResponse } from "next/server";
import { fetchCoverImageUrlByIsbn } from "@/features/google-books/client";
import { fetchNdlBook } from "@/features/ndl/parser";
import { bodySchema, BookSchema } from "@/lib/schema/book";

export async function POST(request: NextRequest) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsedBody = bodySchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json({ error: "Invalid ISBN" }, { status: 400 });
  }

  const { isbn } = parsedBody.data;

  try {
    const [ndlBook, coverUrl] = await Promise.all([
      fetchNdlBook(isbn),
      fetchCoverImageUrlByIsbn(isbn),
    ]);
    if (!ndlBook) {
      return NextResponse.json(null, { status: 200 });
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

    const parsedResponse = BookSchema.safeParse(book);
    if (!parsedResponse.success) {
      console.error("Failed to validate NDL book response");
      return NextResponse.json(
        { error: "Invalid book API response" },
        { status: 502 },
      );
    }

    return NextResponse.json(parsedResponse.data, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unexpected error while fetching NDL API" },
      { status: 502 },
    );
  }
}
