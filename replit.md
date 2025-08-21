# Overview

This is a Kenya Disaster Impact Monitor - a real-time satellite-powered resilience dashboard for drought monitoring and disaster management across Kenyan counties. The application provides comprehensive drought analysis using satellite data from CHIRPS, Sentinel-1/2, and ESA Biomass, with multilingual support (English, Swahili, Kikuyu, Luo). Key features include an interactive map displaying county-level drought conditions, real-time alerts, comprehensive reports management system, voice commands, and data-driven decision support for disaster response teams. The system now focuses on report creation, storage, and viewing rather than AI chat assistance.

## Recent Updates (August 21, 2025)
- ✅ Removed AI assistant chat functionality and replaced with comprehensive Reports Management system
- ✅ Implemented PostgreSQL database with proper schema for reports, counties, alerts, and satellite data
- ✅ Created ReportsManager component for creating, storing, and viewing disaster assessment reports
- ✅ Optimized auto-update service: reduced frequency from 60 seconds to 5 minutes with rate limiting
- ✅ Eliminated all recursive patterns and inefficient polling mechanisms across the codebase
- ✅ Added proper WebSocket reconnection logic with exponential backoff for reliability
- ✅ Improved query caching with staleTime and reduced refetch intervals for better performance
- ✅ Fixed Google Cloud Translate ES module imports to prevent deployment crashes
- ✅ Cleaned up all unnecessary polling intervals and resource-intensive background processes
- ✅ Enhanced database storage with proper validation and error handling for report management

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development
- **UI Library**: Radix UI components with shadcn/ui styling system for accessible, customizable components
- **Styling**: Tailwind CSS with CSS variables for theming and dark mode support
- **State Management**: TanStack Query for server state and caching, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Internationalization**: react-i18next for multi-language support with dynamic translation loading

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with WebSocket support for real-time updates
- **Data Validation**: Zod schemas for request/response validation
- **Storage Pattern**: Repository pattern with in-memory storage (designed for easy database migration)

## Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect for type-safe database operations
- **Schema**: Structured tables for counties, alerts, satellite data, chat messages, and translations
- **Migration**: Drizzle Kit for schema migrations and database management
- **Connection**: Neon Database serverless PostgreSQL with connection pooling

## Real-time Communication
- **WebSockets**: Custom WebSocket server for live alerts, language changes, and chat updates
- **Event Broadcasting**: Real-time notification system for disaster alerts and system updates

## AI Integration
- **OpenAI GPT-4o**: Advanced drought analysis, report generation, and conversational AI assistance
- **Voice Recognition**: Browser Speech Recognition API for voice commands and accessibility
- **Natural Language**: Context-aware chat system with county-specific disaster insights

# External Dependencies

## Satellite Data Services
- **CHIRPS API**: Climate Hazards Group precipitation data for drought monitoring
- **Copernicus Data Space**: European Space Agency's Sentinel-1 SAR and Sentinel-2 optical imagery
- **ESA Biomass Mission**: Vegetation and biomass monitoring data for environmental impact assessment

## Translation Services
- **Google Cloud Translate API**: Real-time text translation for multilingual support
- **Custom Translation Cache**: Local storage of frequently used translations for performance

## Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL for scalable data storage
- **WebSocket Protocol**: Real-time bidirectional communication for live updates

## Development Tools
- **Replit Integration**: Development environment optimization with cartographer and error overlay plugins
- **Vite Development Server**: Hot module replacement and fast development builds
- **ESBuild**: Production bundling for optimized server deployment