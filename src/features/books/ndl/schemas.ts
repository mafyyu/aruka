import "server-only";
import z from "zod";

export const NdlResponseSchema = z
  .object({
    rss: z.object({
      channel: z.object({
        item: z
          .array(
            z.object({
              "dc:title": z.string(),
              "dcndl:volume": z.string().optional(),
              "dcndl:titleTranscription": z.string().optional(),
              "dc:creator": z.array(z.string()).optional(),
              "dc:publisher": z.array(z.string()).optional(),
            }),
          )
          .optional(),
      }),
    }),
  })
  .transform((data) => {
    // 著者名の配列から不要な部分を削除し、名前を連結
    const cleanName = (s: string) =>
      s
        .replace(/,\s*\d{4}-(\d{4})?$/, "")
        .replace(/,\s*/g, "")
        .trim();
    // 楽天 API と同様、複数ヒット時も先頭の item のみを採用する
    const item = data.rss.channel.item?.[0];
    if (!item) return null;
    return {
      title: [item["dc:title"], item["dcndl:volume"]].filter(Boolean).join(" "),
      titleKana: item["dcndl:titleTranscription"]?.replace(/\s+/g, ""),
      author: (item["dc:creator"] ?? []).map(cleanName).join(", "),
      publisherName: item["dc:publisher"]?.[0] ?? "",
    };
  });

export type NdlBook = NonNullable<z.output<typeof NdlResponseSchema>>;
