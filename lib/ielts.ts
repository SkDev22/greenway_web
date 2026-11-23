/* IELTS batch types and wording shared by the public site and the admin console. */

export const IELTS_MODES = ["In office", "Online", "In office & online"] as const;
export type IeltsMode = (typeof IELTS_MODES)[number];

/** A batch as the public site sees it (fee only when staff chose to show it). */
export type PublicBatch = {
  id: string;
  name: string;
  startsOn: string; // "YYYY-MM-DD"
  endsOn: string | null;
  schedule: string;
  mode: IeltsMode;
  seatsLeft: number;
  fee: number | null;
};

export type IeltsOverview = {
  /** Open batches that haven't started yet, soonest first */
  upcoming: PublicBatch[];
  /** The soonest upcoming batch with seats left */
  next: PublicBatch | null;
};

export const EMPTY_IELTS: IeltsOverview = { upcoming: [], next: null };

/** "2027-01-12" → "Tue 12 Jan 2027" */
export function formatDay(isoDate: string, opts: { weekday?: boolean; year?: boolean } = { weekday: true, year: true }) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: opts.weekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: opts.year ? "numeric" : undefined,
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** "2026-12-25" → "Fri 25 Dec"; a range → "Fri 25 – Sat 26 Dec" style ("Fri 25 Dec – Mon 5 Jan" across months) */
export function formatDateRange(start: string, end: string) {
  if (start === end) return formatDay(start, { weekday: true, year: false });
  return `${formatDay(start, { weekday: true, year: false })} – ${formatDay(end, { weekday: true, year: false })}`;
}

export const formatLkr =(n: number) => `LKR ${n.toLocaleString("en-LK")}`;

/** Seats wording: "Only 3 seats left" when few remain, otherwise "Limited seats". */
export function seatsText(b: PublicBatch) {
  return b.seatsLeft <= 5 ? `Only ${b.seatsLeft} ${b.seatsLeft === 1 ? "seat" : "seats"} left` : "Limited seats";
}

/** One-line status for banners and the popup. */
export function ieltsHeadline(o: IeltsOverview) {
  if (o.next) return `Next batch starts ${formatDay(o.next.startsOn)} · ${seatsText(o.next)}`;
  if (o.upcoming.length > 0) return "Current batches are full · Join the waiting list";
  return "New batches announced soon · Register your interest";
}

/** Short status for menus and the home quick path: never claims a batch is open when none is. */
export function ieltsMenuLabel(o: IeltsOverview) {
  if (o.next) return "New batch open";
  if (o.upcoming.length > 0) return "Join the waiting list";
  return "Register your interest";
}

/** Sentence for FAQs: "When does the next batch start?" */
export function ieltsNextBatchSentence(o: IeltsOverview) {
  if (o.next) {
    const n = o.next;
    return `Registration is open now for the ${n.name} starting ${formatDay(n.startsOn)} (${n.schedule}, ${n.mode.toLowerCase()}). ${seatsText(n)}.`;
  }
  if (o.upcoming.length > 0) return "Our current batches are full. Contact us to join the waiting list and we'll let you know when the next batch opens.";
  return "New batches are announced regularly. Contact us to register your interest and we'll tell you as soon as dates are set.";
}

/** Today's date in Sri Lanka as "YYYY-MM-DD" */
export const todayInColombo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
