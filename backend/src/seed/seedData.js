const path = require('path');
const dotenv = require('dotenv');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { connectDatabase, disconnectDatabase } = require('../config/database');

const SEED_CATEGORIES = [
  { name: 'AC Technicians', slug: 'ac-technicians', icon: 'Wind', description: 'Split & window AC servicing, gas refilling, installation, and cooling repair.' },
  { name: 'Appliance Repair', slug: 'appliance-repair', icon: 'Wrench', description: 'Washing machine, refrigerator, microwave, and RO purifier servicing.' },
  { name: 'Carpenters', slug: 'carpenters', icon: 'Hammer', description: 'Furniture repair, door/window hinges, custom shelving, and woodwork.' },
  { name: 'Cleaning Professionals', slug: 'cleaning-professionals', icon: 'Sparkles', description: 'Deep home cleaning, kitchen & bathroom sanitization, and sofa cleaning.' },
  { name: 'Computer & IT Repair', slug: 'computer-it-repair', icon: 'Laptop', description: 'Laptop servicing, OS setup, Wi-Fi router configuration, and hardware repair.' },
  { name: 'Electricians', slug: 'electricians', icon: 'Zap', description: 'Wiring, switchboard repair, ceiling fan installation, and MCB troubleshooting.' },
  { name: 'Gardening & Lawn', slug: 'gardening-lawn', icon: 'Trees', description: 'Balcony gardens, lawn mowing, plant care, and outdoor landscaping.' },
  { name: 'Home Security & CCTV', slug: 'home-security-cctv', icon: 'Camera', description: 'CCTV camera installation, smart door locks, and video doorbell setup.' },
  { name: 'Mechanics', slug: 'mechanics', icon: 'Car', description: 'Doorstep car & bike inspection, battery jumpstart, and general servicing.' },
  { name: 'Packers & Movers', slug: 'packers-movers', icon: 'Truck', description: 'Safe home shifting, furniture packing, loading, and local transport.' },
  { name: 'Painters', slug: 'painters', icon: 'Paintbrush', description: 'Interior & exterior wall painting, waterproofing, and texture finishes.' },
  { name: 'Pest Control', slug: 'pest-control', icon: 'Bug', description: 'Cockroach, termite, mosquito, and rodent treatment with safe sprays.' },
  { name: 'Plumbers', slug: 'plumbers', icon: 'Droplets', description: 'Tap leak repair, pipe fitting, bathroom drainage, and water tank cleaning.' },
  { name: 'Roofing & Masonry', slug: 'roofing-masonry', icon: 'Home', description: 'Tile grouting, crack sealing, terrace waterproofing, and brickwork.' },
  { name: 'Solar & Inverter Pros', slug: 'solar-inverter-pros', icon: 'Sun', description: 'Inverter battery setup, solar panel cleaning, and backup wiring.' },
];

