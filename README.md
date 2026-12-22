# NextJS Starter - Better Auth + Drizzle ORM

A production-ready Next.js 16 starter template with Better Auth v1.7+ and Drizzle ORM v0.45+ integration for building secure, scalable web applications with enterprise-grade features.

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/doavers/nextjs-starter-better-drizzle
cd nextjs-starter-better-drizzle

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Update .env with your configuration

# Generate and run database migrations
npm run db:generate
npm run db:migrate

# Start development server
npm run dev
```

Visit `http://localhost:3000` to see your application running.

## 📋 Features

### ✅ Authentication & Security
- **Better Auth v1.7+** with JWT (RS256 JWKS), bearer tokens and session management
- Social authentication (Google OAuth)
- Email verification & password reset (Resend)
- Two-factor authentication (TOTP, opt-in via `MFA_ENABLED`)
- LDAP sign-in support (opt-in via `USE_LDAP`, `ldapts`) with rate limiting
- Role-based access control (SUPERADMIN, ADMIN, USER)
- Multi-tenant organization support with invitations
- Audit logging (auth events, admin actions)
- Trusted IP header resolution (`cf-connecting-ip`, `x-forwarded-for`)

### ✅ Data Management
- **Drizzle ORM v0.45+** with PostgreSQL (`pg` pool, SSL in production)
- Advanced data tables with sorting, filtering, pagination
- Export to CSV, JSON, Excel formats
- Real-time search with debounced input
- Column visibility controls
- Faceted and date filtering

### ✅ User Interface
- **Next.js 16** with App Router and React 19
- **Tailwind CSS 4** with multiple theme presets (default, brutalist, soft-pop, tangerine, glass)
- **Radix UI** component primitives
- Dark/light theme via `next-themes`
- Responsive design (mobile-first)
- Internationalization via `next-intl` (English, Indonesian, cookie-based locale)
- `next/font` Inter self-hosted (no external font requests)
- SEO: metadata, `robots.txt`, `sitemap.xml`, Open Graph images

### ✅ Advanced Features
- Kanban board with drag-and-drop (`@dnd-kit`)
- Marketing landing page (hero, services, portfolio, pricing, blog, FAQ, testimonials, contact)
- Docs section (Markdown rendering)
- Email template system with React Email components
- File upload handling with dropzone
- CAPTCHA integration (Google reCAPTCHA)
- OpenTelemetry instrumentation (opt-in via `NEXT_OTEL_ENABLED=1`)
- Vercel Analytics + Speed Insights
- Loading states and skeletons

### ✅ Development Tools
- TypeScript 5.9 with strict type checking
- ESLint 9 with Next.js configuration
- Prettier with Tailwind plugin
- Husky pre-commit hooks + lint-staged
- Commitlint with conventional commits
- Hot reload with Turbopack

## 🏗️ Architecture

### Frontend Stack
- **Framework**: Next.js 16.5 (App Router)
- **UI Library**: React 19.3
- **Language**: TypeScript 5.9
- **Styling**: Tailwind CSS 4.3
- **Components**: Radix UI primitives
- **Icons**: Lucide React
- **Animations**: Framer Motion 15
- **Forms**: React Hook Form + Zod 4 validation
- **State**: Zustand 5 + TanStack Query 5
- **Tables**: TanStack Table 9
- **Charts**: Recharts 3

### Backend Stack
- **Runtime**: Node.js 18+
- **Database**: PostgreSQL (`pg` 8)
- **ORM**: Drizzle ORM 0.45
- **Authentication**: Better Auth 1.7
- **Email**: Resend 6 with React Email
- **File Upload**: React Dropzone
- **Validation**: Zod 4 schemas
- **Logging**: Winston 3
- **Observability**: OpenTelemetry SDK Node 0.302 (OTLP HTTP exporter)

