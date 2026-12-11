import { NextRequest, NextResponse } from "next/server";
import {
  findBookInDb,
  getBookByIsbn,
  insertBookToDb,
} from "@/lib/books/bookDb";
import { bodySchema } from "@/lib/schema/book";
import { createSupabaseClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  let body;

  const { supabase, userId } = await createSupabaseClient();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    const existing = await findBookInDb(supabase, isbn);
    if (existing) {
      return NextResponse.json(existing, { status: 200 });
    }

    const book = await getBookByIsbn(isbn);
    if (!book) {
      return NextResponse.json(null, { status: 200 });
    }

    await insertBookToDb(supabase, book);

    return NextResponse.json(book, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unexpected error while resolving book" },
      { status: 502 },
    );
  }
}
