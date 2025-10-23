# PolicyMate Frontend - React + Vite

A beautiful, minimalist insurance policy advisor frontend built with React, Vite, and vanilla CSS.

## Features

- 🎨 **Dark/Light Theme** - Seamless theme switching with default dark mode
- 🎯 **Minimalist Design** - Clean, aesthetic, and sleek interface
- 📱 **Fully Responsive** - Works perfectly on all devices
- ⚡ **Fast Performance** - Built with Vite for lightning-fast development
- 🎭 **Smooth Animations** - Polished transitions and interactions
- ♿ **Accessible** - WCAG compliant with proper ARIA labels

## Tech Stack

- **React 18** - Modern React with hooks
- **Vite** - Next generation frontend tooling
- **React Router** - Client-side routing
- **Lucide React** - Beautiful icon library
- **Vanilla CSS** - Custom CSS with CSS variables for theming

## Getting Started

### Installation

\`\`\`bash
cd frontend-react
npm install
\`\`\`

### Development

\`\`\`bash
npm run dev
\`\`\`

The app will be available at `http://localhost:3000`

### Build

\`\`\`bash
npm run build
\`\`\`

### Preview Production Build

\`\`\`bash
npm run preview
\`\`\`

## Project Structure

\`\`\`
frontend-react/
├── src/
│   ├── components/       # Reusable components
│   │   ├── Header.jsx
│   │   ├── Footer.jsx
│   │   └── PolicyCard.jsx
│   ├── pages/           # Page components
│   │   ├── Home.jsx
│   │   ├── Profile.jsx
│   │   ├── Search.jsx
│   │   ├── Recommendations.jsx
│   │   └── Compare.jsx
│   ├── context/         # React context
│   │   └── ThemeContext.jsx
│   ├── styles/          # CSS files
│   │   ├── index.css
│   │   ├── Header.css
│   │   ├── Footer.css
│   │   └── ...
│   ├── utils/           # Utility functions
│   │   └── api.js
│   ├── App.jsx          # Main app component
│   └── main.jsx         # Entry point
├── index.html
├── vite.config.js
└── package.json
\`\`\`

## Environment Variables

Create a `.env` file in the `frontend-react` directory:

\`\`\`env
VITE_API_URL=http://localhost:8000
\`\`\`

## Theme Customization

The theme is controlled by CSS variables in `src/styles/index.css`. You can customize colors, shadows, and other design tokens for both dark and light themes.

## Pages

- **Home** - Landing page with hero section and features
- **Profile** - User profile form for personalized recommendations
- **Search** - Natural language policy search
- **Recommendations** - AI-powered policy recommendations
- **Compare** - Side-by-side policy comparison

## API Integration

The frontend connects to the FastAPI backend. Update the `VITE_API_URL` environment variable to point to your backend server.

## License

MIT
