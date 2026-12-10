import type { Book } from "@/lib/schema/book";
import Image from "next/image";
import { bookInfoStyles } from "./bookInfoStyles";

export default function BookPreview({ book }: { book: Book }) {
  return (
    <div style={bookInfoStyles.blockContainer}>
      <div style={bookInfoStyles.imgContainer}>
        {book.image && (
          <Image
            style={bookInfoStyles.cover}
            src={book.image}
            alt={book.title ? `${book.title} の表紙` : "書籍の表紙"}
            width={120}
            height={180}
            sizes="120px"
          />
        )}
      </div>
      <div style={bookInfoStyles.contents}>
        <h3 style={bookInfoStyles.title}>{book.title}</h3>
        <h4 style={bookInfoStyles.secondaryLine}>{book.author}</h4>
        <h4 style={bookInfoStyles.secondaryLine}>ISBN-{book.isbn}</h4>
      </div>
    </div>
  );
}
