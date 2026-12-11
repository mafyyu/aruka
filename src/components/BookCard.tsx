import Image from "next/image";

const styles = {
  card: {
    position: "relative",
    width: "100%",
    maxWidth: "120px",
  },
  cover: {
    width: "100%",
    // filter: drop-shadow は iOS Safari で絞り込み切り替え時に残像が残るため box-shadow を使う
    boxShadow: "0 6px 8px rgba(0,0,0,0.35)",
  },
  ownedBadge: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "25px",
    height: "25px",
    backgroundColor: "#58AB64CC",
    position: "absolute",
    borderRadius: "100%",
    top: "10px",
    right: "6px",
  },
  wantedBadge: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "25px",
    height: "25px",
    backgroundColor: "#FFB877CC",
    position: "absolute",
    borderRadius: "100%",
    top: "10px",
    right: "6px",
  },
  badgeIcon: {
    width: "80%",
    height: "80%",
    display: "block",
  },
} as const;

type BookCardProps = {
  book: {
    isbn: string;
    imageUrl: string | null;
    isOwned: "owned" | "in_library";
  };
};

export default function BookCard({ book }: BookCardProps) {
  switch (book.isOwned) {
    case "owned":
      return (
        <>
          <div style={styles.card}>
            {book.imageUrl && (
              <Image
                style={styles.cover}
                src={book.imageUrl}
                alt="bookCover"
                width={120}
                height={180}
                sizes="120px"
              />
            )}
            <div style={styles.ownedBadge}>
              <Image
                style={styles.badgeIcon}
                src="/owned.svg"
                alt="owned"
                width={20}
                height={20}
              />
            </div>
          </div>
        </>
      );
    case "in_library":
      return (
        <>
          <div style={styles.card}>
            {book.imageUrl && (
              <Image
                style={styles.cover}
                src={book.imageUrl}
                alt="bookCover"
                width={120}
                height={180}
                sizes="120px"
              />
            )}
            <div style={styles.wantedBadge}>
              <Image
                style={styles.badgeIcon}
                src="/wanted.svg"
                alt="wanted"
                width={20}
                height={20}
              />
            </div>
          </div>
        </>
      );
    default:
      return null;
  }
}
