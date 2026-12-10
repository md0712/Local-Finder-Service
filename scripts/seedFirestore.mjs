/**
 * Firestore & Firebase Auth Seeder for Local Finder Service (localfinderservice)
 *
 * Prerequisites:
 *   1. Download a Service Account key JSON from Firebase Console:
 *      Project Settings -> Service accounts -> Generate new private key
 *      Save it as `serviceAccountKey.json` in the repo root (do NOT commit it).
 *   2. Run from repo root:
 *      npx -y -p firebase-admin node scripts/seedFirestore.mjs
 *
 * Or pass a custom path via GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.resolve('serviceAccountKey.json');

if (fs.existsSync(keyPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  initializeApp({ credential: cert(serviceAccount), projectId: 'localfinderservice' });
} else {
  console.log('No serviceAccountKey.json found; trying Application Default Credentials...');
  initializeApp({ credential: applicationDefault(), projectId: 'localfinderservice' });
}

const auth = getAuth();
const db = getFirestore();

const CATEGORIES = [
  {
    id: 'cat-electricians',
    name: 'Electricians',
    slug: 'electricians',
    icon: 'Zap',
    description: 'Wiring, switchboard repair, ceiling fan & inverter installation.',
  },
  {
    id: 'cat-plumbers',
    name: 'Plumbers',
    slug: 'plumbers',
    icon: 'Droplets',
    description: 'Leak repair, pipe fitting, bathroom fixtures & tank cleaning.',
  },
  {
    id: 'cat-ac-technicians',
    name: 'AC Technicians',
    slug: 'ac-technicians',
    icon: 'Wind',
    description: 'AC servicing, gas refilling, split & window AC installation.',
  },
  {
    id: 'cat-carpenters',
    name: 'Carpenters',
    slug: 'carpenters',
    icon: 'Hammer',
    description: 'Furniture repair, modular wardrobe hinges, door & lock fitting.',
  },
  {
    id: 'cat-painters',
    name: 'Painters',
    slug: 'painters',
    icon: 'Paintbrush',
    description: 'Interior & exterior wall painting, waterproofing & texture finish.',
  },
  {
    id: 'cat-cleaning',
    name: 'Cleaning Professionals',
    slug: 'cleaning-professionals',
    icon: 'Sparkles',
    description: 'Deep home cleaning, kitchen & bathroom sanitization, sofa shampooing.',
  },
  {
    id: 'cat-appliance-repair',
    name: 'Appliance Repair',
    slug: 'appliance-repair',
    icon: 'Wrench',
    description: 'Washing machine, refrigerator, microwave & RO purifier repair.',
  },
  {
    id: 'cat-mechanics',
    name: 'Mechanics',
    slug: 'mechanics',
    icon: 'Car',
    description: 'On-site bike & car inspection, battery jump-start & brake service.',
  },
  {
    id: 'cat-pest-control',
    name: 'Pest Control',
    slug: 'pest-control',
    icon: 'Bug',
    description: 'Cockroach, termite, mosquito & rodent control treatments.',
  },
];

const PROVIDERS = [
  {
    id: 'prov-voltcare',
    name: 'Karthik Electricals',
    businessName: 'VoltCare Electrical Solutions',
    email: 'voltcare@localservicefinder.com',
    phone: '+91-9840011223',
    categoryId: 'cat-electricians',
    categories: ['cat-electricians'],
    skills: ['MCB & Wiring', 'Inverter Setup', 'Ceiling Fan', 'Short Circuit Fix'],
    description: 'Licensed residential & commercial electricians with 8+ years of experience.',
    city: 'Chennai',
    state: 'Tamil Nadu',
    coordinates: [80.2707, 13.0827],
    experienceYears: 8,
    rating: 4.8,
    numReviews: 24,
    completedBookings: 68,
  },
  {
    id: 'prov-aquaflow',
    name: 'Ramesh Plumbing',
    businessName: 'AquaFlow Plumbing & Pipes',
    email: 'aquaflow@localservicefinder.com',
    phone: '+91-9840022334',
    categoryId: 'cat-plumbers',
    categories: ['cat-plumbers'],
    skills: ['Leak Detection', 'Tap & Mixer', 'Motor Pump', 'Bathroom Fitting'],
    description: 'Fast, clean plumbing repairs and full bathroom installations.',
    city: 'Chennai',
    state: 'Tamil Nadu',
    coordinates: [80.2433, 13.0418],
    experienceYears: 6,
    rating: 4.7,
    numReviews: 19,
    completedBookings: 52,
  },
  {
    id: 'prov-coolbreeze',
    name: 'Suresh Cooling Tech',
    businessName: 'CoolBreeze AC & HVAC Care',
    email: 'coolbreeze@localservicefinder.com',
    phone: '+91-9840033445',
    categoryId: 'cat-ac-technicians',
    categories: ['cat-ac-technicians'],
    skills: ['Split AC Service', 'Gas Refill', 'PCB Repair', 'Uninstallation'],
    description: 'Certified HVAC technicians for all major split and inverter AC brands.',
    city: 'Bengaluru',
    state: 'Karnataka',
    coordinates: [77.5946, 12.9716],
    experienceYears: 7,
    rating: 4.9,
    numReviews: 31,
    completedBookings: 84,
  },
  {
    id: 'prov-craftwood',
    name: 'Manoj Woodworks',
    businessName: 'CraftWood Carpentry',
    email: 'craftwood@localservicefinder.com',
    phone: '+91-9840044556',
    categoryId: 'cat-carpenters',
    categories: ['cat-carpenters'],
    skills: ['Wardrobe Hinges', 'Door Locks', 'Modular Kitchen', 'Bed Repair'],
    description: 'Precision carpentry for modular furniture, doors, and custom woodwork.',
    city: 'Chennai',
    state: 'Tamil Nadu',
    coordinates: [80.2206, 13.0067],
    experienceYears: 9,
    rating: 4.6,
    numReviews: 15,
    completedBookings: 41,
  },
];

const SERVICES = [
  {
    id: 'srv-ac-jet-service',
    providerId: 'prov-coolbreeze',
    categoryId: 'cat-ac-technicians',
    title: 'Foam-Jet Split AC Deep Service',
    description: 'Complete indoor/outdoor unit foam wash, filter cleaning, and cooling check.',
    price: 599,
    durationMinutes: 60,
    rating: 4.9,
    numReviews: 31,
  },
  {
    id: 'srv-mcb-board-repair',
    providerId: 'prov-voltcare',
    categoryId: 'cat-electricians',
    title: 'MCB Distribution Board & Wiring Check',
    description: 'Safety inspection, faulty MCB replacement, and load balancing.',
    price: 449,
    durationMinutes: 45,
    rating: 4.8,
    numReviews: 24,
  },
  {
    id: 'srv-pipe-leak-fix',
    providerId: 'prov-aquaflow',
    categoryId: 'cat-plumbers',
    title: 'Concealed Pipe & Tap Leak Repair',
    description: 'Quick leak diagnosis, washer/cartridge replacement, and pressure test.',
    price: 349,
    durationMinutes: 45,
    rating: 4.7,
    numReviews: 19,
  },
  {
    id: 'srv-wardrobe-hinge',
    providerId: 'prov-craftwood',
    categoryId: 'cat-carpenters',
    title: 'Modular Wardrobe & Hinge Repair',
    description: 'Soft-close hinge replacement, channel alignment, and handle fitting.',
    price: 499,
    durationMinutes: 60,
    rating: 4.6,
    numReviews: 15,
  },
  {
    id: 'srv-ceiling-fan-install',
    providerId: 'prov-voltcare',
    categoryId: 'cat-electricians',
    title: 'Ceiling Fan & Regulator Installation',
    description: 'Mounting, balancing, capacitor check, and regulator wiring.',
    price: 299,
    durationMinutes: 30,
    rating: 4.8,
    numReviews: 14,
  },
  {
    id: 'srv-ac-gas-refill',
    providerId: 'prov-coolbreeze',
    categoryId: 'cat-ac-technicians',
    title: 'AC Refrigerant Gas Refill (R32 / R410A)',
    description: 'Leak test with nitrogen, vacuuming, and full refrigerant top-up.',
    price: 2199,
    durationMinutes: 90,
    rating: 4.9,
    numReviews: 18,
  },
];

async function upsertAuthUser({ uid, email, password, displayName, claims }) {
  try {
    const existing = await auth.getUserByEmail(email);
    if (claims) await auth.setCustomUserClaims(existing.uid, claims);
    return existing.uid;
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
    const created = await auth.createUser({
      uid,
      email,
      password,
      displayName,
      emailVerified: true,
    });
    if (claims) await auth.setCustomUserClaims(created.uid, claims);
    return created.uid;
  }
}

async function seed() {
  console.log('Seeding categories...');
  for (const cat of CATEGORIES) {
    await db.collection('categories').doc(cat.id).set(
      {
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        image: '',
        description: cat.description,
        status: 'active',
        isActive: true,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  console.log('Seeding demo customer account...');
  const customerUid = await upsertAuthUser({
    uid: 'customer-demo-001',
    email: 'customer@demo.com',
    password: process.env.SEED_CUSTOMER_PASSWORD || 'CustomerPassword123!',
    displayName: 'Demo Customer',
    claims: { role: 'customer' },
  });

  await db.collection('users').doc(customerUid).set(
    {
      uid: customerUid,
      name: 'Demo Customer',
      email: 'customer@demo.com',
      phone: '+91-9840099887',
      role: 'customer',
      userCode: `USR-${customerUid.slice(0, 6).toUpperCase()}`,
      accountStatus: 'active',
      isActive: true,
      isDeleted: false,
      address: { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
      location: { type: 'Point', coordinates: [80.2707, 13.0827] },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log('Seeding admin account...');
  const adminUid = await upsertAuthUser({
    uid: 'admin-platform-001',
    email: 'admin@localservicefinder.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123456',
    displayName: 'Platform Admin',
    claims: { role: 'admin', adminRole: 'super_admin' },
  });

  await db.collection('users').doc(adminUid).set(
    {
      uid: adminUid,
      name: 'Platform Admin',
      email: 'admin@localservicefinder.com',
      phone: '+91-9000000001',
      role: 'admin',
      adminRole: 'super_admin',
      userCode: `USR-${adminUid.slice(0, 6).toUpperCase()}`,
      accountStatus: 'active',
      isActive: true,
      isDeleted: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log('Seeding providers...');
  for (const prov of PROVIDERS) {
    const uid = await upsertAuthUser({
      uid: prov.id,
      email: prov.email,
      password: process.env.SEED_PROVIDER_PASSWORD || 'Provider@123456',
      displayName: prov.name,
      claims: { role: 'provider' },
    });

    await db.collection('users').doc(uid).set(
      {
        uid,
        name: prov.name,
        email: prov.email,
        phone: prov.phone,
        role: 'provider',
        userCode: `USR-${uid.slice(0, 6).toUpperCase()}`,
        accountStatus: 'active',
        isActive: true,
        isDeleted: false,
        address: { city: prov.city, state: prov.state, country: 'India' },
        location: { type: 'Point', coordinates: prov.coordinates },
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await db.collection('providers').doc(uid).set(
      {
        userId: uid,
        name: prov.name,
        businessName: prov.businessName,
        email: prov.email,
        phone: prov.phone,
        categoryId: prov.categoryId,
        categories: prov.categories,
        skills: prov.skills,
        description: prov.description,
        bio: prov.description,
        address: { city: prov.city, state: prov.state, country: 'India' },
        location: { type: 'Point', coordinates: prov.coordinates },
        experienceYears: prov.experienceYears,
        rating: prov.rating,
        numReviews: prov.numReviews,
        completedBookings: prov.completedBookings,
        verificationStatus: 'approved',
        status: 'approved',
        isAvailable: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  console.log('Seeding services...');
  for (const srv of SERVICES) {
    await db.collection('services').doc(srv.id).set(
      {
        providerId: srv.providerId,
        categoryId: srv.categoryId,
        title: srv.title,
        name: srv.title,
        description: srv.description,
        price: srv.price,
        durationMinutes: srv.durationMinutes,
        rating: srv.rating,
        numReviews: srv.numReviews,
        image: '',
        status: 'active',
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  console.log('Firestore seed complete!');
  console.log(`- Categories: ${CATEGORIES.length}`);
  console.log(`- Providers:  ${PROVIDERS.length}`);
  console.log(`- Services:   ${SERVICES.length}`);
  console.log('- Admin login: admin@localservicefinder.com');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
