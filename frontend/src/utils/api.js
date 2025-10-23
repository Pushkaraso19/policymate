const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

export const api = {
  async getPolicies(filters = {}) {
    const params = new URLSearchParams(filters)
    const response = await fetch(`${API_URL}/api/policies?${params}`)
    if (!response.ok) throw new Error("Failed to fetch policies")
    return response.json()
  },

  async createUserProfile(profileData) {
    const response = await fetch(`${API_URL}/api/users/profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileData),
    })
    if (!response.ok) throw new Error("Failed to create profile")
    return response.json()
  },

  async getRecommendations(userId) {
    const response = await fetch(`${API_URL}/api/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId }),
    })
    if (!response.ok) throw new Error("Failed to get recommendations")
    return response.json()
  },

  async nlpQuery(query) {
    const response = await fetch(`${API_URL}/api/nlp/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    })
    if (!response.ok) throw new Error("Failed to process query")
    return response.json()
  },

  async comparePolicies(policyIds) {
    const response = await fetch(`${API_URL}/api/compare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policy_ids: policyIds }),
    })
    if (!response.ok) throw new Error("Failed to compare policies")
    return response.json()
  },

  async exportPDF(userId) {
    const response = await fetch(`${API_URL}/api/export/pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId }),
    })
    if (!response.ok) throw new Error("Failed to export PDF")
    return response.blob()
  },
}
