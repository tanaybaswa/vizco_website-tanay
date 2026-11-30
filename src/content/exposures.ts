export type Exposure = {
  headline: string;
  line: string;
  /** The risk's common name, for compact lists such as the header menu */
  short: string;
};

export type ExposureGroup = {
  name: string;
  items: Exposure[];
};

/**
 * Plain-language examples of how AI goes wrong, in our own words, grouped by what goes wrong.
 * Not a complete list. Numbering (01 to 12) is generated from the order here.
 */
export const EXPOSURE_GROUPS: ExposureGroup[] = [
  {
    name: "Says the wrong thing",
    items: [
      { headline: "It says something untrue.", line: "A customer acts on it, and holds you to it.", short: "Hallucination" },
      { headline: "It shares what it shouldn't.", line: "Private data reaches the wrong person.", short: "Data leakage" },
      { headline: "It copies someone else's work.", line: "Protected content ends up in what it produces.", short: "IP infringement" },
    ],
  },
  {
    name: "Does the wrong thing",
    items: [
      { headline: "It acts without permission.", line: "It pays, sends or deletes without approval.", short: "Unapproved actions" },
      { headline: "It goes beyond its job.", line: "It takes on tasks no one gave it, and acts on them.", short: "Excessive agency" },
      { headline: "It obeys the wrong instructions.", line: "Hidden text in a document takes control.", short: "Prompt injection" },
    ],
  },
  {
    name: "Stops behaving as tested",
    items: [
      { headline: "It changes how it behaves.", line: "It drifts from what you tested, and no one notices.", short: "Model drift" },
      { headline: "It won't stop when told.", line: "The off switch fails, and it keeps acting.", short: "Failed shutdown" },
      { headline: "An update breaks it.", line: "The model underneath changes, and your workflow fails.", short: "Update regression" },
    ],
  },
  {
    name: "Lands you with the bill",
    items: [
      { headline: "It runs up costs.", line: "It loops or overuses paid services, and the bill lands on you.", short: "Runaway spend" },
      { headline: "It treats people unfairly.", line: "A group loses out, and regulators notice.", short: "Algorithmic bias" },
      { headline: "It breaks the rules.", line: "A legal duty is missed, and you answer for it.", short: "Non-compliance" },
    ],
  },
];

export const EXPOSURE_COUNT = EXPOSURE_GROUPS.reduce((n, g) => n + g.items.length, 0);
