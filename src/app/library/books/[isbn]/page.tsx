import BookDetail from "@/components/BookDetail";
import CloseHeader from "@/components/CloseHeader";
import Divider from "@/components/Divider";
import bookResultLayout from "@/components/bookResultLayout.module.css";
import styles from "./page.module.css";
import type { UserBook } from "@/lib/schema/book";
import { cookies } from "next/headers";

export default async function BookDetails({
  params,
}: {
  params: Promise<{ isbn: string }>;
}) {
  const cookieStore = await cookies();
  const { isbn } = await params;
  let userData: UserBook | null = null;
  let errorMessage: string | null = null;

  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL}/api/user-books/${isbn}`,
      {
        headers: {
          Cookie: cookieStore.toString(),
        },
        cache: "no-store",
      },
    );
    if (!res.ok) {
      errorMessage = `API Error: ${res.status}`;
    } else {
      userData = await res.json();
    }
  } catch (e) {
    errorMessage = "本の詳細情報の取得に失敗しました";
    console.log(e);
  }

  return (
    <div className={styles.detail}>
      <header className={styles.header}>
        <CloseHeader href="/library" />
      </header>
      <main className={styles.main}>
        <p>{errorMessage}</p>
        {userData && (
          <div className={bookResultLayout.mainContainer}>
            {/* スキャン結果の Divider 見出しと同じ行の高さを確保（ラベルは非表示） */}
            <Divider text={"\u00a0"} />
            <BookDetail userBook={userData} />
          </div>
        )}
      </main>
    </div>
  );
}
