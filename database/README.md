# Database Seeders

This directory contains Mongoose seed scripts to populate the Local Service Finder database with demo data:

- `adminSeeder.js`: Creates the default Admin account (`admin@localservicefinder.com`) and a Demo Customer (`customer@demo.com`).
- `categorySeeder.js`: Populates 9 core home service categories (Electricians, Plumbers, Carpenters, AC Technicians, Painters, Cleaning Professionals, Appliance Repair, Mechanics, Pest Control).
- `serviceSeeder.js`: Creates 5 verified demo service providers with GeoJSON coordinates, services, a completed booking, and a customer review.
- `seedAll.js`: Orchestrates all seeders in sequence.

## Usage

From the repository root:

```bash
npm run seed
```

Or from `backend/`:

```bash
npm run seed
```
