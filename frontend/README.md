# MarketPulse AI Frontend

A sophisticated, AI-powered market intelligence platform frontend built with modern web technologies and following the "Synthetic Alchemist" design system.

## Features

### Core Pages
- **Dashboard** (`index.html`) - Main overview with KPIs, charts, and activity feeds
- **Research Lab** (`research.html`) - AI-powered conversational research assistant
- **Analytics** (`analytics.html`) - Comprehensive data visualization and trend analysis
- **Search** (`search.html`) - Advanced article discovery with intelligent filtering

### Design System
- **Volumetric UI** - Glassmorphism effects with intentional asymmetry
- **Dark Theme** - Obsidian and midnight tones with phosphorescent accents
- **Typography** - Inter for editorial content, JetBrains Mono for technical data
- **Color Palette** - Primary indigo/violet, tertiary orange/gold for premium insights
- **Animations** - Smooth tonal transitions and pulse indicators for real-time data

### Technical Features
- **Responsive Design** - Mobile-first approach with adaptive layouts
- **Real-time API Integration** - Connected to FastAPI backend at `localhost:8000`
- **Interactive Charts** - Chart.js for data visualization
- **Smart Search** - Advanced filtering with relevance scoring
- **Export Functionality** - JSON exports for all data views
- **Toast Notifications** - Non-intrusive user feedback system

## API Integration

The frontend connects to the following backend endpoints:

### Core Endpoints
- `GET /health` - Health check
- `POST /ingest` - Fetch and store latest news
- `GET /trends?days=7&limit=10` - Top trending keywords
- `GET /insights` - Sentiment breakdown
- `GET /search?q=query&limit=12&page=1` - Search articles
- `GET /analytics/summary` - Full analytics data
- `POST /research/chat` - Natural language research queries

### Data Flow
1. **Dashboard** loads summary analytics, trends, and insights
2. **Research** sends natural language queries and receives structured reports
3. **Analytics** displays comprehensive charts and activity timelines
4. **Search** performs intelligent article discovery with filtering

## File Structure

```
frontend/
|
|-- index.html              # Main dashboard
|-- research.html           # AI research assistant
|-- analytics.html          # Data analytics dashboard
|-- search.html             # Advanced search interface
|
|-- js/
|   |-- main.js             # Dashboard controller
|   |-- research.js         # Research lab controller
|   |-- analytics.js        # Analytics controller
|   |-- search.js           # Search controller
|
|-- README.md               # This file
```

## Design Principles

### The Synthetic Alchemist Concept
- **Raw Data Refined** - Transforms complex market data into crystalline intelligence
- **Volumetric UI** - Uses glass layers and tonal transitions instead of rigid borders
- **No-Line Rule** - Avoids 1px solid borders, uses tonal transitions for boundaries
- **Glass & Gradient** - Floating elements use glassmorphism with 70% opacity

### Color Philosophy
- **Background** (`#131318`) - The canvas
- **Surface-Container-Low** (`#1B1B20`) - Secondary regions
- **Surface-Container-High** (`#2A2A2F`) - Interactive focal points
- **Primary** (`#C0C1FF`) - High-energy indigo phosphorescence
- **Tertiary** (`#FFB783`) - Orange/gold for premium insights

### Typography Strategy
- **Inter** - Brand, headlines, and body copy (human voice)
- **JetBrains Mono** - IDs, timestamps, and technical data (machine precision)

## Getting Started

### Prerequisites
- Modern web browser with ES6+ support
- Backend API running on `localhost:8000`

### Running the Frontend

1. **Using Python HTTP Server** (Recommended for development):
```bash
cd frontend
python -m http.server 3000
```

2. **Using Node.js** (if available):
```bash
cd frontend
npx serve .
```

3. **Using Live Server** (VS Code extension):
- Install Live Server extension
- Right-click `index.html` and select "Open with Live Server"

### Access the Application
- Open `http://localhost:3000` in your browser
- Navigate between pages using the navigation menu

## Configuration

### API Base URL
The API base URL is configured in each JavaScript controller:
```javascript
this.apiBase = 'http://localhost:8000';
```

To connect to a different backend, update this value in:
- `js/main.js`
- `js/research.js`
- `js/analytics.js`
- `js/search.js`

### Theme Customization
The color scheme is defined in the Tailwind config within each HTML file. Modify the `colors` object to customize the theme.

## Browser Support

- **Chrome/Edge** 90+
- **Firefox** 88+
- **Safari** 14+
- **Mobile Browsers** iOS Safari 14+, Chrome Mobile 90+

## Performance Features

- **Lazy Loading** - Charts and data are loaded on demand
- **Debounced Search** - Search queries are debounced to reduce API calls
- **Virtual Scrolling** - Large result sets use pagination
- **Optimized Animations** - CSS transforms for smooth 60fps animations
- **Minimal Dependencies** - Only essential external libraries loaded

## Development Notes

### Code Style
- Modern ES6+ JavaScript
- Tailwind CSS for styling
- Component-based architecture
- Event-driven programming

### Debug Mode
Enable console logging by setting:
```javascript
window.DEBUG = true;
```

### Error Handling
- Graceful API error handling with user-friendly messages
- Fallback data for failed API calls
- Toast notifications for all user actions

## Future Enhancements

### Planned Features
- **Real-time WebSocket** updates for live data
- **Advanced Chart Types** - Heatmaps, network graphs
- **Export Formats** - PDF, CSV, Excel
- **Dark/Light Theme Toggle**
- **Offline Support** - Service worker implementation
- **Mobile App** - Progressive Web App (PWA)

### Performance Optimizations
- **Code Splitting** - Dynamic imports for pages
- **Image Optimization** - WebP format with fallbacks
- **Caching Strategy** - Service worker for API responses
- **Bundle Optimization** - Tree shaking and minification

## License

This frontend is part of the MarketPulse AI project. See the main project license for details.

## Support

For issues and questions:
1. Check browser console for error messages
2. Verify backend API is running and accessible
3. Ensure all required dependencies are loaded
4. Test with different browsers if needed

---

Built with passion for market intelligence and data visualization.
