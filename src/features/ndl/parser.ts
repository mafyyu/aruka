import "server-only";
import { XMLParser } from "fast-xml-parser";
import { IsbnSchema } from "@/lib/schema/book";
import { NdlResponseSchema } from "./schemas";

const NDL_ENDPOINT = "https://ndlsearch.ndl.go.jp/api/opensearch";

const parser = new XMLParser({
  ignoreAttributes: true,
  parseTagValue: false,
  isArray: (name) => ["item", "dc:creator", "dc:publisher"].includes(name), // 配列として扱う要素を指定
});

export async function fetchNdlBook(isbn: string) {
  const parsedIsbn = IsbnSchema.safeParse(isbn);
  if (!parsedIsbn.success) {
    throw new Error("Invalid ISBN");
  }

  const params = new URLSearchParams({
    isbn: parsedIsbn.data,
    dpid: "iss-ndl-opac",
  });
  const res = await fetch(`${NDL_ENDPOINT}?${params}`);
  if (!res.ok) {
    throw new Error(`NDL request failed: ${res.status}`);
  }
  const xml = await res.text();
  const raw = parser.parse(xml);
  const parsed = NdlResponseSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("Failed to parse NDL API response", parsed.error.flatten());
    throw new Error("Invalid NDL API response");
  }
  const book = parsed.data;
  if (!book) return null;
  return { ...book, isbn: parsedIsbn.data };
}
