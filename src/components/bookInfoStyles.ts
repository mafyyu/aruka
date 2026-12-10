/** スキャン結果（BookPreview）と詳細（BookDetail）で共有する書誌テキストの見た目 */
export const bookInfoStyles = {
  blockContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
    margin: "0 auto",
  },
  imgContainer: {
    width: "100%",
    maxWidth: "120px",
  },
  cover: {
    width: "100%",
    filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.50))",
    marginTop: "20%",
  },
  contents: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
    marginTop: "20px",
    gap: "10px",
  },
  title: {
    width: "100%",
    textAlign: "center",
    fontSize: "25px",
    fontWeight: 700,
    lineHeight: 1.4,
    margin: 0,
  },
  secondaryLine: {
    width: "100%",
    textAlign: "center",
    fontWeight: 400,
    lineHeight: 1.4,
    margin: 0,
  },
} as const;
