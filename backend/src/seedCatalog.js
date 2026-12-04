const { hashPassword } = require('./utils/security');

const CATALOG = [
  {
    owner: {
      name: 'Priya Kapoor',
      email: 'spice@foodhub.com',
      phone: '9810001111',
      address: 'Connaught Place, Block C'
    },
    restaurant: {
      name: 'Spice Route Kitchen',
      cuisine: 'North Indian',
      description: 'Slow-cooked curries, tandoori breads, and aromatic biryanis made fresh to order.',
      address: 'Shop 14, Connaught Place, Block C',
      phone: '9810001111',
      image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 30,
      delivery_fee: 45,
      avg_rating: 4.7,
      review_count: 2
    },
    items: [
      ['Paneer Butter Masala', 'Cottage cheese cubes simmered in rich tomato-cashew makhani gravy.', 'Main Course', 380, 1, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80'],
      ['Butter Chicken', 'Char-grilled chicken tikka folded into velvety spiced tomato cream.', 'Main Course', 450, 0, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80'],
      ['Dal Makhani', 'Black lentils slow-simmered overnight with butter, cream, and mild spices.', 'Main Course', 340, 1, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80'],
      ['Tandoori Paneer Tikka', 'Smoky char-grilled cottage cheese marinated in spiced hung curd.', 'Starters', 360, 1, 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80'],
      ['Hyderabadi Veg Biryani', 'Fragrant basmati rice dum-cooked with saffron, herbs, and raita.', 'Rice & Biryani', 350, 1, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80'],
      ['Chicken Dum Biryani', 'Aromatic long-grain basmati layered with spiced chicken and caramelized onions.', 'Rice & Biryani', 440, 0, 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80'],
      ['Garlic Naan (2 pcs)', 'Tandoor-baked leavened flatbread brushed with roasted garlic butter.', 'Breads', 140, 1, 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=600&q=80'],
      ['Mango Lassi', 'Chilled creamy yogurt smoothie blended with ripe Alphonso mango.', 'Beverages', 160, 1, 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=600&q=80'],
      ['Gulab Jamun (2 pcs)', 'Warm khoya dumplings soaked in cardamom rose syrup.', 'Desserts', 160, 1, 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Marco Rossi',
      email: 'pizza@foodhub.com',
      phone: '9810002222',
      address: 'Cyber Hub, Gurugram'
    },
    restaurant: {
      name: 'Napoli Woodfire Pizzeria',
      cuisine: 'Italian',
      description: 'Hand-stretched sourdough pizzas, creamy pastas, and garlic knots baked in a stone oven.',
      address: 'Unit 7, Cyber Hub, Gurugram',
      phone: '9810002222',
      image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 25,
      delivery_fee: 40,
      avg_rating: 4.5,
      review_count: 1
    },
    items: [
      ['Margherita Classica', 'San Marzano tomato sauce, fresh mozzarella, and sweet basil leaves.', 'Pizza', 420, 1, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80'],
      ['Farmhouse Veggie Pizza', 'Woodfired crust loaded with bell peppers, mushrooms, olives, and sweet corn.', 'Pizza', 480, 1, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80'],
      ['Pepperoni Feast Pizza', 'Crispy smoked pepperoni slices with aged mozzarella and oregano.', 'Pizza', 540, 0, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=600&q=80'],
      ['Penne Alfredo Pasta', 'Al dente penne tossed in garlic parmesan cream sauce and herbs.', 'Pasta', 380, 1, 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=600&q=80'],
      ['Spaghetti Arrabbiata', 'Spicy garlic-infused tomato basil sauce with roasted cherry tomatoes.', 'Pasta', 360, 1, 'https://images.unsplash.com/photo-1621996346565-e3d6b036c2f0?auto=format&fit=crop&w=600&q=80'],
      ['Cheesy Garlic Bread', 'Toasted baguette slices topped with herb butter and melted cheddar.', 'Sides', 220, 1, 'https://images.unsplash.com/photo-1573140401552-3fab0b24306f?auto=format&fit=crop&w=600&q=80'],
      ['Classic Cold Coffee', 'Chilled espresso blended with velvety milk and vanilla ice cream.', 'Beverages', 200, 1, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80'],
      ['Tiramisu Cup', 'Espresso-soaked sponge layered with whipped mascarpone cream.', 'Desserts', 260, 1, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Kenji Sato',
      email: 'wok@foodhub.com',
      phone: '9810003333',
      address: 'Indiranagar, 100ft Rd'
    },
    restaurant: {
      name: 'Golden Wok & Bowl',
      cuisine: 'Asian',
      description: 'Smoky hakka noodles, dumplings, ramen bowls, and crispy Thai starters.',
      address: '42, 100ft Road, Indiranagar',
      phone: '9810003333',
      image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 35,
      delivery_fee: 50,
      avg_rating: 4.6,
      review_count: 1
    },
    items: [
      ['Veg Hakka Noodles', 'Wok-tossed noodles with crunchy bell peppers, cabbage, and soy-garlic.', 'Noodles', 310, 1, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80'],
      ['Schezwan Fried Rice', 'Fiery wok-tossed rice with mixed veggies and roasted garlic chilli sauce.', 'Rice & Bowls', 320, 1, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80'],
      ['Chilli Chicken Dry', 'Crispy diced chicken tossed with green chillies, ginger, and spring onions.', 'Starters', 400, 0, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=600&q=80'],
      ['Steamed Veg Dimsum (6 pcs)', 'Delicate handmade dumplings served with spicy chilli-garlic dip.', 'Starters', 280, 1, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80'],
      ['Veg Manchurian Gravy', 'Crispy vegetable dumplings simmered in tangy soy-ginger garlic sauce.', 'Main Course', 330, 1, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80'],
      ['Kung Pao Chicken', 'Stir-fried chicken with toasted peanuts, bell peppers, and sweet-chilli glaze.', 'Main Course', 420, 0, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=600&q=80'],
      ['Spicy Miso Ramen Bowl', 'Rich umami broth with ramen noodles, shiitake, corn, and nori.', 'Bowls', 450, 1, 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80'],
      ['Thai Iced Tea', 'Brewed black tea sweetened with condensed milk over ice.', 'Beverages', 190, 1, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Meenakshi Iyer',
      email: 'dakshina@foodhub.com',
      phone: '9810004444',
      address: 'Jayanagar 4th Block'
    },
    restaurant: {
      name: 'Dakshina Tiffin House',
      cuisine: 'South Indian',
      description: 'Crisp ghee dosas, fluffy idlis, filter coffee, and homestyle coastal curries.',
      address: '19, 11th Main, Jayanagar 4th Block',
      phone: '9810004444',
      image_url: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 22,
      delivery_fee: 35,
      avg_rating: 4.6,
      review_count: 18
    },
    items: [
      ['Masala Dosa', 'Golden fermented crepe stuffed with spiced potato masala, coconut chutney & sambar.', 'Dosa', 220, 1, 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&q=80'],
      ['Ghee Roast Plain Dosa', 'Extra-crispy paper dosa roasted in pure cow ghee.', 'Dosa', 210, 1, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80'],
      ['Steamed Idli Sambar (4 pcs)', 'Pillow-soft steamed rice cakes served with piping hot drumstick sambar.', 'Tiffin', 170, 1, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80'],
      ['Medu Vada (3 pcs)', 'Crunchy lentil doughnuts tempered with curry leaves and black pepper.', 'Tiffin', 180, 1, 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=600&q=80'],
      ['Onion Tomato Uttapam', 'Thick savory rice-lentil pancake topped with caramelized onions and green chillies.', 'Tiffin', 240, 1, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80'],
      ['Curd Rice', 'Cooling yogurt rice tempered with mustard seeds, pomegranate, and curry leaves.', 'Rice', 195, 1, 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=600&q=80'],
      ['Madras Filter Coffee', 'Traditional South Indian decoction coffee frothed with hot milk.', 'Beverages', 120, 1, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Kabir Malhotra',
      email: 'burger@foodhub.com',
      phone: '9810005555',
      address: 'Bandra West, Hill Road'
    },
    restaurant: {
      name: 'Smash & Stack Burgers',
      cuisine: 'Fast Food',
      description: 'Double-seared smash burgers, loaded peri-peri fries, and thick Belgian shakes.',
      address: '88, Hill Road, Bandra West',
      phone: '9810005555',
      image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 24,
      delivery_fee: 40,
      avg_rating: 4.5,
      review_count: 24
    },
    items: [
      ['Classic Smash Cheeseburger', 'Juicy seared chicken patty, melted cheddar, pickles, and house burger sauce.', 'Burgers', 330, 0, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'],
      ['Crispy Veg Crunch Burger', 'Herb-spiced crispy vegetable patty with chipotle mayo and iceberg lettuce.', 'Burgers', 270, 1, 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80'],
      ['Nashville Hot Chicken Burger', 'Buttermilk fried chicken glazed in fiery cayenne oil with cool slaw.', 'Burgers', 380, 0, 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=600&q=80'],
      ['Peri Peri Salted Fries', 'Golden skin-on French fries dusted with tangy peri-peri seasoning.', 'Sides', 180, 1, 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=600&q=80'],
      ['Loaded Cheese Jalapeno Fries', 'Crispy fries smothered in warm nacho cheese sauce and pickled jalapenos.', 'Sides', 240, 1, 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=600&q=80'],
      ['Oreo Cookie Thick Shake', 'Rich vanilla bean ice cream spun with crushed Oreo cookies.', 'Beverages', 250, 1, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80'],
      ['Fudge Walnut Brownie', 'Warm gooey dark chocolate brownie topped with roasted walnuts.', 'Desserts', 210, 1, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Elena Morales',
      email: 'fiesta@foodhub.com',
      phone: '9810006666',
      address: 'Koregaon Park, Lane 6'
    },
    restaurant: {
      name: 'Casa Fiesta Taqueria',
      cuisine: 'Mexican',
      description: 'Zesty tacos, loaded burrito bowls, guacamole nachos, and cinnamon churros.',
      address: 'Lane 6, Koregaon Park',
      phone: '9810006666',
      image_url: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 32,
      delivery_fee: 45,
      avg_rating: 4.4,
      review_count: 14
    },
    items: [
      ['Crispy Black Bean Tacos (3 pcs)', 'Crunchy corn shells with spiced black beans, pico de gallo, and sour cream.', 'Tacos', 320, 1, 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&q=80'],
      ['Chipotle Chicken Burrito Bowl', 'Cilantro-lime rice, grilled chicken, fajita veggies, salsa, and guacamole.', 'Bowls', 420, 0, 'https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=600&q=80'],
      ['Loaded Nachos Grande', 'Tortilla chips layered with queso, refried beans, jalapenos, and salsa.', 'Starters', 350, 1, 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=600&q=80'],
      ['Cheesy Veg Quesadilla', 'Grilled flour tortilla stuffed with melted Monterey Jack, corn, and peppers.', 'Mains', 340, 1, 'https://images.unsplash.com/photo-1618040996337-56904b7850b9?auto=format&fit=crop&w=600&q=80'],
      ['Fresh Lime Mint Cooler', 'Sparkling lemonade infused with crushed mint and sea salt.', 'Beverages', 170, 1, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80'],
      ['Cinnamon Churros & Dip', 'Crisp fried dough sticks dusted in cinnamon sugar with dark chocolate dip.', 'Desserts', 240, 1, 'https://images.unsplash.com/photo-1624371414361-e670edf4898d?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Ananya Sen',
      email: 'greenbowl@foodhub.com',
      phone: '9810007777',
      address: 'Hauz Khas Village'
    },
    restaurant: {
      name: 'Green Bowl & Bistro',
      cuisine: 'Healthy & Salads',
      description: 'Nutrient-packed protein bowls, crisp gourmet salads, soups, and cold-pressed juices.',
      address: '21, Hauz Khas Market',
      phone: '9810007777',
      image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 28,
      delivery_fee: 40,
      avg_rating: 4.6,
      review_count: 11
    },
    items: [
      ['Mediterranean Falafel Bowl', 'Herb falafel, creamy hummus, tabbouleh, cucumber, and pita chips.', 'Bowls', 390, 1, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80'],
      ['Grilled Chicken Caesar Salad', 'Crisp romaine, herb-roasted chicken breast, parmesan shavings, and croutons.', 'Salads', 420, 0, 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=600&q=80'],
      ['Avocado Quinoa Power Bowl', 'Tri-color quinoa, sliced avocado, roasted sweet potato, and tahini dressing.', 'Bowls', 410, 1, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80'],
      ['Roasted Tomato Basil Soup', 'Velvety slow-roasted tomato soup served with toasted multigrain bread.', 'Soups', 250, 1, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80'],
      ['Berry Acai Smoothie Bowl', 'Chilled mixed berry blend topped with granola, chia seeds, and banana.', 'Desserts', 350, 1, 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80'],
      ['Cold-Pressed Orange Juice', '100% pure Valencia orange juice with no added sugar.', 'Beverages', 190, 1, 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80']
    ]
  },
  {
    owner: {
      name: 'Zara Merchant',
      email: 'bakery@foodhub.com',
      phone: '9810008888',
      address: 'Khan Market, Middle Lane'
    },
    restaurant: {
      name: 'Sugar & Crumb Bakery',
      cuisine: 'Desserts & Cafe',
      description: 'Artisanal cheesecakes, Belgian waffles, flaky croissants, and iced specialty coffees.',
      address: 'Shop 9, Khan Market',
      phone: '9810008888',
      image_url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
      delivery_time_mins: 20,
      delivery_fee: 35,
      avg_rating: 4.6,
      review_count: 19
    },
    items: [
      ['Belgian Dark Chocolate Pastry', 'Moist chocolate sponge layered with 54% Belgian dark ganache.', 'Pastries', 260, 1, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80'],
      ['Blueberry Cheesecake Slice', 'Creamy New York baked cheesecake topped with wild blueberry compote.', 'Cheesecakes', 320, 1, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=600&q=80'],
      ['Red Velvet Cupcake (2 pcs)', 'Classic cocoa-crimson cupcakes crowned with tangy cream cheese frosting.', 'Cupcakes', 240, 1, 'https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?auto=format&fit=crop&w=600&q=80'],
      ['Lotus Biscoff Crunch Waffle', 'Warm crispy Belgian waffle drizzled with melted Biscoff spread & crumb.', 'Waffles', 310, 1, 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=600&q=80'],
      ['Butter Croissant', 'Flaky French-style laminated pastry baked golden every morning.', 'Bakery', 180, 1, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80'],
      ['Iced Caramel Latte', 'Double-shot espresso poured over chilled milk and salted caramel syrup.', 'Beverages', 240, 1, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80']
    ]
  }
];

function ensureCatalogSeeded(db) {
  const demoPass = hashPassword('Demo@123');
  const findUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, address)
    VALUES (?, ?, ?, 'restaurant', ?, ?)
  `);
  const findRest = db.prepare('SELECT id FROM restaurants WHERE owner_id = ? AND name = ?');
  const insertRest = db.prepare(`
    INSERT INTO restaurants (owner_id, name, cuisine, description, address, phone, image_url, delivery_time_mins, delivery_fee, is_open, is_approved, avg_rating, review_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
  `);
  const updateRestFee = db.prepare('UPDATE restaurants SET delivery_fee = ? WHERE id = ?');
  const findItem = db.prepare('SELECT id FROM menu_items WHERE restaurant_id = ? AND name = ?');
  const insertItem = db.prepare(`
    INSERT INTO menu_items (restaurant_id, name, description, category, price, is_veg, is_available, image_url)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const updateItemPrice = db.prepare('UPDATE menu_items SET price = ? WHERE id = ?');

  const priceV2Applied = db.prepare("SELECT value FROM schema_meta WHERE key = 'catalog_price_v2_applied'").get();

  const restaurantIds = {};

  for (const entry of CATALOG) {
    let ownerRow = findUser.get(entry.owner.email);
    let ownerId;
    if (ownerRow) {
      ownerId = ownerRow.id;
    } else {
      ownerId = Number(
        insertUser.run(entry.owner.name, entry.owner.email, demoPass, entry.owner.phone, entry.owner.address).lastInsertRowid
      );
    }

    let restRow = findRest.get(ownerId, entry.restaurant.name);
    let restId;
    if (restRow) {
      restId = restRow.id;
      if (!priceV2Applied) {
        updateRestFee.run(entry.restaurant.delivery_fee, restId);
      }
    } else {
      const r = entry.restaurant;
      restId = Number(
        insertRest.run(
          ownerId,
          r.name,
          r.cuisine,
          r.description,
          r.address,
          r.phone,
          r.image_url,
          r.delivery_time_mins,
          r.delivery_fee,
          r.avg_rating,
          r.review_count
        ).lastInsertRowid
      );
    }

    restaurantIds[entry.restaurant.name] = restId;

    for (const item of entry.items) {
      const existingItem = findItem.get(restId, item[0]);
      if (!existingItem) {
        insertItem.run(restId, item[0], item[1], item[2], item[3], item[4], item[5]);
      } else if (!priceV2Applied) {
        updateItemPrice.run(item[3], existingItem.id);
      }
    }
  }

  if (!priceV2Applied) {
    db.prepare("INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('catalog_price_v2_applied', '1')").run();
  }

  return restaurantIds;
}

module.exports = { ensureCatalogSeeded };
