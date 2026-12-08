import { storeBaseUrl } from "@lib/runtime-env"

export const getBaseURL = () => {
  return storeBaseUrl() || "https://localhost:8000"
}
