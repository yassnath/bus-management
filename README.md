# 🚌 Bus Management System

**Bus Management System** is a modern, internal-first operations and financial control platform built for shuttle and bus cooperatives. Designed for speed, clarity, and accountability, it unifies fleet scheduling, passenger manifests, payment proof verification, expense reporting, and role-based access into one cohesive workspace.

---

## 🎯 Purpose & Vision

Managing a shuttle or bus fleet involves constant coordination between drivers, coordinators, treasurers, passengers, and administrators. Spreadsheets and scattered chat messages lead to missed records, unclear cash flow, and operational blind spots.

**Bus Management System** eliminates that friction by providing a single source of truth for daily departures, seat occupancy, passenger tracking, and real-time income/expense reconciliation—accessible from desktop or mobile without public guest clutter.

---

## ✨ Key Advantages

- **Internal-First Security & Privacy**: Built exclusively for registered users and staff—no anonymous guest access—with clear role boundaries for every team member.
- **Instant Visual Clarity**: High-contrast, responsive UI with interactive analytics, seat occupancy maps, and live cash-flow summaries that work seamlessly across desktop, tablet, and mobile screens.
- **Complete Financial Transparency**: Every payment proof and operational expense (fuel, tolls, maintenance) is documented with image receipts, tracked by approval status, and tied directly to trips and branches.
- **Tailored Role Experience**: Each role sees only what matters to them—from a personalized overview for passengers (`User`) and assigned-fleet metrics for `Driver`, to full operational and financial control for `Admin`, `Bendahara`, and `Koordinator`.
- **Cloud-Ready Architecture**: Includes a ready-to-deploy PostgreSQL schema with Row Level Security (RLS) policies and private storage buckets for Supabase integration.

---

## 🚀 Core Features

### 1. Role-Based Workspace & Access Control
Supports **5 dedicated roles** with tailored navigation and permissions:
- **Admin**: Full access to all operational, financial, role management, and system settings.
- **Koordinator**: Departure monitoring, passenger manifests, fleet & schedule management, and operational reporting.
- **Bendahara**: Income & expense ledger, payment proof review, shift settlement, and financial reports.
- **Driver**: Personalized fleet overview, departure schedules, passenger manifests, and on-the-road expense uploads.
- **User (Passenger)**: Personalized dashboard displaying payment totals, uploaded payment proofs, trip status, and operational expense transparency.

### 2. Interactive Analytics Dashboard
- Real-time KPI cards for total passengers, total income, total expenses, net balance, fleet occupancy, and payment documentation.
- Visual charts for passenger flow per stop, per-bus occupancy progress bars, payment method breakdown, and segment occupancy curves.

### 3. Departure & Seat Occupancy Control
- Live departure schedule board with route stop timelines and terminal details.
- Interactive cabin seat map and list view to monitor boarding, alighting, and seat availability per trip segment.

### 4. Passenger & Manifest Management
- Centralized passenger directory with quick registration, status updates (`Menunggu`, `Sudah Naik`, `Turun`), and privacy-masked phone numbers.
- Printable A4 manifests and CSV export for operational record-keeping.

### 5. Payment Proof & Expense Documentation
- Drag-and-drop image upload with automatic client-side compression for transfer receipts, QRIS slips, and fuel/toll/maintenance invoices.
- Searchable visual archive with full-size receipt inspection.

### 6. Admin Income & Expense Ledger
- Filterable cash-flow table combining income entries and staff-submitted expenses.
- One-click **Approve** / **Reject** workflow for pending expense receipts, manual transaction recording, and CSV export.

### 7. Fleet, Schedule & Shift Settlement
- Manage bus fleet configurations (3-column or 4-column layouts), routes, drivers, and fares per branch.
- Shift reconciliation and printable settlement slips comparing expected cash, digital payments, and actual deposits.
