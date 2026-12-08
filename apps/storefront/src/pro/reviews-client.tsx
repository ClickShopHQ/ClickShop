"use client"

/** Review stars on search / listing hits. `useHitRatings` loads them once per page of hits. */
export type HitRatings = unknown

export const useHitRatings = (_productIds: string[]): HitRatings | null => null

export function HitRating(_props: { productId: string; data: HitRatings | null }): React.ReactNode {
  return null
}
