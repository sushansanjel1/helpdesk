# HelpDesk – Support Ticket Management System

A modern, role-based support ticket management system built with **Vue 3, TypeScript, and Supabase**. HelpDesk streamlines customer support workflows by allowing customers to submit support tickets, support staff to manage assigned tickets, and managers to oversee ticket operations through a centralized dashboard.

## Live Demo

**[View HelpDesk](https://helpdesk-guts24.vercel.app)**

## Screenshots

### Dashboard

![HelpDesk Dashboard](docs/screenshots/dashboard.png)

### Kanban Board

![Kanban Board](docs/screenshots/kanban-board.png)

### Create Ticket Dialog

![Create Ticket Dialog](docs/screenshots/create-ticket-dialog.png)

### Ticket Management

![Ticket Management](docs/screenshots/ticket-management.png)

## Features

- **Authentication:** Secure user authentication powered by Supabase Auth.
- **Role-Based Access Control:** Three distinct roles with separate permissions: Customer, Admin (CSR), and Manager.
- **Ticket Management:** Create, view, update, assign, and manage support tickets.
- **Kanban Board:** Visualize tickets across different workflow stages with drag-and-drop status updates and temporary card reordering.
- **Advanced Filtering:** Search tickets and filter by status and priority.
- **Server-Side Pagination:** Efficient ticket retrieval with server-side filtering and pagination.
- **Ticket Details:** Detailed ticket views with descriptions, priorities, categories, attachments, and assignment information.
- **Ticket Attachments:** Upload and manage ticket attachments using Supabase Storage.
- **Ticket Trash:** Soft-delete and restore tickets with manager-only access.
- **Dashboard:** Overview of ticket statuses and support activity.
- **Responsive Interface:** A clean interface designed for different screen sizes.
- **Loading and Error States:** User feedback for asynchronous operations and authentication workflows.

## User Roles & Permissions

HelpDesk implements three roles with distinct access levels:

| Role            | Permissions                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| **Customer**    | Create tickets and view their own submitted tickets.                                                  |
| **Admin (CSR)** | View and manage tickets assigned to them, including updating ticket details and status.               |
| **Manager**     | View all tickets, assign and reassign tickets, manage ticket operations, and access the ticket trash. |

Access control is enforced through Supabase Row Level Security (RLS) and backend authorization logic.

## Technology Stack

### Frontend

- [Vue 3](https://vuejs.org/) – Composition API and `<script setup>`.
- [TypeScript](https://www.typescriptlang.org/) – Static type checking.
- [Vite](https://vite.dev/) – Development server and build tooling.
- [Vue Router](https://router.vuejs.org/) – Client-side routing.
- [Pinia](https://pinia.vuejs.org/) – State management.
- [Tailwind CSS](https://tailwindcss.com/) – Utility-first styling.
- [shadcn-vue](https://www.shadcn-vue.com/) – UI components.
- [Lucide](https://lucide.dev/) – Icons.
- [VueUse](https://vueuse.org/) – Composition utilities.

### Backend & Database

- [Supabase](https://supabase.com/) – Backend-as-a-Service.
- PostgreSQL – Relational database.
- Supabase Auth – Authentication.
- Supabase Row Level Security (RLS) – Database-level access control.
- Supabase Storage – File and attachment management.
- Supabase RPC – Database operations and business logic.
- Supabase Edge Functions – Server-side functionality.

### Additional Libraries & Tools

- [Vue Draggable Plus](https://github.com/Alfred-Skyblue/vue-draggable-plus) – Drag-and-drop functionality.
- [Tiptap](https://tiptap.dev/) – Rich-text editing.
- [Vuelidate](https://vuelidate-next.netlify.app/) – Form validation.
- [Chart.js](https://www.chartjs.org/) – Dashboard charts.
- [Vue Sonner](https://vue-sonner.vercel.app/) – Toast notifications.
- [Vitest](https://vitest.dev/) – Unit testing.
- [Vue Test Utils](https://test-utils.vuejs.org/) – Component testing.
- [ESLint](https://eslint.org/) – Code linting.
- [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) – Fast linting.
- [Prettier](https://prettier.io/) – Code formatting.
- [Git & GitHub](https://github.com/) – Version control and collaboration.
- [Vercel](https://vercel.com/) – Deployment.

## Getting Started

Follow these instructions to run HelpDesk locally.

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) – Version 22.18.0 or later within the 22.x series, or 24.12.0 or later.
- npm.
- Git.
- A Supabase project.

### 1. Clone the Repository

```bash
git clone https://github.com/sushansanjel1/helpdesk.git
```

Navigate into the project directory:

```bash
cd helpdesk
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory and configure your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholder values with the corresponding credentials from your Supabase project.

**Note:** Never commit your `.env` file or expose your Supabase secret/service-role key in frontend code.

### 4. Start the Development Server

```bash
npm run dev
```

The application will be available at the local URL provided by Vite, typically:

```text
http://localhost:5173
```

## Available Scripts

| Command             | Description                                                 |
| ------------------- | ----------------------------------------------------------- |
| `npm install`       | Install project dependencies.                               |
| `npm run dev`       | Start the development server with hot reload.               |
| `npm run build`     | Run TypeScript checks and build the production application. |
| `npm run preview`   | Preview the production build locally.                       |
| `npm run test:unit` | Run unit tests using Vitest.                                |
| `npm run lint`      | Run Oxlint and ESLint with automatic fixes.                 |
| `npm run format`    | Format source files using Prettier.                         |

## Project Architecture

HelpDesk follows a modular frontend architecture that separates application concerns:

| Directory     | Responsibility                                    |
| ------------- | ------------------------------------------------- |
| `assets/`     | Application assets and global styling.            |
| `components/` | Reusable UI components organized by feature.      |
| `composable/` | Reusable Composition API logic.                   |
| `constants/`  | Shared application constants.                     |
| `layouts/`    | Application layout components.                    |
| `lib/`        | Supabase client and shared library utilities.     |
| `router/`     | Application routes and navigation guards.         |
| `services/`   | Supabase queries and backend communication.       |
| `stores/`     | Centralized state management using Pinia.         |
| `types/`      | TypeScript interfaces and application data types. |
| `utils/`      | Shared utility functions and helpers.             |
| `views/`      | Page-level components and application screens.    |

## Security & Access Control

Security is an important part of HelpDesk's architecture.

- Supabase Row Level Security (RLS) policies restrict access to ticket data.
- Role-based authorization controls application functionality.
- Database operations use protected RPC functions where appropriate.
- Managers have elevated ticket-management permissions.
- Customers can only access their own tickets.
- Admins can manage tickets assigned to them.

## Deployment

The application is deployed using [Vercel](https://vercel.com/).

Production environment variables must be configured in the Vercel project settings before deployment.

## Future Improvements

Potential enhancements include:

- Persistent Kanban card ordering.
- Real-time notifications.
- Expanded automated test coverage.
- Expanded reporting and analytics.

---

**HelpDesk** – Simplifying support ticket management through organized workflows and role-based collaboration.
