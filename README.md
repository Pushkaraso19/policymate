# PolicyMate: AI-Powered Insurance Recommendation Engine

PolicyMate is a state-of-the-art insurance advisory platform that combines a database-driven recommendation engine with Large Language Models (LLMs) to provide personalized insurance advice.

## 🚀 Key Features

- **Dynamic Form System**: Forms adapt automatically based on the insurance category (Health, Life, Vehicle, etc.) using backend-driven schemas.
- **AI Intent Extraction**: Uses Google Gemini to understand complex user requirements from free-text input.
- **Weighted Scoring Algorithm**: Ranks policies based on affordability, coverage adequacy, and provider reliability.
- **Personalized Explanations**: Generates unique "Why this policy?" reasons for every recommendation using AI.
- **Interactive Chatbot**: Context-aware advisor that helps compare policies and answer specific coverage questions.

## 🏗️ Project Architecture

### Backend (FastAPI)
- **Engine**: Weighted scoring logic with dynamic bias adjustment.
- **NLP**: Hybrid system using Gemini Flash for semantic extraction and Regex/Keywords for fallback.
- **DB**: PostgreSQL with SQLAlchemy ORM.

### Frontend (React + Vite)
- **UI**: Modern, premium design using Radix UI and Tailwind CSS.
- **Flow**: A 3-step intuitive process (Category → Details → Specific Needs).

## 🛠️ Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+
- PostgreSQL
- Gemini API Key

### Backend Setup
1. Navigate to the `backend` folder.
2. Create a virtual environment: `python -m venv venv`.
3. Activate it: `venv\Scripts\activate`.
4. Install dependencies: `pip install -r requirements.txt`.
5. Create a `.env` file with your credentials:
   ```env
   DATABASE_URL=postgresql://user:pass@localhost:5432/policymate
   GEMINI_API_KEY=your_key_here
   ```
6. Run the server: `uvicorn app.main:app --reload`.

### Frontend Setup
1. Navigate to the `frontend` folder.
2. Install dependencies: `npm install`.
3. Run the development server: `npm run dev`.

## 📁 Directory Structure
- `backend/`: FastAPI application, models, and recommendation logic.
- `frontend/`: React application, styling, and UI components.
- `system_documentation.md`: High-level technical overview.
- `detailed_system_architecture.md`: In-depth code logic guide.

## 📜 License
This project is licensed under the MIT License.
