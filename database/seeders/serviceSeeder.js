const User = require('../../backend/src/models/User');
const Provider = require('../../backend/src/models/Provider');
const Service = require('../../backend/src/models/Service');
const Booking = require('../../backend/src/models/Booking');
const Review = require('../../backend/src/models/Review');

const seedProvidersAndServices = async (categories, customer) => {
  const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  const providerSeeds = [
    {
      name: 'Rajesh Kumar',
      email: 'rajesh.electric@demo.com',
      phone: '+91-9811112201',
      businessName: 'VoltCare Electricals',
      bio: 'Certified master electrician with 9+ years of residential and commercial wiring, inverter, and MCB panel experience.',
      categorySlug: 'electricians',
      skills: ['Wiring', 'MCB Repair', 'Inverter Setup', 'Ceiling Fan'],
      experienceYears: 9,
      hourlyRate: 399,
      coordinates: [77.6309, 12.9719],
      city: 'Bengaluru',
      street: 'Indiranagar 12th Main',
      services: [
        { title: 'Complete Home Electrical Inspection', price: 499, durationMinutes: 60, priceType: 'fixed' },
        { title: 'Ceiling Fan & Light Fixture Installation', price: 299, durationMinutes: 45, priceType: 'fixed' },
      ],
    },
    {
      name: 'Suresh Nair',
      email: 'suresh.plumb@demo.com',
      phone: '+91-9811112202',
      businessName: 'FlowFix Plumbing Solutions',
      bio: 'Reliable plumbing specialist handling leak detection, bathroom fittings, and blocked drain clearance.',
      categorySlug: 'plumbers',
      skills: ['Pipe Repair', 'Tap Replacement', 'Drain Unblocking', 'Geyser Line'],
      experienceYears: 7,
      hourlyRate: 349,
      coordinates: [77.6101, 12.9352],
      city: 'Bengaluru',
      street: 'Koramangala 4th Block',
      services: [
        { title: 'Bathroom Tap & Mixer Installation', price: 349, durationMinutes: 45, priceType: 'fixed' },
        { title: 'Sink & Drain Blockage Removal', price: 449, durationMinutes: 60, priceType: 'fixed' },
      ],
    },
    {
      name: 'Vikram Patel',
      email: 'vikram.ac@demo.com',
      phone: '+91-9811112203',
      businessName: 'CoolBreeze AC & Appliance Care',
      bio: 'Factory-trained HVAC technician specializing in split AC foam-jet cleaning, gas charging, and PCB diagnostics.',
      categorySlug: 'ac-technicians',
      skills: ['Split AC Service', 'Gas Refill', 'AC Installation', 'PCB Repair'],
      experienceYears: 8,
      hourlyRate: 549,
      coordinates: [77.648, 12.9121],
      city: 'Bengaluru',
      street: 'HSR Layout Sector 2',
      services: [
        { title: 'Split AC Foam-Jet Deep Service', price: 599, durationMinutes: 60, priceType: 'fixed' },
        { title: 'AC Gas Refill & Leak Check', price: 1899, durationMinutes: 90, priceType: 'starting_at' },
      ],
    },
    {
      name: 'Manoj Verma',
      email: 'manoj.carpenter@demo.com',
      phone: '+91-9811112204',
      businessName: 'CraftWood Carpentry',
      bio: 'Experienced carpenter for modular kitchen hinges, wardrobe sliding channels, door locks, and furniture assembly.',
      categorySlug: 'carpenters',
      skills: ['Door Lock', 'Furniture Assembly', 'Wardrobe Repair', 'Polishing'],
      experienceYears: 11,
      hourlyRate: 449,
      coordinates: [77.5806, 12.925],
      city: 'Bengaluru',
      street: 'Jayanagar 4th Block',
      services: [
        { title: 'Door Lock & Hinge Alignment', price: 399, durationMinutes: 45, priceType: 'fixed' },
        { title: 'Custom Furniture Assembly', price: 699, durationMinutes: 90, priceType: 'hourly' },
      ],
    },
    {
      name: 'Anita Desai',
      email: 'anita.clean@demo.com',
      phone: '+91-9811112205',
      businessName: 'SparkleNest Home Cleaning',
      bio: 'Eco-friendly deep cleaning crew for apartments, kitchens, bathrooms, and upholstery.',
      categorySlug: 'cleaning-professionals',
      skills: ['Deep Cleaning', 'Kitchen Degreasing', 'Bathroom Sanitization', 'Sofa Spa'],
      experienceYears: 6,
      hourlyRate: 499,
      coordinates: [77.6006, 12.978],
      city: 'Bengaluru',
      street: 'Ulsoor Lake Road',
      services: [
        { title: 'Full 2BHK Deep Home Cleaning', price: 2499, durationMinutes: 240, priceType: 'fixed' },
        { title: 'Bathroom & Kitchen Sanitization', price: 899, durationMinutes: 120, priceType: 'fixed' },
      ],
    },
    {
      name: 'Karthik Rajan',
      email: 'karthik.chennai@demo.com',
      phone: '+91-9840011201',
      businessName: 'Marina Electrical & Wiring',
      bio: 'Licensed electrician serving Royapuram, Anna Nagar, and Central Chennai for home wiring, inverter setup, and fault repairs.',
      categorySlug: 'electricians',
      skills: ['Wiring', 'Inverter Setup', 'MCB Repair', 'AC Point'],
      experienceYears: 8,
      hourlyRate: 349,
      coordinates: [80.2707, 13.0827],
      city: 'Chennai',
      street: 'Royapuram High Road',
      services: [
        { title: 'Chennai Home Electrical Checkup', price: 399, durationMinutes: 60, priceType: 'fixed' },
        { title: 'Inverter & Stabilizer Installation', price: 499, durationMinutes: 60, priceType: 'fixed' },
      ],
    },
    {
      name: 'Murugan S',
      email: 'murugan.plumber@demo.com',
      phone: '+91-9840011202',
      businessName: 'Coromandel Plumbing & AC Care',
      bio: 'Experienced plumber & AC technician covering T. Nagar, Mylapore, and Royapuram with same-day doorstep service.',
      categorySlug: 'plumbers',
      skills: ['Pipe Leak', 'Motor Repair', 'Tap Installation', 'Drain Cleaning'],
      experienceYears: 10,
      hourlyRate: 399,
      coordinates: [80.2619, 13.0674],
      city: 'Chennai',
      street: 'Egmore Main Road',
      services: [
        { title: 'Water Pipe & Tap Leak Repair', price: 349, durationMinutes: 45, priceType: 'fixed' },
        { title: 'Bathroom Fitting & Drain Cleaning', price: 549, durationMinutes: 60, priceType: 'fixed' },
      ],
    },
  ];

  const createdProviders = [];

  for (const p of providerSeeds) {
    let user = await User.findOne({ email: p.email });
    if (!user) {
      user = await User.create({
        name: p.name,
        email: p.email,
        phone: p.phone,
        password: 'ProviderPassword123!',
        role: 'provider',
        isActive: true,
        isVerified: true,
        address: { street: p.street, city: p.city, state: 'Karnataka', country: 'India' },
        location: { type: 'Point', coordinates: p.coordinates },
      });
    }

    let provider = await Provider.findOne({ user: user._id });
    const category = bySlug[p.categorySlug];
    if (!provider) {
      provider = await Provider.create({
        user: user._id,
        businessName: p.businessName,
        bio: p.bio,
        categories: category ? [category._id] : [],
        skills: p.skills,
        experienceYears: p.experienceYears,
        hourlyRate: p.hourlyRate,
        serviceRadiusKm: 25,
        address: { street: p.street, city: p.city, state: 'Karnataka', formattedAddress: `${p.street}, ${p.city}` },
        location: { type: 'Point', coordinates: p.coordinates },
        verificationStatus: 'approved',
        isAvailable: true,
        isFeatured: true,
        rating: 4.8,
        numReviews: 1,
        completedBookings: 12,
      });
    }

    for (const s of p.services) {
      const existingService = await Service.findOne({ provider: provider._id, title: s.title });
      if (!existingService && category) {
        await Service.create({
          provider: provider._id,
          category: category._id,
          title: s.title,
          description: `${s.title} delivered by ${p.businessName} with quality guarantee and transparent pricing.`,
          price: s.price,
          priceType: s.priceType,
          durationMinutes: s.durationMinutes,
          tags: p.skills,
          rating: 4.8,
          numReviews: 1,
        });
      }
    }

    createdProviders.push(provider);
  }

  // Seed one sample completed booking + review if none exists
  if (customer && createdProviders.length > 0) {
    const firstProvider = createdProviders[0];
    const firstService = await Service.findOne({ provider: firstProvider._id });
    if (firstService) {
      const existingBooking = await Booking.findOne({ customer: customer._id, provider: firstProvider._id });
      if (!existingBooking) {
        const booking = await Booking.create({
          customer: customer._id,
          provider: firstProvider._id,
          service: firstService._id,
          scheduledDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          timeSlot: '10:00 AM - 11:00 AM',
          serviceAddress: {
            street: '42 Indiranagar 100ft Rd',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
          },
          problemDescription: 'MCB tripping frequently in kitchen circuit.',
          status: 'Completed',
          totalAmount: firstService.price,
          paymentStatus: 'paid',
          customerConfirmedCompletion: true,
        });

        await Review.create({
          booking: booking._id,
          customer: customer._id,
          provider: firstProvider._id,
          service: firstService._id,
          rating: 5,
          comment: 'Very punctual, diagnosed the faulty breaker quickly, and explained everything clearly!',
        });
      }
    }
  }

  console.info(`Seeded ${createdProviders.length} providers with services and sample review.`);
};

module.exports = seedProvidersAndServices;
