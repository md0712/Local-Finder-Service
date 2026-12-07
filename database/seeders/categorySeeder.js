const Category = require('../../backend/src/models/Category');

const CATEGORIES_DATA = [
  {
    name: 'Electricians',
    slug: 'electricians',
    description: 'Wiring, switchboard repair, ceiling fan installation, and electrical troubleshooting.',
    icon: 'Zap',
  },
  {
    name: 'Plumbers',
    slug: 'plumbers',
    description: 'Pipe leak repair, tap & sink installation, drain cleaning, and water tank servicing.',
    icon: 'Droplets',
  },
  {
    name: 'Carpenters',
    slug: 'carpenters',
    description: 'Furniture repair, door/window hinges, custom shelving, and woodwork.',
    icon: 'Hammer',
  },
  {
    name: 'AC Technicians',
    slug: 'ac-technicians',
    description: 'Split & window AC servicing, gas refilling, installation, and cooling diagnostics.',
    icon: 'Wind',
  },
  {
    name: 'Painters',
    slug: 'painters',
    description: 'Interior & exterior wall painting, waterproofing, and texture finishes.',
    icon: 'Paintbrush',
  },
  {
    name: 'Cleaning Professionals',
    slug: 'cleaning-professionals',
    description: 'Deep home cleaning, kitchen & bathroom sanitization, and sofa shampooing.',
    icon: 'Sparkles',
  },
  {
    name: 'Appliance Repair',
    slug: 'appliance-repair',
    description: 'Washing machine, refrigerator, microwave, and RO purifier repair.',
    icon: 'Wrench',
  },
  {
    name: 'Mechanics',
    slug: 'mechanics',
    description: 'Doorstep car & bike inspection, battery jumpstart, and general servicing.',
    icon: 'Car',
  },
  {
    name: 'Pest Control',
    slug: 'pest-control',
    description: 'Cockroach, termite, mosquito, and rodent treatment for homes and offices.',
    icon: 'ShieldCheck',
  },
  {
    name: 'Home Security & CCTV',
    slug: 'home-security-cctv',
    description: 'CCTV camera installation, smart door locks, and video doorbell setup.',
    icon: 'Camera',
  },
  {
    name: 'Gardening & Lawn',
    slug: 'gardening-lawn',
    description: 'Balcony gardens, lawn mowing, plant care, and outdoor landscaping.',
    icon: 'Trees',
  },
  {
    name: 'Packers & Movers',
    slug: 'packers-movers',
    description: 'Safe home shifting, furniture packing, loading, and local relocation.',
    icon: 'Truck',
  },
  {
    name: 'Salon & Grooming',
    slug: 'salon-grooming',
    description: 'At-home haircut, styling, facial, and grooming services.',
    icon: 'Scissors',
  },
  {
    name: 'Computer & IT Repair',
    slug: 'computer-it-repair',
    description: 'Laptop servicing, OS setup, Wi-Fi router configuration, and printer repair.',
    icon: 'Laptop',
  },
  {
    name: 'Solar & Inverter',
    slug: 'solar-inverter',
    description: 'Home inverter battery setup, solar panel cleaning, and backup maintenance.',
    icon: 'Sun',
  },
];

const seedCategories = async () => {
  const results = [];
  for (const cat of CATEGORIES_DATA) {
    const existing = await Category.findOne({ slug: cat.slug });
    if (existing) {
      results.push(existing);
    } else {
      const created = await Category.create(cat);
      results.push(created);
    }
  }
  console.info(`Seeded ${results.length} service categories.`);
  return results;
};

module.exports = seedCategories;
