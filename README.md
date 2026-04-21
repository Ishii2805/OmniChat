# Omnicopilot

A comprehensive AI-powered platform combining multiple integrations (Discord, Google Docs, Microsoft Teams, Zoom) with advanced chat capabilities, RAG (Retrieval-Augmented Generation), and MCP (Model Context Protocol) servers.

## 🚀 Features

- **Multi-Platform Integration**: Discord, Google Docs, Microsoft Teams, and Zoom support
- **AI Chat Interface**: Advanced conversational AI with tool calling capabilities
- **RAG System**: Retrieval-Augmented Generation for context-aware responses
- **MCP Servers**: Model Context Protocol implementations for extensibility
- **Real-time Communication**: WebSocket support for live chat and updates
- **Authentication**: NextAuth integration for secure user authentication
- **Database**: Prisma ORM with encryption support

## 📁 Project Structure

```
Omnicopilot/
├── apps/
│   ├── server/          # Node.js backend server
│   │   └── src/
│   │       ├── index.ts
│   │       ├── lib/     # Core libraries (AI, RAG, token refresh)
│   │       └── routes/  # API routes (chat, files, integrations)
│   └── web/             # Next.js frontend application
│       └── src/
│           ├── app/     # App routes and pages
│           ├── components/  # React components
│           ├── lib/     # Utilities and helpers
│           └── styles/  # Global styles
├── packages/            # Shared packages
│   ├── db/              # Prisma database client
│   ├── mcp-discord/     # Discord MCP server
│   ├── mcp-gdocs/       # Google Docs MCP server
│   ├── mcp-host/        # MCP host implementation
│   ├── mcp-teams/       # Microsoft Teams MCP server
│   ├── mcp-zoom/        # Zoom MCP server
│   └── types/           # Shared TypeScript types
├── package.json         # Root package configuration
├── tsconfig.base.json   # Base TypeScript configuration
└── turbo.json          # Turbo monorepo configuration
```

## 🛠️ Tech Stack

- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: Prisma ORM, SQLite
- **Authentication**: NextAuth.js
- **Build Tool**: Turbo (monorepo)
- **Package Manager**: npm

## 📋 Prerequisites

- Node.js 18+ 
- npm 9+
- Git

## 🚀 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Copy `.env.example` to `.env.local` and configure your settings:

```bash
cp .env.example .env.local
```

### 3. Initialize Database

```bash
cd packages/db
npm run db:migrate
```

### 4. Start Development Servers

From the root directory:

```bash
npm run dev
```

This starts:
- Web app on `http://localhost:3000`
- Backend server on `http://localhost:3001` (or configured port)

## 📦 Available Scripts

### Root Level
- `npm run dev` - Start all development servers
- `npm run build` - Build all applications
- `npm run lint` - Run linting across monorepo

### Apps/Server
- `npm run dev` - Start development server
- `npm run build` - Build TypeScript files
- `npm start` - Run production server

### Apps/Web
- `npm run dev` - Start Next.js development server
- `npm run build` - Build for production
- `npm start` - Run production server

### Packages/DB
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate Prisma client

## 🔧 Configuration

### Environment Variables

Key environment variables (see `.env.example` for full list):

- `DATABASE_URL` - Database connection string
- `NEXTAUTH_URL` - NextAuth callback URL
- `NEXTAUTH_SECRET` - NextAuth secret key
- `DISCORD_TOKEN` - Discord bot token
- `ZOOM_API_KEY` - Zoom API credentials
- `GROQ_API_KEY` - Groq AI API key

## 🗂️ Key Modules

### Backend Libraries
- **ai.ts** - AI/LLM integration and tool calling
- **rag.ts** - Retrieval-Augmented Generation implementation
- **tokenRefresh.ts** - Token management for integrations

### Frontend Components
- **ChatLayout** - Main chat interface layout
- **ChatPanel** - Message display and input
- **CommandPalette** - Quick action access
- **IntegrationCard** - Integration management
- **ToolCallIndicator** - AI tool usage indicator

### MCP Servers
- Discord integration for chat operations
- Google Docs for document access
- Microsoft Teams integration
- Zoom for meeting management

## 🧪 Testing

Run test files:

```bash
npx ts-node test_tools.ts
npx ts-node test_zoom_call.ts
npx ts-node test_discord.ts
```

## 🐳 Docker

Deploy using Docker Compose:

```bash
docker-compose up -d
```

## 📚 API Documentation

### Chat Endpoint
- `POST /api/chat` - Send a message and get AI response

### Files Endpoint
- `POST /api/files` - Upload files
- `GET /api/files` - List files

### Integrations Endpoint
- `GET /api/integrations` - List connected integrations
- `POST /api/integrations/:id` - Configure integration

## 🤝 Contributing

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

Mankirat Kaur

## 🔗 Links

- [GitHub Repository](https://github.com/mankiratkaur1/Omnichat)
- [Discord Documentation](https://discord.com/developers/docs)
- [Zoom API Documentation](https://developers.zoom.us/docs)
- [Google Docs API](https://developers.google.com/docs/api)

## 🆘 Support

For issues and questions, please create an issue on the GitHub repository.
