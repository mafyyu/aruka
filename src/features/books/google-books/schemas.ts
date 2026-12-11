import "server-only";
import z from "zod";

/**
 * Google Books API の画像リンクスキーマ
 * @see https://developers.google.com/books/docs/v1/reference/volumes#resource-volume
 */
const imageLinksSchema = z.object({
  thumbnail: z.string().optional(),
  smallThumbnail: z.string().optional(),
});

const volumeSchema = z.object({
  kind: z.literal("books#volume").optional(),
  volumeInfo: z
    .object({
      imageLinks: imageLinksSchema.optional(),
    })
    .optional(),
});

/**
 * books.volumes.list のレスポンス
 * @see https://developers.google.com/books/docs/v1/reference/volumes/list
 */
export const GoogleBooksVolumesListSchema = z.object({
  kind: z.literal("books#volumes"),
  totalItems: z.number(),
  items: z.array(volumeSchema).optional(),
});

export type GoogleBooksImageLinks = z.infer<typeof imageLinksSchema>;
