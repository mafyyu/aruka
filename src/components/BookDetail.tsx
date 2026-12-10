import type { UserBook } from "@/lib/schema/book";
import OwnedStatusBadge from "./OwnedStatusBadge";
import Image from "next/image";
import { bookInfoStyles } from "./bookInfoStyles";

type BookDetailProps = {
  userBook: UserBook;
};

export default function BookDetail({ userBook }: BookDetailProps) {
  const { book, isOwned } = userBook;

  return (
    <div style={bookInfoStyles.blockContainer}>
      <div style={bookInfoStyles.imgContainer}>
        {book.image && (
          <Image
            style={bookInfoStyles.cover}
            src={book.image}
            alt={`「${book.title}」の表紙`}
            width={120}
            height={180}
            sizes="120px"
          />
        )}
      </div>
      <div style={bookInfoStyles.contents}>
        <h3 style={bookInfoStyles.title}>{book.title}</h3>
        <h4 style={bookInfoStyles.secondaryLine}>{book.author}</h4>
        {book.publisherName ? (
          <h4 style={bookInfoStyles.secondaryLine}>{book.publisherName}</h4>
        ) : null}
        <h4 style={bookInfoStyles.secondaryLine}>ISBN-{book.isbn}</h4>
        <OwnedStatusBadge status={isOwned} />
      </div>
    </div>
  );
}
