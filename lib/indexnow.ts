import "server-only";

const BASE_URL = "https://www.vendora.trade";

export async function notifyStoreIndexNow(
  storeSlug: string
): Promise<boolean> {
  const key = process.env.INDEXNOW_KEY?.trim();

  if (!key || !storeSlug) {
    return false;
  }

  if (
    storeSlug === "." ||
    storeSlug === ".." ||
    /[\/\\?#,%\s]/.test(storeSlug)
  ) {
    return false;
  }

  const testStores = new Set([
    "ivan-ivanov",
    "nikoleta",
  ]);

  if (testStores.has(storeSlug)) {
    return false;
  }

  try {
    const slug = encodeURIComponent(storeSlug);

    const urlList = [
      `${BASE_URL}/store/${slug}`,
      `${BASE_URL}/en/store/${slug}`,
    ];

    const response = await fetch(
      "https://api.indexnow.org/indexnow",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          host: "www.vendora.trade",
          key,
          keyLocation: `${BASE_URL}/${key}.txt`,
          urlList,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      console.warn(
        "IndexNow submission failed:",
        response.status
      );

      return false;
    }

    return true;
  } catch (error) {
    console.error("IndexNow error:", error);
    return false;
  }
}
