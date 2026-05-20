export const VALID_CATEGORIES = [
  "Academic",
  "Arts",
  "Career",
  "Lecture",
  "Social",
  "Sports",
  "Technology",
  "Workshop",
] as const;

export type Category = typeof VALID_CATEGORIES[number];
