import type { VerificationStatus } from "@/types/domain";

export type ItinerarySlot = "morning" | "afternoon" | "evening" | "night";

export interface ItineraryStop {
  slot: ItinerarySlot;
  title: string;
  detail: string | null;
  source: "circuit" | "experience" | "attraction" | "stay" | "pending";
  isVerified: boolean;
}

export interface ItineraryCircuit {
  morningPlan: string;
  afternoonPlan: string;
  eveningPlan: string;
  nightPlan: string | null;
  verificationStatus: VerificationStatus;
}

export interface ItineraryInput {
  circuit: ItineraryCircuit | null;
  experiences: { titleEn: string }[];
  attractions: { name: string; distanceKm: number | null }[];
  hasStay: boolean;
}

/**
 * Builds the four-part day the proposal describes: morning farm and knowledge,
 * afternoon food and folklore, evening nearby attractions, night a verified stay.
 *
 * The village micro-circuit is used only when an administrator has verified it.
 * Otherwise the slots fall back to what the booking actually contains and the
 * remaining slots are marked pending — the itinerary never invents a stop.
 */
export function buildItinerary({
  circuit,
  experiences,
  attractions,
  hasStay,
}: ItineraryInput): ItineraryStop[] {
  const circuitVerified = circuit?.verificationStatus === "verified";

  const nearest = attractions.find(
    (attraction) => attraction.distanceKm !== null
  ) ?? attractions[0];

  const morning: ItineraryStop =
    circuitVerified && circuit
      ? {
          slot: "morning",
          title: circuit.morningPlan,
          detail: null,
          source: "circuit",
          isVerified: true,
        }
      : experiences[0]
        ? {
            slot: "morning",
            title: experiences[0].titleEn,
            detail: null,
            source: "experience",
            isVerified: false,
          }
        : {
            slot: "morning",
            title: "Farm and knowledge session",
            detail: "The host confirms the exact activity with you.",
            source: "pending",
            isVerified: false,
          };

  const afternoon: ItineraryStop =
    circuitVerified && circuit
      ? {
          slot: "afternoon",
          title: circuit.afternoonPlan,
          detail: null,
          source: "circuit",
          isVerified: true,
        }
      : {
          slot: "afternoon",
          title: "Local meal and community storytelling",
          detail: "Confirmed with the host after the request is accepted.",
          source: "pending",
          isVerified: false,
        };

  const evening: ItineraryStop =
    circuitVerified && circuit
      ? {
          slot: "evening",
          title: circuit.eveningPlan,
          detail: null,
          source: "circuit",
          isVerified: true,
        }
      : nearest
        ? {
            slot: "evening",
            title: nearest.name,
            detail:
              nearest.distanceKm === null
                ? null
                : `${nearest.distanceKm} km from the village`,
            source: "attraction",
            isVerified: false,
          }
        : {
            slot: "evening",
            title: "Nearby attraction",
            detail: "To be confirmed with the host.",
            source: "pending",
            isVerified: false,
          };

  const night: ItineraryStop =
    circuitVerified && circuit && circuit.nightPlan
      ? {
          slot: "night",
          title: circuit.nightPlan,
          detail: null,
          source: "circuit",
          isVerified: true,
        }
      : hasStay
        ? {
            slot: "night",
            title: "Verified stay",
            detail: null,
            source: "stay",
            isVerified: true,
          }
        : {
            slot: "night",
            title: "Stay not selected",
            detail: "Choose a stay to complete the day.",
            source: "pending",
            isVerified: false,
          };

  return [morning, afternoon, evening, night];
}

export function itineraryIsFullyVerified(stops: readonly ItineraryStop[]): boolean {
  return stops.every((stop) => stop.isVerified);
}

export interface PriceableItem {
  priceInr: number | null;
  isPriceVerified: boolean;
  quantity: number;
}

export interface SelectionTotals {
  /** Sum of prices an administrator has actually verified. */
  verifiedTotalInr: number;
  /** Items still awaiting a verified price. */
  unverifiedCount: number;
  /** True when nothing can be quoted yet. */
  quotePending: boolean;
}

/**
 * Adds up only verified prices. Anything unverified is counted, never priced:
 * the platform does not invent a tariff to show a tourist.
 */
export function sumVerifiedPrices(items: readonly PriceableItem[]): SelectionTotals {
  let verifiedTotalInr = 0;
  let unverifiedCount = 0;

  for (const item of items) {
    if (item.isPriceVerified && item.priceInr !== null) {
      verifiedTotalInr += item.priceInr * item.quantity;
    } else {
      unverifiedCount += 1;
    }
  }

  return {
    verifiedTotalInr,
    unverifiedCount,
    quotePending: unverifiedCount > 0 || verifiedTotalInr === 0,
  };
}
