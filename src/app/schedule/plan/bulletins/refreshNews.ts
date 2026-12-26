"use server";

import { updateTag } from "next/cache";

/** Staff see what they saved at once, on the news pages and the front page. */
export const refreshNews = async () => {
  updateTag("news");
};
