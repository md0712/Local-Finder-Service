const User = require('../../backend/src/models/User');

const seedAdmin = async () => {
  const adminEmail = 'admin@localservicefinder.com';
  let admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    admin = await User.create({
      name: 'Platform Admin',
      email: adminEmail,
      phone: '+91-9000000001',
      password: 'AdminPassword123!',
      role: 'admin',
      isActive: true,
      isVerified: true,
      address: {
        street: '100 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
    });
    console.info('Seeded Admin:', adminEmail);
  }

  // Also seed a demo customer
  const customerEmail = 'customer@demo.com';
  let customer = await User.findOne({ email: customerEmail });
  if (!customer) {
    customer = await User.create({
      name: 'Aarav Sharma',
      email: customerEmail,
      phone: '+91-9876543210',
      password: 'CustomerPassword123!',
      role: 'customer',
      isActive: true,
      isVerified: true,
      address: {
        street: '42 Indiranagar 100ft Rd',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        country: 'India',
      },
      location: { type: 'Point', coordinates: [77.6412, 12.9784] },
    });
    console.info('Seeded Demo Customer:', customerEmail);
  }

  return { admin, customer };
};

module.exports = seedAdmin;
