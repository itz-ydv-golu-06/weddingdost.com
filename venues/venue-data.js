/* Venue list and full venue details for the venues pages. Prices are in rupees. */
(function () {
  'use strict';

  var VENUES = [
    {
      name: 'Mogra Marriage Garden', type: 'Marriage Garden', city: 'Jaipur', state: 'Rajasthan', locality: 'Ajmer Road',
      rating: 4.7, reviews: 124, plate: 1100, rental: 120000, capacity: 500, featured: 1,
      features: ['Outdoor', 'Indoor', 'Lawn'], capacityText: 'Outdoor & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'venue-mogra.jpg',
      gallery: ['venue-mogra.jpg', 'insp-mandap.jpg', 'cat-venues.jpg', 'insp-decor.jpg'],
      typeLabel: 'Marriage garden', rooms: 0, indoor: 200, outdoor: 500,
      about: 'Mogra Marriage Garden is a jasmine-lined lawn on Ajmer Road with a covered mandap pavilion, a separate dining lawn and a wide gate for the baraat. The in-house team helps with mandap setup, lighting and guest seating.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Lawn', 'Mandap area', 'Generator backup', 'Dressing rooms', 'Drinking water'],
      cateringPolicies: ['Outside caterers allowed with no service fee', 'Vegetarian and Jain menus available', 'Live counters allowed on the dining lawn'],
      accommodationText: 'No rooms on site. Guest houses and hotels are a short drive away on Ajmer Road.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '200', outdoor: '\u2014' },
        { label: 'Cocktail style', indoor: '250', outdoor: '500' },
        { label: 'Mandap area', indoor: '150', outdoor: '300' },
        { label: 'Lawn events', indoor: '\u2014', outdoor: '500' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 200 guests', desc: 'Lawn, mandap basics, buffet dinner', price: 1100 },
        { name: 'Gold', guests: 'Up to 350 guests', desc: 'Mandap, stage, lighting, parking staff', price: 1450 },
        { name: 'Royal', guests: 'Up to 500 guests', desc: 'Full lawn, dining pavilion, bridal room', price: 2000 }
      ],
      guestReviews: [
        { text: 'The lawn was full of flowers and the mandap looked lovely. Parking was easy for all our guests.', who: 'Ritu & Aman', event: 'Wedding', date: 'January 2026' },
        { text: 'We had 450 guests and the dining lawn never felt crowded. The staff were polite.', who: 'Kavita & Suresh', event: 'Wedding', date: 'December 2025' },
        { text: 'Good value for a big function. The team set up the stage exactly as we asked.', who: 'Pooja & Nitin', event: 'Engagement', date: 'November 2025' },
        { text: 'Clear pricing and no hidden charges. The generator backup saved our evening.', who: 'Shalini & Mohit', event: 'Wedding', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Can we bring our own caterer?', a: 'Yes. Outside caterers are allowed on this lawn with no service fee, and vegetarian and Jain menus are welcome.' },
        { q: 'How many cars can park at the venue?', a: 'The garden has space for around 80 cars inside the gate, with extra parking on the road side for large events.' },
        { q: 'Is there a bridal room?', a: 'Yes. A bridal room with a dressing area and an attached washroom is included in the Gold and Royal packages.' },
        { q: 'How early should we book?', a: 'Book four to six months ahead for wedding season, October to March.' }
      ]
    },
    {
      name: 'Crystal Grand Banquets', type: 'Banquet Hall', city: 'Jaipur', state: 'Rajasthan', locality: 'Bani Park',
      rating: 4.6, reviews: 98, plate: 900, rental: 85000, capacity: 800, featured: 2,
      features: ['Indoor', 'AC Hall', 'Lawn'], capacityText: 'Indoor',
      catering: ['In-house catering'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-crystal.jpg',
      gallery: ['venue-crystal.jpg', 'insp-decor.jpg', 'cat-djs.jpg', 'cat-venues.jpg'],
      typeLabel: 'Banquet hall', rooms: 0, indoor: 800, outdoor: 0,
      about: 'Crystal Grand Banquets has two air-conditioned halls in Bani Park with chandelier lighting and a large stage. One hall can be split into two smaller rooms for a sangeet and a haldi on the same day.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'AC banquet hall', 'Stage', 'Generator backup', 'Dressing rooms', 'Valet parking'],
      cateringPolicies: ['In-house catering by the banquet kitchen', 'Vegetarian and Jain menus available on request', 'Outside sweets and cake allowed'],
      accommodationText: 'No rooms on site. Partner hotels in Bani Park offer guest rates for bookings of 20 rooms or more.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '800', outdoor: '\u2014' },
        { label: 'Cocktail style', indoor: '1,000', outdoor: '\u2014' },
        { label: 'Mandap area', indoor: '250', outdoor: '\u2014' },
        { label: 'Lawn events', indoor: '\u2014', outdoor: '\u2014' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 300 guests', desc: 'Hall, stage, basic decor, buffet dinner', price: 900 },
        { name: 'Gold', guests: 'Up to 500 guests', desc: 'Full hall, theme decor, sound and lights', price: 1200 },
        { name: 'Royal', guests: 'Up to 800 guests', desc: 'Both halls, two counters extra, valet parking', price: 1600 }
      ],
      guestReviews: [
        { text: 'The AC hall was cool even with 700 guests. The stage looked grand.', who: 'Neha & Vikram', event: 'Wedding', date: 'February 2026' },
        { text: 'Food was hot and the counters moved fast. Good for a city wedding.', who: 'Divya & Rohit', event: 'Wedding', date: 'December 2025' },
        { text: 'We split the hall for haldi and sangeet. Both looked different and well lit.', who: 'Isha & Karan', event: 'Sangeet', date: 'November 2025' },
        { text: 'Parking was tight at 8 pm but the valet team managed it well.', who: 'Swati & Gaurav', event: 'Reception', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Can we hold two events on the same day?', a: 'Yes. The main hall splits into two rooms, so a haldi and a sangeet can run on the same day.' },
        { q: 'Is outside alcohol allowed?', a: 'Yes. Alcohol is allowed in the banquet hall. The venue team can arrange the bar setup.' },
        { q: 'What is the parking capacity?', a: 'There is parking for around 100 cars in the basement and front yard.' },
        { q: 'Is there a bridal room?', a: 'Yes. A bridal room with a dressing mirror is part of every package.' }
      ]
    },
    {
      name: 'Pink Petal Ballroom', type: 'Hotel', city: 'Jaipur', state: 'Rajasthan', locality: 'Tonk Road',
      rating: 4.8, reviews: 211, plate: 1500, rental: 200000, capacity: 350, featured: 3,
      features: ['Indoor', 'AC Hall', 'Poolside'], capacityText: 'Indoor, AC hall',
      catering: ['In-house catering'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'insp-decor.jpg',
      gallery: ['insp-decor.jpg', 'venue-crystal.jpg', 'cat-venues.jpg', 'insp-mandap.jpg'],
      typeLabel: 'Hotel & ballroom', rooms: 60, indoor: 350, outdoor: 150,
      about: 'Pink Petal Ballroom is the main hall of a Tonk Road hotel, with a private entrance, a poolside lawn and 60 rooms for guests. The hotel team handles the decor, food and room check-in under one contract.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'AC banquet hall', 'Swimming pool', 'Valet parking', 'Generator backup', 'Lift access'],
      cateringPolicies: ['In-house catering by the hotel kitchen', 'Only vegetarian menus in the ballroom', 'Outside cake allowed with no fee'],
      accommodationText: '60 rooms and suites on site. Wedding guests get a block rate for 15 rooms or more, with late check-out on request.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '350', outdoor: '\u2014' },
        { label: 'Cocktail style', indoor: '450', outdoor: '150' },
        { label: 'Mandap area', indoor: '200', outdoor: '120' },
        { label: 'Lawn events', indoor: '\u2014', outdoor: '150' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 150 guests', desc: 'Ballroom, decor basics, buffet dinner', price: 1500 },
        { name: 'Gold', guests: 'Up to 250 guests', desc: 'Ballroom, poolside welcome, room for the couple', price: 1900 },
        { name: 'Royal', guests: 'Up to 350 guests', desc: 'Full ballroom, theme decor, 10 guest rooms', price: 2600 }
      ],
      guestReviews: [
        { text: 'One contract for hall, food and rooms made planning simple. The ballroom looked rich.', who: 'Ankita & Varun', event: 'Wedding', date: 'February 2026' },
        { text: 'Guests from out of town stayed in the same hotel. Very easy for everyone.', who: 'Rashmi & Deepak', event: 'Wedding', date: 'January 2026' },
        { text: 'The poolside welcome dinner was a hit. Rooms were clean and ready early.', who: 'Tanya & Aditya', event: 'Wedding', date: 'December 2025' },
        { text: 'Food was good, but the hall time slot ended sharp at 11 pm. Plan the schedule well.', who: 'Preeti & Manish', event: 'Reception', date: 'November 2025' }
      ],
      faqs: [
        { q: 'Can non-vegetarian food be served?', a: 'The ballroom serves vegetarian food only. Non-vegetarian dishes can be arranged in the poolside area on request.' },
        { q: 'Do we get rooms for guests?', a: 'Yes. The hotel has 60 rooms and gives a block rate for 15 rooms or more.' },
        { q: 'What time does the event end?', a: 'Music must stop by 11 pm as per city rules. The lawn closes at 10 pm.' },
        { q: 'Is there parking?', a: 'Yes, with valet service for around 120 cars in the hotel basement.' }
      ]
    },
    {
      name: 'Heritage Palace Retreat', type: 'Palace', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.9, reviews: 143, plate: 2200, rental: 350000, capacity: 300, featured: 4,
      features: ['Indoor', 'Outdoor', 'Lawn', 'AC Hall'], capacityText: 'Indoor & outdoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-heritage.jpg',
      gallery: ['venue-heritage.jpg', 'insp-mandap.jpg', 'insp-decor.jpg', 'cat-venues.jpg'],
      typeLabel: 'Heritage palace', rooms: 38, indoor: 250, outdoor: 300,
      about: 'Heritage Palace Retreat is a restored haveli at the foot of Amer with painted arches, a central courtyard and a lawn facing the fort. It is a popular choice for royal-themed weddings and family stays.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Courtyard', 'Lawn', 'AC banquet hall', 'Swimming pool', 'Generator backup', 'Alcohol allowed'],
      cateringPolicies: ['In-house catering with Rajasthani and multi-cuisine menus', 'Outside caterers allowed with a \u20B920,000 service fee', 'Vegetarian and Jain menus available on request'],
      accommodationText: '38 rooms and suites with heritage decor. A block booking discount applies for guests of 15 or more rooms.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '250', outdoor: '150' },
        { label: 'Cocktail style', indoor: '300', outdoor: '300' },
        { label: 'Mandap area', indoor: '150', outdoor: '200' },
        { label: 'Lawn events', indoor: '\u2014', outdoor: '300' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 150 guests', desc: 'Courtyard, decor basics, buffet dinner', price: 2200 },
        { name: 'Gold', guests: 'Up to 220 guests', desc: 'Courtyard and lawn, royal decor, live folk music', price: 2800 },
        { name: 'Royal', guests: 'Up to 300 guests', desc: 'Full palace, fire dancers, suite stay for the couple', price: 3800 }
      ],
      guestReviews: [
        { text: 'The courtyard at night felt like a royal film set. Every guest took photos.', who: 'Aarushi & Yash', event: 'Wedding', date: 'February 2026' },
        { text: 'Rooms were beautiful and the fort view at sunrise was unreal.', who: 'Nandini & Raghav', event: 'Wedding', date: 'January 2026' },
        { text: 'Folk music and the Rajasthani thali added so much to the evening.', who: 'Bhavna & Sameer', event: 'Sangeet', date: 'December 2025' },
        { text: 'Worth the price if you want a palace feel without going far from Jaipur.', who: 'Charu & Arnav', event: 'Wedding', date: 'November 2025' }
      ],
      faqs: [
        { q: 'Is the venue close to Jaipur city?', a: 'Yes. It is on Amer Road, about 30 minutes from the railway station and 45 minutes from the airport.' },
        { q: 'Are rooms available for guests?', a: 'Yes. There are 38 rooms and suites, with a block booking discount for 15 rooms or more.' },
        { q: 'Can we use drones for photos?', a: 'Drone photography is allowed in the lawn area with prior permission from the venue manager.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of \u20B920,000. In-house catering is also available.' }
      ]
    },
    {
      name: 'Chokhi Lawn Estates', type: 'Farmhouse', city: 'Jaipur', state: 'Rajasthan', locality: 'Ajmer Road',
      rating: 4.5, reviews: 76, plate: 700, rental: 60000, capacity: 1000, featured: 5,
      features: ['Outdoor', 'Lawn'], capacityText: 'Outdoor lawn',
      catering: ['Outside catering allowed'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'insp-mandap.jpg',
      gallery: ['insp-mandap.jpg', 'cat-venues.jpg', 'venue-mogra.jpg', 'insp-decor.jpg'],
      typeLabel: 'Farmhouse & lawn', rooms: 0, indoor: 0, outdoor: 1000,
      about: 'Chokhi Lawn Estates is a wide open farmhouse lawn on Ajmer Road with a rustic theme, neem trees and space for a big baraat. The owners allow outside caterers and decorators so you can plan the function your way.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Lawn', 'Mandap area', 'Generator backup', 'Dressing rooms', 'Outside kitchen area'],
      cateringPolicies: ['Outside caterers allowed with no service fee', 'Kitchen and dishwashing area provided', 'Any menu type allowed, including non-vegetarian'],
      accommodationText: 'No rooms on site. Tents and guest houses can be arranged nearby by the venue team.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '\u2014', outdoor: '800' },
        { label: 'Cocktail style', indoor: '\u2014', outdoor: '1,000' },
        { label: 'Mandap area', indoor: '\u2014', outdoor: '400' },
        { label: 'Lawn events', indoor: '\u2014', outdoor: '1,000' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 300 guests', desc: 'Lawn, mandap basics, parking support', price: 700 },
        { name: 'Gold', guests: 'Up to 600 guests', desc: 'Full lawn, stage, lights, bridal room', price: 950 },
        { name: 'Royal', guests: 'Up to 1,000 guests', desc: 'Full estate, two lawns, generator, decor support', price: 1300 }
      ],
      guestReviews: [
        { text: 'Great for a big budget wedding. We brought our own caterer and decorator without any issue.', who: 'Sunita & Rajesh', event: 'Wedding', date: 'December 2025' },
        { text: 'The open lawn looked amazing with fairy lights. Kids had a lot of space to run.', who: 'Mamta & Ajay', event: 'Wedding', date: 'November 2025' },
        { text: 'Very simple venue, but the price is hard to beat for 800 guests.', who: 'Rekha & Shyam', event: 'Reception', date: 'October 2025' },
        { text: 'The team helped with parking and the kitchen area. Good support.', who: 'Jaya & Pankaj', event: 'Wedding', date: 'September 2025' }
      ],
      faqs: [
        { q: 'Can we serve non-vegetarian food?', a: 'Yes. There is no food restriction since outside caterers are allowed.' },
        { q: 'Is a DJ allowed?', a: 'Yes, up to 10 pm as per local rules. The lawn has enough space for a sound and light setup.' },
        { q: 'What about rooms for guests?', a: 'There are no rooms on site. The venue team can help arrange tented stays or nearby guest houses.' },
        { q: 'How much parking is available?', a: 'There is open parking for around 200 cars along the farm entrance.' }
      ]
    },
    {
      name: 'Samskara Resort', type: 'Resort', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.7, reviews: 188, plate: 1300, rental: 180000, capacity: 450, featured: 6,
      features: ['Indoor', 'Poolside', 'Lawn', 'AC Hall'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg',
      gallery: ['cat-venues.jpg', 'venue-lakeview.jpg', 'insp-decor.jpg', 'insp-mandap.jpg'],
      typeLabel: 'Resort & poolside', rooms: 48, indoor: 280, outdoor: 450,
      about: 'Samskara Resort is a garden resort on Amer Road with a poolside deck, a banquet hall and a large lawn for the mandap. Guest rooms surround the pool, so families can walk to every function.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Swimming pool', 'Lawn', 'AC banquet hall', 'Generator backup', 'Alcohol allowed', 'Dressing rooms'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹15,000 service fee', 'Vegetarian, Jain and multi-cuisine menus available'],
      accommodationText: '48 rooms and cottages on site. A block booking discount applies for guests of 20 or more rooms, and the couple gets a complimentary suite.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '280', outdoor: '200' },
        { label: 'Cocktail style', indoor: '350', outdoor: '450' },
        { label: 'Mandap area', indoor: '150', outdoor: '300' },
        { label: 'Lawn events', indoor: '—', outdoor: '450' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 200 guests', desc: 'Lawn, decor basics, buffet dinner', price: 1300 },
        { name: 'Gold', guests: 'Up to 320 guests', desc: 'Lawn and poolside deck, mandap, live music slot', price: 1700 },
        { name: 'Royal', guests: 'Up to 450 guests', desc: 'Full resort, both venues, suite stay, 5 guest rooms', price: 2300 }
      ],
      guestReviews: [
        { text: 'The poolside sangeet was the highlight. Lighting on the water looked beautiful.', who: 'Alka & Tarun', event: 'Sangeet', date: 'February 2026' },
        { text: 'Families stayed on site and nobody had to travel at night. Big plus.', who: 'Shipra & Nikhil', event: 'Wedding', date: 'January 2026' },
        { text: 'Food had a good spread of Rajasthani and North Indian dishes.', who: 'Renu & Sanjay', event: 'Wedding', date: 'December 2025' },
        { text: 'The team was quick with last-minute changes to the mandap setup.', who: 'Lata & Vinod', event: 'Wedding', date: 'November 2025' }
      ],
      faqs: [
        { q: 'Is the pool open during events?', a: 'The pool deck is used for events and the pool stays closed during the function for safety.' },
        { q: 'Can guests stay at the resort?', a: 'Yes. There are 48 rooms and cottages, with a block booking discount for 20 or more rooms.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of ₹15,000. In-house catering is the default option.' },
        { q: 'Is alcohol allowed?', a: 'Yes. Alcohol is allowed at the venue. The resort team can arrange the bar setup.' }
      ]
    },
    {
      name: 'Lakeview Luxury Resort', type: 'Resort', city: 'Udaipur', state: 'Rajasthan', locality: 'Lake Pichola',
      rating: 4.8, reviews: 176, plate: 1200, rental: 150000, capacity: 800, featured: 7,
      features: ['Poolside', 'Lawn', 'Outdoor', 'Indoor'], capacityText: 'Poolside & lawn',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-lakeview.jpg',
      gallery: ['venue-lakeview.jpg', 'insp-decor.jpg', 'cat-venues.jpg', 'insp-mandap.jpg', 'venue-heritage.jpg', 'venue-mogra.jpg'],
      typeLabel: 'Resort & banquet', rooms: 42, indoor: 400, outdoor: 800,
      about: 'Lakeview sits on the lake\u2019s edge with marble pavilions, manicured lawns and sunset views. Our banquet team handles mandap setup, sangeet staging and guest stays in the resort\u2019s 42 rooms.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Valet parking', 'Lawn', 'AC banquet hall', 'Swimming pool', 'Generator backup', 'Alcohol allowed', 'Dressing rooms'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹25,000 service fee', 'Vegetarian and Jain menus available on request'],
      accommodationText: '42 rooms and suites on site, with a block booking discount for guests of 20 or more rooms.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '400', outdoor: '—' },
        { label: 'Cocktail style', indoor: '500', outdoor: '800' },
        { label: 'Mandap area', indoor: '150', outdoor: '300' },
        { label: 'Lawn events', indoor: '—', outdoor: '800' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 200 guests', desc: 'Lawn or banquet, décor basics, buffet dinner', price: 1200 },
        { name: 'Gold', guests: 'Up to 350 guests', desc: 'Mandap, lakeside stage, live music slot', price: 1800 },
        { name: 'Royal', guests: 'Up to 600 guests', desc: 'Full pavilion, fireworks permit, suite stay', price: 2600 }
      ],
      guestReviews: [
        { text: 'The lakeside lawn was magical at sunset. The team handled every ritual timing perfectly and our guests still talk about it.', who: 'Ananya & Rohan', event: 'Wedding', date: 'February 2026' },
        { text: 'Clear pricing, a responsive coordinator and rooms that were ready early. Worth every rupee for a destination wedding.', who: 'Priya & Kunal', event: 'Wedding', date: 'December 2025' },
        { text: 'The pool deck decor was stunning. Parking and valet were smooth for 300 guests.', who: 'Sneha & Arjun', event: 'Engagement', date: 'November 2025' },
        { text: 'Great food counters and a lovely bridal suite. Staff were patient through every change we asked for.', who: 'Meera & Dev', event: 'Wedding', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Is catering included in the venue price?', a: 'Catering is priced per plate. Outside caterers are allowed with a service fee.' },
        { q: 'How far in advance should we book?', a: 'We recommend six to nine months for peak wedding season, October to March.' },
        { q: 'Can we host the baraat and the pheras on different days?', a: 'Yes. Multi-day packages are available with separate function halls and lawn slots.' },
        { q: 'Is there parking for guests?', a: 'Yes, there is secure parking for around 150 cars plus valet service for large events.' }
      ]
    },
    {
      name: 'Lakeside Estate', type: 'Resort', city: 'Udaipur', state: 'Rajasthan', locality: 'Lake Pichola',
      rating: 4.8, reviews: 132, plate: 2600, rental: 380000, capacity: 500, featured: 8,
      features: ['Outdoor', 'Lawn', 'Poolside'], capacityText: 'Outdoor & poolside',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg',
      gallery: ['cat-venues.jpg', 'venue-lakeview.jpg', 'insp-decor.jpg', 'cat-decorators.jpg'],
      typeLabel: 'Boutique lakeside resort', rooms: 30, indoor: 200, outdoor: 500,
      about: 'Lakeside Estate is a small boutique resort with a private ghat, a sunset lawn and a glass pavilion for the mandap. It works well for intimate destination weddings of 200 to 400 guests.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Lawn', 'Swimming pool', 'AC banquet hall', 'Generator backup', 'Alcohol allowed', 'Boat jetty'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹30,000 service fee', 'Vegetarian, Jain and Continental menus available'],
      accommodationText: '30 lake-facing rooms and suites. Guests of 15 or more rooms get a block discount and airport pickup.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '200', outdoor: '150' },
        { label: 'Cocktail style', indoor: '250', outdoor: '500' },
        { label: 'Mandap area', indoor: '120', outdoor: '250' },
        { label: 'Lawn events', indoor: '—', outdoor: '500' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 150 guests', desc: 'Sunset lawn, decor basics, buffet dinner', price: 2600 },
        { name: 'Gold', guests: 'Up to 300 guests', desc: 'Glass pavilion, lakeside stage, boat welcome', price: 3400 },
        { name: 'Royal', guests: 'Up to 450 guests', desc: 'Full estate, private ghat dinner, suite stay', price: 4500 }
      ],
      guestReviews: [
        { text: 'The boat welcome for guests was such a special touch. The lake views are unreal.', who: 'Kritika & Sidharth', event: 'Wedding', date: 'February 2026' },
        { text: 'Small and calm. It felt like our own private resort for three days.', who: 'Mansi & Abhishek', event: 'Wedding', date: 'December 2025' },
        { text: 'Staff planned the sunset timing for the pheras perfectly.', who: 'Ruchi & Pranav', event: 'Wedding', date: 'November 2025' },
        { text: 'Rooms are lovely though limited, so book the room block early.', who: 'Sonal & Kunal', event: 'Engagement', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Can we have a lakeside dinner?', a: 'Yes. The private ghat area can host a seated dinner for up to 120 guests.' },
        { q: 'How many rooms are there?', a: 'There are 30 lake-facing rooms and suites. Guests of 15 or more rooms get a block discount.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of ₹30,000. In-house catering is also available.' },
        { q: 'How do guests reach the resort?', a: 'It is about 25 minutes from Udaipur airport and 10 minutes from the city centre.' }
      ]
    },
    {
      name: 'Samskara Poolside Resort', type: 'Resort', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.7, reviews: 188, plate: 1300, rental: 180000, capacity: 450, featured: 9,
      features: ['Poolside', 'Lawn', 'Indoor'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-lakeview.jpg',
      gallery: ['venue-lakeview.jpg', 'cat-venues.jpg', 'insp-decor.jpg', 'cat-djs.jpg'],
      typeLabel: 'Poolside resort', rooms: 36, indoor: 150, outdoor: 450,
      about: 'Samskara Poolside Resort is the pool-side wing on Amer Road. The lawn wraps around the pool, and a glass hall next to the deck seats 150 guests for the indoor rituals.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Swimming pool', 'Lawn', 'AC banquet hall', 'Generator backup', 'Alcohol allowed'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹15,000 service fee', 'Vegetarian, Jain and multi-cuisine menus available'],
      accommodationText: '36 pool-facing rooms on site. Guests of 15 or more rooms get a block rate, and the couple gets a complimentary room for the wedding night.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '150', outdoor: '250' },
        { label: 'Cocktail style', indoor: '200', outdoor: '450' },
        { label: 'Mandap area', indoor: '100', outdoor: '300' },
        { label: 'Lawn events', indoor: '—', outdoor: '450' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 180 guests', desc: 'Poolside lawn, decor basics, buffet dinner', price: 1300 },
        { name: 'Gold', guests: 'Up to 320 guests', desc: 'Poolside lawn and glass hall, mandap, DJ slot', price: 1700 },
        { name: 'Royal', guests: 'Up to 450 guests', desc: 'Full poolside wing, welcome drinks, suite stay', price: 2300 }
      ],
      guestReviews: [
        { text: 'Poolside photos came out lovely. The glass hall was a cool backup for the afternoon function.', who: 'Anjali & Dev', event: 'Wedding', date: 'January 2026' },
        { text: 'Rooms open right onto the lawn, so our family could relax between events.', who: 'Bhoomi & Karthik', event: 'Wedding', date: 'December 2025' },
        { text: 'Good food and a quick booking process. Clear on all charges.', who: 'Deepa & Vivek', event: 'Reception', date: 'November 2025' },
        { text: 'The pool lighting at night gave the sangeet a lovely look.', who: 'Falguni & Rakesh', event: 'Sangeet', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Can we use the pool during the event?', a: 'The pool stays closed during functions for guest safety. Decorative lighting on the water is allowed.' },
        { q: 'Is there an indoor backup for rain?', a: 'Yes. The glass hall next to the deck seats up to 150 guests.' },
        { q: 'Are rooms available for the wedding party?', a: 'Yes. There are 36 pool-facing rooms. Guests of 15 or more rooms get a block rate.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of ₹15,000. In-house catering is the default option.' }
      ]
    },
    {
      name: 'Mandap Grounds', type: 'Marriage Garden', city: 'Jodhpur', state: 'Rajasthan', locality: 'Ratanada',
      rating: 4.3, reviews: 54, plate: 550, rental: 45000, capacity: 1200, featured: 10,
      features: ['Outdoor', 'Lawn'], capacityText: 'Outdoor lawn',
      catering: ['Outside catering allowed'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'cat-decorators.jpg',
      gallery: ['cat-decorators.jpg', 'insp-mandap.jpg', 'venue-mogra.jpg', 'cat-venues.jpg'],
      typeLabel: 'Marriage garden & grounds', rooms: 0, indoor: 100, outdoor: 1200,
      about: 'Mandap Grounds is a large open ground in Ratanada with a covered mandap platform, a tented dining area and a side gate for the baraat. It is a budget-friendly choice for big weddings in Jodhpur.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Lawn', 'Mandap area', 'Tented dining area', 'Generator backup', 'Drinking water'],
      cateringPolicies: ['Outside caterers allowed with no service fee', 'Kitchen area with gas and water provided', 'Vegetarian, Jain and non-vegetarian menus allowed'],
      accommodationText: 'No rooms on site. Guest houses in Ratanada are a short walk away, and the venue team can share a list.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '—', outdoor: '1,200' },
        { label: 'Cocktail style', indoor: '—', outdoor: '1,500' },
        { label: 'Mandap area', indoor: '100', outdoor: '500' },
        { label: 'Lawn events', indoor: '—', outdoor: '1,200' },
        { label: 'Dining tent', indoor: '—', outdoor: '600' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 400 guests', desc: 'Ground, mandap platform, parking support', price: 550 },
        { name: 'Gold', guests: 'Up to 800 guests', desc: 'Full ground, dining tent, lights, bridal room', price: 750 },
        { name: 'Royal', guests: 'Up to 1,200 guests', desc: 'Full ground, two dining tents, generator, decor support', price: 1000 }
      ],
      guestReviews: [
        { text: 'We had 1,000 guests and the ground never felt small. Very good price for Jodhpur.', who: 'Laxmi & Mahendra', event: 'Wedding', date: 'December 2025' },
        { text: 'Simple venue and helpful owners. The dining tent was clean and well lit.', who: 'Sarita & Om', event: 'Wedding', date: 'November 2025' },
        { text: 'Good option if you want to bring your own caterer and decorator.', who: 'Kamla & Devi Singh', event: 'Reception', date: 'October 2025' },
        { text: 'Parking is on open ground outside the gate. Bus access is easy.', who: 'Hansa & Prakash', event: 'Wedding', date: 'September 2025' }
      ],
      faqs: [
        { q: 'Can we bring our own caterer?', a: 'Yes. Outside caterers are allowed with no service fee, and a kitchen area is provided.' },
        { q: 'Is there parking for buses?', a: 'Yes. The open ground outside the gate can hold buses and around 150 cars.' },
        { q: 'Is a DJ allowed?', a: 'Yes, up to 10 pm as per local rules.' },
        { q: 'Are rooms available?', a: 'No. Guest houses in Ratanada are nearby.' }
      ]
    },
    {
      name: 'City Banquet Hall', type: 'Banquet Hall', city: 'Delhi NCR', state: 'Delhi', locality: '',
      rating: 4.4, reviews: 67, plate: 600, rental: 70000, capacity: 500, featured: 11,
      features: ['Indoor', 'AC Hall'], capacityText: 'Indoor, AC hall',
      catering: ['In-house catering'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-djs.jpg',
      gallery: ['cat-djs.jpg', 'venue-crystal.jpg', 'insp-decor.jpg', 'cat-venues.jpg'],
      typeLabel: 'City banquet hall', rooms: 0, indoor: 500, outdoor: 0,
      about: 'City Banquet Hall is an air-conditioned hall in central Delhi with a pillar-free floor, a raised stage and a separate buffet area. It is a simple and affordable pick for city weddings and receptions.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'AC banquet hall', 'Stage', 'Generator backup', 'Dressing rooms', 'Lift access'],
      cateringPolicies: ['In-house catering by the hall kitchen', 'Vegetarian menus only', 'Outside cake and sweets allowed'],
      accommodationText: 'No rooms on site. Hotels in central Delhi are within 2 km, and the venue team can share booking contacts.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '500', outdoor: '—' },
        { label: 'Cocktail style', indoor: '600', outdoor: '—' },
        { label: 'Mandap area', indoor: '200', outdoor: '—' },
        { label: 'Lawn events', indoor: '—', outdoor: '—' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 200 guests', desc: 'Hall, stage, basic decor, buffet dinner', price: 600 },
        { name: 'Gold', guests: 'Up to 350 guests', desc: 'Full hall, theme decor, sound and lights', price: 850 },
        { name: 'Royal', guests: 'Up to 500 guests', desc: 'Full hall, extra counters, bridal room decor', price: 1200 }
      ],
      guestReviews: [
        { text: 'Clean hall and good food at a fair price. Worked well for our reception.', who: 'Komal & Sahil', event: 'Reception', date: 'January 2026' },
        { text: 'The hall is easy to reach by metro. Guests liked the central location.', who: 'Nidhi & Akash', event: 'Wedding', date: 'December 2025' },
        { text: 'Staff were quick with the stage setup and sound check.', who: 'Ritika & Mohit', event: 'Engagement', date: 'November 2025' },
        { text: 'Budget friendly for 400 guests in Delhi. Parking is limited on weekends.', who: 'Seema & Raj', event: 'Wedding', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Is non-vegetarian food served?', a: 'No. The hall kitchen serves vegetarian food only.' },
        { q: 'Is there a bridal room?', a: 'Yes. A bridal room with a dressing area is included in every package.' },
        { q: 'How much parking is there?', a: 'Around 40 cars in the basement. Valet parking can be arranged on request.' },
        { q: 'Is alcohol allowed?', a: 'Yes, alcohol is allowed in the hall. The venue team can arrange the bar setup.' }
      ]
    },
    {
      name: 'Beachside Mandap Resort', type: 'Destination Wedding Venue', city: 'Goa', state: 'Goa', locality: 'Candolim',
      rating: 4.6, reviews: 89, plate: 2800, rental: 400000, capacity: 400, featured: 12,
      features: ['Outdoor', 'Poolside', 'Lawn'], capacityText: 'Beachside & poolside',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-decorators.jpg',
      gallery: ['cat-decorators.jpg', 'cat-venues.jpg', 'insp-mandap.jpg', 'venue-lakeview.jpg'],
      typeLabel: 'Beachside resort', rooms: 24, indoor: 100, outdoor: 400,
      about: 'Beachside Mandap Resort in Candolim has a private beach stretch for the mandap, a poolside lawn for sangeet and a covered pavilion for the afternoon function. The resort plans beach weddings with local vendors all year.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Private beach access', 'Swimming pool', 'Lawn', 'Generator backup', 'Alcohol allowed', 'Dressing rooms'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹35,000 service fee', 'Vegetarian, Jain and Goan seafood menus available'],
      accommodationText: '24 sea-facing rooms and villas on site. Guests of 15 or more rooms get a block discount and airport transfers.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '100', outdoor: '—' },
        { label: 'Cocktail style', indoor: '120', outdoor: '400' },
        { label: 'Mandap area', indoor: '80', outdoor: '250' },
        { label: 'Lawn events', indoor: '—', outdoor: '400' },
        { label: 'Beach dinners', indoor: '—', outdoor: '150' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 150 guests', desc: 'Poolside lawn, decor basics, buffet dinner', price: 2800 },
        { name: 'Gold', guests: 'Up to 280 guests', desc: 'Beach mandap, poolside sangeet, live band slot', price: 3600 },
        { name: 'Royal', guests: 'Up to 400 guests', desc: 'Private beach wedding, full resort, suite stay', price: 4800 }
      ],
      guestReviews: [
        { text: 'Pheras on the beach at sunset. Our families still say it was the best wedding ever.', who: 'Aditi & Neil', event: 'Wedding', date: 'February 2026' },
        { text: 'The resort team arranged everything from permits to local music. Very smooth.', who: 'Naina & Arjun', event: 'Wedding', date: 'January 2026' },
        { text: 'Goan seafood counter at the reception was a big hit with guests.', who: 'Pia & Kabir', event: 'Reception', date: 'December 2025' },
        { text: 'Rooms are limited, so book the block early. The beach is clean and private.', who: 'Tara & Rohan', event: 'Wedding', date: 'November 2025' }
      ],
      faqs: [
        { q: 'When is the beach wedding season in Goa?', a: 'October to May is the best time. The resort hosts weddings in the monsoon too, using the covered pavilion.' },
        { q: 'Are rooms available for guests?', a: 'Yes. There are 24 sea-facing rooms and villas. Guests of 15 or more rooms get a block discount.' },
        { q: 'Is alcohol allowed?', a: 'Yes. Alcohol is allowed at the resort. The team can arrange a bar menu.' },
        { q: 'Can we bring our own decorator?', a: 'Yes. Outside decorators are allowed. The resort also has an in-house decor team.' }
      ]
    },
    {
      name: 'Sunset Shore Resort', type: 'Resort', city: 'Goa', state: 'Goa', locality: 'Anjuna',
      rating: 4.5, reviews: 72, plate: 2400, rental: 320000, capacity: 300, featured: 13,
      features: ['Outdoor', 'Poolside', 'Indoor'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg',
      gallery: ['cat-venues.jpg', 'insp-decor.jpg', 'venue-lakeview.jpg', 'cat-djs.jpg'],
      typeLabel: 'Beach resort', rooms: 32, indoor: 120, outdoor: 300,
      about: 'Sunset Shore Resort sits on a small cliff in Anjuna with a sunset pool deck, a garden lawn and a sea-view hall. It is a good fit for a three-day destination wedding with sangeet, haldi and pheras.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Sunset pool deck', 'Lawn', 'AC banquet hall', 'Generator backup', 'Alcohol allowed'],
      cateringPolicies: ['In-house catering by the resort kitchen', 'Outside caterers allowed with a ₹30,000 service fee', 'Vegetarian, Jain and Goan menus available'],
      accommodationText: '32 rooms and cottages with sea or garden views. A block booking discount applies for guests of 15 or more rooms.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '120', outdoor: '150' },
        { label: 'Cocktail style', indoor: '150', outdoor: '300' },
        { label: 'Mandap area', indoor: '80', outdoor: '200' },
        { label: 'Lawn events', indoor: '—', outdoor: '300' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 120 guests', desc: 'Garden lawn, decor basics, buffet dinner', price: 2400 },
        { name: 'Gold', guests: 'Up to 220 guests', desc: 'Pool deck sangeet, lawn mandap, live music slot', price: 3100 },
        { name: 'Royal', guests: 'Up to 300 guests', desc: 'Full resort, sunset pheras, suite stay', price: 4200 }
      ],
      guestReviews: [
        { text: 'The cliff view during the pheras was something else. Guests loved the sunset.', who: 'Gauri & Ishaan', event: 'Wedding', date: 'January 2026' },
        { text: 'Three days, three venues inside one resort. Very easy for everyone.', who: 'Mira & Veer', event: 'Wedding', date: 'December 2025' },
        { text: 'Cottages were spacious and the staff were warm throughout.', who: 'Nisha & Aryan', event: 'Wedding', date: 'November 2025' },
        { text: 'Anjuna is a bit far from the airport, but the resort arranged cabs for guests.', who: 'Riya & Karan', event: 'Sangeet', date: 'October 2025' }
      ],
      faqs: [
        { q: 'How far is the resort from Goa airport?', a: 'It is about 50 minutes by road. The resort can arrange airport transfers for guests.' },
        { q: 'Is there a backup for rain?', a: 'Yes. The sea-view hall seats up to 120 guests and is used during rain.' },
        { q: 'Can outsiders stay at the resort?', a: 'The rooms are open to all guests. A block booking discount applies for 15 or more rooms.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of ₹30,000.' }
      ]
    },
    {
      name: 'Khaas Courtyard Haveli', type: 'Destination Wedding Venue', city: 'Jodhpur', state: 'Rajasthan', locality: 'Old City',
      rating: 4.8, reviews: 118, plate: 1900, rental: 280000, capacity: 250, featured: 14,
      features: ['Outdoor', 'Indoor', 'AC Hall'], capacityText: 'Courtyard & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-heritage.jpg',
      gallery: ['venue-heritage.jpg', 'insp-mandap.jpg', 'insp-decor.jpg', 'cat-decorators.jpg'],
      typeLabel: 'Courtyard haveli', rooms: 18, indoor: 150, outdoor: 250,
      about: 'Khaas Courtyard Haveli is a 150-year-old haveli in the old city with a blue-walled courtyard, stone jharokhas and a rooftop with a view of Mehrangarh Fort. It hosts one wedding at a time, so the space feels private.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Courtyard', 'Rooftop terrace', 'AC banquet hall', 'Generator backup', 'Alcohol allowed'],
      cateringPolicies: ['In-house catering with Marwari and Rajasthani menus', 'Outside caterers allowed with a ₹25,000 service fee', 'Vegetarian, Jain and non-vegetarian menus available'],
      accommodationText: '18 heritage rooms and suites on site. Guests of 12 or more rooms get a block discount, and the couple gets a complimentary fort-view suite.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '150', outdoor: '120' },
        { label: 'Cocktail style', indoor: '180', outdoor: '250' },
        { label: 'Mandap area', indoor: '100', outdoor: '150' },
        { label: 'Lawn events', indoor: '—', outdoor: '200' },
        { label: 'Rooftop dinners', indoor: '—', outdoor: '80' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 100 guests', desc: 'Courtyard, decor basics, Marwari buffet', price: 1900 },
        { name: 'Gold', guests: 'Up to 180 guests', desc: 'Courtyard and rooftop, fort-view dinner, folk music', price: 2400 },
        { name: 'Royal', guests: 'Up to 250 guests', desc: 'Full haveli, royal décor, heritage suite stay', price: 3200 }
      ],
      guestReviews: [
        { text: 'The blue courtyard with marigold decor was stunning. Photos look like a magazine.', who: 'Ayesha & Varun', event: 'Wedding', date: 'February 2026' },
        { text: 'Dinner on the rooftop with the fort lit up behind us. Unforgettable.', who: 'Gargi & Dhruv', event: 'Wedding', date: 'January 2026' },
        { text: 'One wedding at a time means full privacy. Staff felt like family.', who: 'Juhi & Madhav', event: 'Wedding', date: 'December 2025' },
        { text: 'Parking is small in the old city, so guests used the arranged shuttle.', who: 'Lavanya & Rohit', event: 'Engagement', date: 'November 2025' }
      ],
      faqs: [
        { q: 'Can we host two weddings on the same day?', a: 'No. The haveli hosts one event at a time, so the courtyard and rooftop stay private to your family.' },
        { q: 'Is there parking in the old city?', a: 'There is limited parking for 25 cars. The team arranges a shuttle from a nearby lot for bigger events.' },
        { q: 'Are rooms available for guests?', a: 'Yes. There are 18 heritage rooms and suites. Guests of 12 or more rooms get a block discount.' },
        { q: 'Is outside catering allowed?', a: 'Yes, with a service fee of ₹25,000. In-house Marwari catering is also available.' }
      ]
    },
    {
      name: 'Ajit Heritage Palace', type: 'Palace', city: 'Jodhpur', state: 'Rajasthan', locality: 'Old City',
      rating: 4.7, reviews: 95, plate: 2500, rental: 320000, capacity: 350, featured: 15,
      features: ['Indoor', 'Outdoor', 'Lawn', 'AC Hall'], capacityText: 'Indoor & outdoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'insp-decor.jpg',
      gallery: ['insp-decor.jpg', 'venue-heritage.jpg', 'insp-mandap.jpg', 'cat-venues.jpg'],
      typeLabel: 'Heritage palace', rooms: 28, indoor: 250, outdoor: 350,
      about: 'Ajit Heritage Palace is a palace hotel near the old city with sandstone halls, a lawn and a grand entry gate for the baraat. The banquet hall has painted ceilings and seats 250 guests in comfort.',
      venueFacilities: ['Parking', 'Bridal room', 'Decoration support', 'Palace hall', 'Lawn', 'AC banquet hall', 'Swimming pool', 'Generator backup', 'Alcohol allowed'],
      cateringPolicies: ['In-house catering with royal Rajasthani and multi-cuisine menus', 'Outside caterers allowed with a ₹30,000 service fee', 'Vegetarian and Jain menus available on request'],
      accommodationText: '28 regal rooms and suites on site. Guests of 15 or more rooms get a block discount and a complimentary airport pickup.',
      capacityRows: [
        { label: 'Banquet seating', indoor: '250', outdoor: '200' },
        { label: 'Cocktail style', indoor: '300', outdoor: '350' },
        { label: 'Mandap area', indoor: '150', outdoor: '250' },
        { label: 'Lawn events', indoor: '—', outdoor: '350' }
      ],
      packages: [
        { name: 'Silver', guests: 'Up to 150 guests', desc: 'Palace hall, décor basics, buffet dinner', price: 2500 },
        { name: 'Gold', guests: 'Up to 250 guests', desc: 'Hall and lawn, royal décor, folk dance slot', price: 3200 },
        { name: 'Royal', guests: 'Up to 350 guests', desc: 'Full palace, baraat band, suite stay for the couple', price: 4200 }
      ],
      guestReviews: [
        { text: 'The painted ceiling in the hall is beautiful. The baraat entry through the gate was grand.', who: 'Anu & Shakti', event: 'Wedding', date: 'January 2026' },
        { text: 'Rooms were like a museum, in a good way. Guests loved staying at the palace.', who: 'Bharti & Jagat', event: 'Wedding', date: 'December 2025' },
        { text: 'Food was rich and the Rajasthani thali counters were well managed.', who: 'Dipti & Yashwant', event: 'Reception', date: 'November 2025' },
        { text: 'Good venue for a royal theme. Book early for wedding season.', who: 'Ekta & Prithvi', event: 'Wedding', date: 'October 2025' }
      ],
      faqs: [
        { q: 'Is alcohol allowed at the palace?', a: 'Yes. Alcohol is allowed. The venue team can arrange the bar setup.' },
        { q: 'Can guests stay at the palace?', a: 'Yes. There are 28 rooms and suites. Guests of 15 or more rooms get a block discount.' },
        { q: 'Is there parking for large events?', a: 'Yes. There is parking for around 100 cars plus a separate area for buses.' },
        { q: 'Can we use the lawn for the mandap?', a: 'Yes. The lawn hosts the mandap for up to 250 guests, with the hall as a rain backup.' }
      ]
    }
  ];

  /* Photo count and URL slug come from the gallery list. */
  VENUES.forEach(function (v) {
    v.slug = v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    v.photos = v.gallery.length;
  });

  window.WD_VENUES = VENUES;
})();
