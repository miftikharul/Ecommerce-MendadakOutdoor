import { API_URL } from "@/lib/api";

export async function fetchApi(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, options);
  return res;
}
