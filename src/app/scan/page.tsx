"use client";
import { BrowserMultiFormatOneDReader } from "@zxing/browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarcodeFormat,
  DecodeHintType,
  NotFoundException,
} from "@zxing/library";
import CloseHeader from "@/components/CloseHeader";
import BookPreview from "@/components/BookPreview";
import Divider from "@/components/Divider";
import OwnedStatusBadge from "@/components/OwnedStatusBadge";
import LibraryActionButton from "@/components/LibraryActionButton";
import bookResultLayout from "@/components/bookResultLayout.module.css";
import styles from "./page.module.css";
import { BookSchema, type Book } from "@/lib/schema/book";
import { addUserBook, AddUserBookError } from "@/lib/addUserBook";
import { updateOwnStatus } from "@/lib/updateOwnStatus";
import { toast } from "react-hot-toast";
import { LoadingLottie } from "@/components/LoadingLottie";

type LibraryStatus = "not_in_library" | "in_library" | "owned";
type FetchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; book: Book; libraryStatus: LibraryStatus }
  | { status: "notFound" }
  | { status: "error"; reason: "bookFetch" | "statusFetch" | "network" };

type IScanControls = { stop: () => void };

export default function Scan() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatOneDReader | null>(null);

  const [isbn, setIsbn] = useState<string>("");
  const [isScanning, setIsScanning] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [result, setResult] = useState<Book | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [status, setStatus] = useState<LibraryStatus>("not_in_library");
  const [fetchState, setFetchState] = useState<FetchState>({
    status: "idle",
  });

  const fetchInFlightRef = useRef(false);
  const decodeHandledRef = useRef(false);
  const scanControlsRef = useRef<IScanControls | null>(null);
  // 追加・更新の二重実行を防ぐロック(stateと違い代入した瞬間に反映される)
  const savingRef = useRef(false);

  // エラーからtoastを出して元の画面に戻す共通関数
  const handleScanError = (message: string) => {
    toast.error(message, { duration: 5000 });
    setIsScanning(true);
    setFetchState({ status: "idle" });
  };

  // 情報の取得
  const fetchBook = useCallback(async (isbn: string) => {
    if (fetchInFlightRef.current) return;
    fetchInFlightRef.current = true;
    setFetchState({ status: "loading" });
    try {
      // ステータス取得に必要なのはISBNだけなので、書誌の取得と並列に投げる
      const [res, userBooksRes] = await Promise.all([
        fetch("/api/books", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isbn }),
        }),
        fetch(`/api/user-books/status?isbn=${isbn}`),
      ]);

      if (!res.ok) {
        setFetchState({ status: "error", reason: "bookFetch" });
        handleScanError("本の情報を取得できませんでした。");
        return;
      }

      const data = await res.json();
      if (data === null) {
        setResult(null);
        setFetchState({ status: "notFound" });
        handleScanError("該当する書籍が見つかりませんでした。");
        return;
      }

      const parsedBook = BookSchema.safeParse(data);
      if (!parsedBook.success) {
        setFetchState({ status: "error", reason: "bookFetch" });
        handleScanError("本の情報を取得できませんでした。");
        return;
      }

      const book = parsedBook.data;
      setResult(book);
      // 新しい本を読み取ったら追加・更新のロックを解除する
      savingRef.current = false;
      setIsSaving(false);

      if (!userBooksRes.ok) {
        setFetchState({ status: "error", reason: "statusFetch" });
        handleScanError("ライブラリ状態を取得できませんでした。");
        return;
      }

      const resData = await userBooksRes.json();
      setStatus(resData.status);
      setFetchState({
        status: "success",
        book,
        libraryStatus: resData.status,
      });
    } catch (error) {
      console.log("fetchbook error", error);
      setFetchState({ status: "error", reason: "network" });
      handleScanError("通信に失敗しました。");
    } finally {
      fetchInFlightRef.current = false;
    }
  }, []);

  const mountedRef = useRef(true);

  // カメラ操作
  useEffect(() => {
    if (!isScanning || !videoRef.current) return;
    mountedRef.current = true;
    decodeHandledRef.current = false;
    let stream: MediaStream | null = null;

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 360 },
        aspectRatio: { ideal: 2 / 1 },
      },
    };

    // 特定のバーコードのみ読み取り
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]);

    const codeReader = new BrowserMultiFormatOneDReader(hints);
    readerRef.current = codeReader;

    codeReader.decodeFromConstraints(
      constraints,
      videoRef.current,
      (result, error, controls) => {
        scanControlsRef.current = controls;
        if (!stream && videoRef.current?.srcObject instanceof MediaStream) {
          stream = videoRef.current.srcObject;
        }
        if (mountedRef.current === false) {
          controls.stop();
          return;
        }
        if (result) {
          const text = result.getText();
          if (text.startsWith("978") || text.startsWith("979")) {
            if (decodeHandledRef.current) return;
            decodeHandledRef.current = true;
            controls.stop();
            scanControlsRef.current = null;
            setIsbn(text);
            setIsScanning(false);
            fetchBook(text);
          } else return;
        }
        if (error && !(error instanceof NotFoundException)) {
          console.log("error", error);
        }
      },
    );
    return () => {
      mountedRef.current = false;
      scanControlsRef.current?.stop();
      scanControlsRef.current = null;
    };
  }, [isScanning, fetchBook]);

  // 失敗時のみロックを解除する
  const releaseLock = () => {
    savingRef.current = false;
    setIsSaving(false);
  };

  // dbに追加する処理
  const handleAdd = async (isOwned: boolean) => {
    if (!result || savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);

    try {
      await addUserBook(result, isOwned);
      toast.success("ライブラリに追加しました。");
      router.push("/library");
    } catch (error) {
      if (error instanceof AddUserBookError && error.status === 409) {
        toast.error("この本はすでにライブラリにあります。");
        await refreshStatus(result.isbn);
      } else {
        toast.error("ライブラリへの追加に失敗しました。");
      }
      releaseLock();
    }
  };

  // 購入済みに変更する
  const handleUpdate = async () => {
    if (!result || savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);

    try {
      await updateOwnStatus(result, true);
      toast.success("購入済みに変更しました。");
      router.push("/library");
    } catch (error) {
      console.error("Failed to update book status:", error);
      toast.error("ステータスの変更に失敗しました。");
      releaseLock();
    }
  };

  // ライブラリ状態を取り直す(別タブ・別端末で追加済みだった場合に表示を合わせる)
  const refreshStatus = async (isbn: string) => {
    try {
      const res = await fetch(`/api/user-books/status?isbn=${isbn}`);
      if (!res.ok) return;
      const data = await res.json();
      setStatus(data.status);
    } catch {
      // 取り直しに失敗しても表示が古いだけなので無視する
    }
  };

  return (
    <>
      <header className={styles.header}>
        <CloseHeader href="/library" />
      </header>
      <main>
        {isScanning && (
          <div>
            <div className={styles.scanner}>
              <video
                ref={videoRef}
                className={styles.video}
                playsInline
                muted
                autoPlay
                onLoadedMetadata={() => {
                  setCameraReady(true);
                }}
              />
              {cameraReady && <div className={styles.scanLine}></div>}
            </div>

            <h3 className={styles.faildScan}>読み取れない場合</h3>
            <div className={styles.container}>
              <input
                className={styles.input}
                type="tel"
                inputMode="numeric"
                name="isbn"
                id="isbn"
                maxLength={13}
                required
                placeholder="9784123456789"
                pattern="^[\x00-\x7F]+$"
                title="本の裏表紙にある「9から始まる13桁の数字（ISBN）」を入力してください"
                onChange={(e) => {
                  setIsbn(e.target.value.replace(/[^0-9]/g, ""));
                }}
              />
              <button
                className={styles.searchButton}
                type="button"
                disabled={isbn.length != 13 || !isScanning}
                onClick={() => {
                  setIsScanning(false);
                  fetchBook(isbn);
                }}
              >
                検索
              </button>
            </div>
          </div>
        )}
        {fetchState.status === "loading" && <LoadingLottie />}
        {!isScanning && result && fetchState.status === "success" && (
          <div className={bookResultLayout.mainContainer}>
            <Divider text="スキャン結果"></Divider>
            <BookPreview book={result}></BookPreview>
            <OwnedStatusBadge status={status}></OwnedStatusBadge>
            <LibraryActionButton
              status={status}
              onAddOwned={
                status == "not_in_library" ? () => handleAdd(true) : undefined
              }
              onAddNotOwned={
                status == "not_in_library" ? () => handleAdd(false) : undefined
              }
              onChangeOwned={status == "in_library" ? handleUpdate : undefined}
              disabled={isSaving}
            ></LibraryActionButton>
            <button
              className={styles.rescan}
              onClick={() => {
                setIsScanning(true);
              }}
            >
              もう一度スキャン
            </button>
          </div>
        )}
      </main>
    </>
  );
}