const seedAll = async () => {
  const existingCount = await Category.countDocuments();
  if (existingCount > 0) return;

  console.info('Seeding database with demo accounts, categories, providers, and services...');

  await User.create({
    name: 'Platform Admin',
    email: 'admin@localservicefinder.com',
    phone: '+91 90000 00001',
    password: 'AdminPassword123!',
    role: 'admin',
    adminRole: 'super_admin',
    adminUsername: 'superadmin',
    department: 'Executive',
    isEmailVerified: true,
    isMobileVerified: true,
    twoFactorEnabled: true,
  });

  const demoCustomer = await User.create({
    name: 'Demo Customer',
    email: 'customer@demo.com',
    phone: '+91 90000 00002',
    password: 'CustomerPassword123!',
    role: 'customer',
    address: { city: 'Chennai', state: 'Tamil Nadu' },
  });

  const categories = await Category.insertMany(SEED_CATEGORIES);
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const providerSeeds = [
    {
      name: 'Rajesh Kumar',
      email: 'rajesh.electric@demo.com',
      businessName: 'Marina Electrical & Wiring',
      bio: 'Licensed electrician specializing in home wiring, inverter setup, MCB panels, and fan installations.',
      skills: ['Switchboard Repair', 'Inverter Setup', 'Ceiling Fan Install'],
      categorySlug: 'electricians',
      experienceYears: 9,
      hourlyRate: 350,
      city: 'Adyar, Chennai',
      coords: [80.2707, 13.0827],
      serviceTitle: 'Inverter & Stabilizer Installation',
      servicePrice: 499,
      seedReviews: [
        { rating: 5, comment: 'Clean wiring and punctual arrival.' },
        { rating: 5, comment: 'Fixed our inverter backup quickly.' },
      ],
      extraCompletedJobs: 1,
    },
    {
      name: 'Suresh Babu',
      email: 'suresh@demo.com',
      businessName: 'Coromandel Plumbing & AC Care',
      bio: 'Fast doorstep plumbing & AC servicing team for leak fixes, bathroom fittings, and drain cleaning.',
      skills: ['Tap Leak Repair', 'Drain Cleaning', 'AC Jet Service'],
      categorySlug: 'plumbers',
      experienceYears: 8,
      hourlyRate: 349,
      city: 'Velachery, Chennai',
      coords: [80.2496, 13.0067],
      serviceTitle: 'Bathroom Fitting & Drain Cleaning',
      servicePrice: 549,
      seedReviews: [
        { rating: 5, comment: 'Solved the pipe leak on the first visit.' },
        { rating: 4, comment: 'Good service and fair pricing.' },
      ],
      extraCompletedJobs: 0,
    },
    {
      name: 'Manoj Verma',
      email: 'manoj@demo.com',
      businessName: 'CraftWood Carpentry',
      bio: 'Experienced carpenter for modular kitchen hinges, wardrobe sliding channels, and door locks.',
      skills: ['Door Lock', 'Furniture Assembly', 'Wardrobe Repair'],
      categorySlug: 'carpenters',
      experienceYears: 11,
      hourlyRate: 400,
      city: 'T. Nagar, Chennai',
      coords: [80.2337, 13.0418],
      serviceTitle: 'Modular Wardrobe & Hinge Repair',
      servicePrice: 449,
      seedReviews: [{ rating: 5, comment: 'Neat hinge alignment and sturdy work.' }],
      extraCompletedJobs: 0,
    },
    {
      name: 'Anita Desai',
      email: 'anita@demo.com',
      businessName: 'SparkleNest Home Cleaning',
      bio: 'Eco-friendly deep cleaning crew for apartments, kitchens, bathrooms, and upholstery.',
      skills: ['Deep Cleaning', 'Kitchen Degreasing', 'Bathroom Sanitization'],
      categorySlug: 'cleaning-professionals',
      experienceYears: 6,
      hourlyRate: 499,
      city: 'Anna Nagar, Chennai',
      coords: [80.2101, 13.085],
      serviceTitle: 'Full Kitchen Deep Degreasing',
      servicePrice: 899,
      seedReviews: [],
      extraCompletedJobs: 0,
    },
    {
      name: 'Karthik Rajan',
      email: 'karthik@demo.com',
      businessName: 'CoolBreeze AC & Appliance Experts',
      bio: 'Certified HVAC & appliance technician for split AC gas refilling and washing machine repair.',
      skills: ['AC Gas Refill', 'Washing Machine Repair', 'Fridge Servicing'],
      categorySlug: 'ac-technicians',
      experienceYears: 7,
      hourlyRate: 449,
      city: 'Mylapore, Chennai',
      coords: [80.2619, 13.0338],
      serviceTitle: 'Split AC Jet Foam Servicing',
      servicePrice: 599,
      seedReviews: [],
      extraCompletedJobs: 0,
    },
  ];

  for (const p of providerSeeds) {
    const user = await User.create({
      name: p.name,
      email: p.email,
      phone: '+91 98400 12345',
      password: 'ProviderPassword123!',
      role: 'provider',
      address: { city: p.city },
      location: { type: 'Point', coordinates: p.coords },
    });

    const provider = await Provider.create({
      user: user._id,
      businessName: p.businessName,
      bio: p.bio,
      categories: [catMap[p.categorySlug]],
      skills: p.skills,
      experienceYears: p.experienceYears,
      hourlyRate: p.hourlyRate,
      verificationStatus: 'approved',
      rating: 0,
      numReviews: 0,
      completedBookings: 0,
      address: { city: p.city },
      location: { type: 'Point', coordinates: p.coords },
    });

    const service = await Service.create({
      provider: provider._id,
      category: catMap[p.categorySlug],
      title: p.serviceTitle,
      description: p.bio,
      price: p.servicePrice,
      rating: 0,
      numReviews: 0,
    });

    const totalCompletedToSeed = p.seedReviews.length + (p.extraCompletedJobs || 0);
    for (let i = 0; i < totalCompletedToSeed; i += 1) {
      const booking = await Booking.create({
        customer: demoCustomer._id,
        provider: provider._id,
        service: service._id,
        scheduledDate: new Date(Date.now() - (i + 1) * 86400000),
        timeSlot: '10:00 AM - 11:00 AM',
        serviceAddress: { city: p.city, street: 'Main Road' },
        status: 'Completed',
        paymentStatus: 'paid',
        totalAmount: p.servicePrice,
      });

      if (p.seedReviews[i]) {
        await Review.create({
          booking: booking._id,
          customer: demoCustomer._id,
          provider: provider._id,
          service: service._id,
          rating: p.seedReviews[i].rating,
          comment: p.seedReviews[i].comment,
        });
      }
    }

    if (totalCompletedToSeed > 0) {
      const reviewDocs = await Review.find({ provider: provider._id, isVisible: true });
      const avgRating = reviewDocs.length
        ? Number((reviewDocs.reduce((sum, r) => sum + r.rating, 0) / reviewDocs.length).toFixed(1))
        : 0;
      await Provider.findByIdAndUpdate(provider._id, {
        completedBookings: totalCompletedToSeed,
        rating: avgRating,
        numReviews: reviewDocs.length,
      });
      await Service.findByIdAndUpdate(service._id, {
        rating: avgRating,
        numReviews: reviewDocs.length,
      });
    }
  }

  console.info(`Seeded ${categories.length} categories and ${providerSeeds.length} providers/services.`);
};

if (require.main === module) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  connectDatabase()
    .then(seedAll)
    .then(disconnectDatabase)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedAll };
