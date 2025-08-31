# Production Trace Hub

A comprehensive production tracking system for manufacturing companies with role-based access control.

## Features

- **SMT Stage**: Record production quantities and send to MI or Dispatch
- **MI Stage**: Confirm received quantities and manage dispatch workflow
- **Dispatch Stage**: Process final quantities and complete production tracking
- **Raw Material Management**: Issue raw materials to SMT and MI stages
- **Admin Dashboard**: Comprehensive reports and analytics
- **Role-based Access**: Secure access control for different user types

## User Credentials

### Admin User
- **Email**: admin@company.com
- **Password**: admin123
- **Access**: Full system access, all reports and analytics

### SMT Supervisor
- **Email**: smt@company.com
- **Password**: smt123
- **Access**: SMT production entry, raw material receipts

### MI Supervisor
- **Email**: mi@company.com
- **Password**: mi123
- **Access**: MI confirmation, dispatch management, raw material receipts

### Dispatch Supervisor
- **Email**: dispatch@company.com
- **Password**: dispatch123
- **Access**: Final processing, admin reports

### Raw Material Manager
- **Email**: raw@company.com
- **Password**: 123456
- **Access**: Raw material issuance to SMT and MI stages

## Deployment to Netlify

### Prerequisites
- Netlify account
- GitHub repository with the code

### Steps

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Production ready"
   git push origin main
   ```

2. **Deploy to Netlify**
   - Go to [Netlify](https://netlify.com)
   - Click "New site from Git"
   - Connect your GitHub repository
   - Select the repository
   - Build settings:
     - Build command: `npm run build`
     - Publish directory: `dist`
   - Click "Deploy site"

3. **Environment Variables** (if needed)
   - Go to Site settings > Environment variables
   - Add any required environment variables

4. **Custom Domain** (optional)
   - Go to Domain settings
   - Add your custom domain

## Local Development

### Prerequisites
- Node.js 18+
- npm or yarn

### Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Database Setup

The application uses Supabase as the backend. Ensure the following tables exist:

- `profiles` - User profiles and roles
- `smt_entries` - SMT production entries
- `mi_entries` - MI confirmation entries
- `dispatch_entries` - Dispatch processing entries
- `raw_material_receipts` - Raw material receipts from SMT/MI
- `raw_material_issuances` - Raw material issuances to SMT/MI

## Security

- Role-based access control
- Row Level Security (RLS) policies
- Secure authentication via Supabase Auth
- No signup functionality (admin-controlled user creation)

## Support

For technical support or questions, contact the development team.

---

**Production Trace Hub** - Streamlining manufacturing operations with real-time tracking and analytics.