### Database Schema
- **Users**: Authentication, roles, ban system
- **Organizations**: Multi-tenant support
- **Members**: Organization-user relationships
- **Sessions**: Session management
- **Invitations**: Team invitation system
- **Accounts**: OAuth provider linking
- **Verifications**: Email/password reset tokens
- **Audit Logs**: Auth and admin action trail
- **Notifications**: In-app user notifications

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (main)/            # Public marketing pages
│   ├── (auth)/            # Authentication pages
│   ├── (dashboard)/       # Protected dashboard
│   ├── (protected)/       # User profile area
│   ├── (external)/        # External pages (404, invitation, etc.)
│   ├── api/               # Route handlers (auth, v1 REST, health)
│   ├── robots.ts          # robots.txt generation
│   └── sitemap.ts         # sitemap.xml generation
├── components/            # Reusable UI components
│   ├── auth/              # Authentication components
│   ├── dashboard/         # Dashboard-specific components
│   ├── main/              # Marketing page sections
│   └── common/            # Shared components
├── features/              # Feature-based modules
│   ├── audit-log/         # Audit log viewer
│   ├── kanban/            # Kanban board functionality
│   ├── organizations/     # Organization management
│   └── users/             # User management
├── lib/                   # Utility libraries (auth, mail, ldap, audit)
├── actions/               # Server actions
├── hooks/                 # Custom React hooks
├── config/                # Configuration files
├── db/                    # Database schema and connection
├── i18n/                  # Internationalization
├── server/                # Server-side services
├── stores/                # Zustand stores
├── styles/                # Global styles and theme presets
└── types/                 # TypeScript types
```

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"

# App
NEXT_PUBLIC_APP_NAME="Doavers"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_SITE_TITLE="Doavers - Build, deploy, and scale modern web applications"
NEXT_PUBLIC_SITE_DESCRIPTION="We create digital experiences for brands and companies by using technology."

# Authentication (Better Auth)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Optional: LDAP sign-in
USE_LDAP="false"
LDAP_URL="ldap://ldap.example.com:389"
LDAP_DOMAIN="example.com"
LDAP_BASE_DN="dc=example,dc=com"
LDAP_BIND_DN="cn=readonly,dc=example,dc=com"
LDAP_BIND_PASSWORD="secret"

# Optional: MFA (TOTP)
MFA_ENABLED="false"

# Email (Resend)
RESEND_API_KEY="your-resend-api-key"
EMAIL_FROM="noreply@yourdomain.com"
EMAIL_FROM_NAME="Your App"
EMAIL_SENDER_NAME="Your App"
EMAIL_SENDER_ADDRESS="noreply@yourdomain.com"
EMAIL_SUPPORT="support@yourdomain.com"

# reCAPTCHA (optional)
NEXT_PUBLIC_RECAPTCHA_SITE_KEY="your-recaptcha-site-key"
RECAPTCHA_SECRET_KEY="your-recaptcha-secret-key"

# Analytics (optional)
NEXT_PUBLIC_GA_TRACKING_ID="G-XXXXXXXXXX"
NEXT_PUBLIC_GOOGLE_ADSENSE_ID=""

# Observability (optional)
NEXT_OTEL_ENABLED="1"
OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:4318"

# Proxy / IP trust (optional)
TRUSTED_IP_HEADERS="cf-connecting-ip,x-forwarded-for"

# Backend integration (optional)
BACKEND_URL=""
BACKEND_AUTH_USER=""
BACKEND_AUTH_PASSWORD=""
INTERNAL_API_KEY=""
```

## 📚 Documentation

- **[📋 Product Requirements](./docs/architecture/PRD.md)** - Complete feature specifications and requirements
- **[🏗️ System Architecture](./docs/architecture/system-architecture.md)** - Technical architecture and design patterns
- **[🚀 Development Setup](./docs/development/development-setup.md)** - Detailed development environment setup
- **[🔌 API Documentation](./docs/api/api-documentation.md)** - RESTful API endpoints and schemas
- **[🗄️ Database Schema](./docs/database/schema-documentation.md)** - Database design and relationships
- **[🔄 User Flows](./docs/user-flows/application-flows.md)** - Application flow and user journey documentation
- **[🔐 LDAP Setup](./docs/development/ldap.md)** - LDAP authentication configuration
- **[📜 Audit Log](./docs/development/audit-log.md)** - Audit logging system
- **[🧩 CAPTCHA Setup](./docs/development/captcha-setup.md)** - Google reCAPTCHA setup
- **[🚢 Deployment Guide](./docs/deployment/deployment-guide.md)** - Deployment instructions

## 🛠️ Available Scripts

### Development
```bash
npm run dev          # Start development server with Turbopack
npm run build        # Build for production (standalone output)
npm run start        # Start production server
```

### Code Quality
```bash
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
npm run lint:strict  # ESLint with zero warnings allowed
npm run format       # Format code with Prettier
npm run format:check # Check formatting
```

### Database
```bash
npm run db:generate  # Generate Drizzle migrations
npm run db:migrate   # Run migrations
```

### Utilities
```bash
npm run generate:presets   # Regenerate theme presets
npm run check:ldap-auth    # Verify LDAP authentication
npm run check:audit        # Verify audit logging
npm run ldap:backup        # Backup LDAP data
```

## 🚀 Deployment

This template is optimized for deployment on:

- **Vercel** (Recommended) - Zero-configuration deployment
- **Docker** - Multi-stage Dockerfile included (`output: "standalone"`)
- **Self-hosted** - Compatible with Node.js 18+

See the [Deployment Guide](./docs/deployment/deployment-guide.md) for detailed instructions.

## 🎯 Use Cases

This starter template is perfect for:

- **SaaS Applications** - Multi-tenant, subscription-based software
- **Enterprise Tools** - Internal dashboards and admin panels
- **Marketplaces** - Multi-vendor platforms
- **Educational Platforms** - Learning management systems
- **Collaboration Tools** - Project management and team apps
- **Content Management** - Blogging and CMS platforms

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests to the `main` branch.

## 📄 License

This project is licensed under the MIT License.

## 🔗 Links

- [GitHub Repository](https://github.com/doavers/nextjs-starter-better-drizzle)
- [Documentation](./docs/README.md)
- [Issues](https://github.com/doavers/nextjs-starter-better-drizzle/issues)
- [Discussions](https://github.com/doavers/nextjs-starter-better-drizzle/discussions)

---

**Version**: 0.1.1
**Last Updated**: December 22, 2026
**Next.js**: 16.5.0 | **React**: 19.3.1 | **TypeScript**: 5.9.3 | **Tailwind CSS**: 4.3.5 | **Better Auth**: 1.7.29 | **Drizzle ORM**: 0.45.4
