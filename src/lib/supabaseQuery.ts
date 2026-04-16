/**
 * Pagination helper for Supabase queries.
 *
 * Why this exists: Supabase enforces a default limit of 1000 rows per query.
 * Tables that may grow beyond 1000 rows (admin lists of users, vocab words for
 * power users, mock test history, etc.) silently lose records without this
 * helper. Use `fetchAllPages` whenever you need a complete dataset.
 *
 * Usage:
 *   const all = await fetchAllPages((from, to) =>
 *     supabase.from("user_vocab_words").select("*").eq("user_id", uid).range(from, to)
 *   );
 */

const DEFAULT_PAGE_SIZE = 1000;
const MAX_PAGES_SAFETY = 50; // Hard cap = 50,000 rows. Adjust if needed.

type PageFetcher<T> = (
  from: number,
  to: number
) => PromiseLike<{ data: T[] | null; error: unknown }>;

export async function fetchAllPages<T>(
  fetcher: PageFetcher<T>,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<T[]> {
  const all: T[] = [];
  let page = 0;

  while (page < MAX_PAGES_SAFETY) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await fetcher(from, to);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < pageSize) break; // last page
    page += 1;
  }

  return all;
}
