"use client"

import { useState } from "react"
import { SearchIcon, Loader } from "lucide-react"
import PolicyCard from "../components/PolicyCard"
import "../styles/Search.css"

function Search() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)

    // Simulate API call
    setTimeout(() => {
      setResults([
        {
          id: 1,
          policyName: "Optima Restore",
          company: "HDFC ERGO",
          type: "health",
          coverage: 500000,
          premium: 12000,
          csr: 96.5,
          features: ["No Claim Bonus", "Restore Benefit", "Unlimited E-Consultation"],
          score: 92,
        },
        {
          id: 2,
          policyName: "Star Comprehensive",
          company: "Star Health",
          type: "health",
          coverage: 1000000,
          premium: 18500,
          csr: 89.3,
          features: ["Cashless Treatment", "Pre & Post Hospitalization", "Day Care Procedures"],
          score: 88,
        },
      ])
      setLoading(false)
    }, 1500)
  }

  return (
    <div className="search-page">
      <div className="container">
        <div className="search-header">
          <h1 className="page-title">Search Insurance Policies</h1>
          <p className="page-description">Use natural language to find the perfect insurance policy</p>
        </div>

        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrapper">
            <SearchIcon className="search-icon" size={20} />
            <input
              type="text"
              className="search-input"
              placeholder="e.g., Best health insurance for family under ₹20,000"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader className="spinner" size={20} /> : "Search"}
          </button>
        </form>

        {loading && (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Searching policies...</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="search-results">
            <div className="results-header">
              <h2>Found {results.length} policies</h2>
            </div>
            <div className="results-grid">
              {results.map((policy) => (
                <PolicyCard key={policy.id} policy={policy} />
              ))}
            </div>
          </div>
        )}

        {!loading && results.length === 0 && query && (
          <div className="empty-state">
            <SearchIcon size={48} />
            <h3>No results found</h3>
            <p>Try adjusting your search query</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Search
