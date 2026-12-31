export const INDUSTRIES = ["commercial_printing", "furniture_manufacturing", "machine_shop", "warehousing", "self_storage", "hotel", "food_production", "other"] as const;
export type Industry = (typeof INDUSTRIES)[number];

/** The six details assistants key today. Location facts are kept per building. */
export const FIELDS = ["insured", "business", "insured_value", "claims", "start_date", "year_built"] as const;
export type Field = (typeof FIELDS)[number];
export const FIELD_LABELS: Record<Field, string> = {
  insured: "Insured", business: "Business", insured_value: "Insured value", claims: "Claims", start_date: "Start date", year_built: "Year built",
};

export type Source = { document: string; page: number | null; cell: string | null; quote: string };

/**
 * found: the quote is in the document where the Reader said it was.
 * not_found: it isn't, so the value is not trusted.
 * unreadable: the page is a picture, so code cannot check it and a person must.
 */
export type Proof = "found" | "not_found" | "unreadable";

export type Claim = { value: string | number; source: Source; proof: Proof };

export type FactStatus = "missing" | "conflict" | "needs_check" | "confirmed" | "unresolved";

export type Fact = {
  field: Field;
  /** null means the fact is about the whole business. */
  location: string | null;
  status: FactStatus;
  /** Every value any document gave, never overwritten. */
  claims: Claim[];
  /** What a person settled on. Empty until someone confirms or corrects it. */
  settled: { value: string | number; by: string; at: string; corrected: boolean } | null;
};

export type Role = "assistant" | "underwriter" | "senior_underwriter" | "chief_underwriting_officer";
export type Person = { name: string; role: Role };
