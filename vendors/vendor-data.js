/* All Vendors page data: categories, service groups and the sample vendor list. */
(function () {
  'use strict';

  window.WD_VENDOR_GROUPS = [
    {
      title: 'Wedding Venues', seeAll: '../venues/',
      items: [
        { label: 'Banquet Halls', note: 'Grand halls for 300+ guests', img: 'venue-crystal.jpg', href: '../venues/' },
        { label: 'Marriage Gardens', note: 'Open lawns and garden stages', img: 'venue-mogra.jpg', href: '../venues/' },
        { label: 'Resorts', note: 'Lakeside and poolside stays', img: 'venue-lakeview.jpg', href: '../venues/' },
        { label: 'Palaces', note: 'Heritage venues in Rajasthan', img: 'venue-heritage.jpg', href: '../venues/' }
      ]
    },
    {
      title: 'Photography & Videography', seeAll: 'all/?category=Photographers',
      items: [
        { label: 'Wedding Photographers', note: 'Candid and traditional coverage', img: 'vendor-photographer.jpg', href: 'all/?category=Photographers' },
        { label: 'Cinematographers', note: 'Cinematic wedding films', img: 'insp-photography.jpg', href: 'all/?category=Cinematographers' },
        { label: 'Pre-Wedding Photographers', note: 'Couple shoots on location', img: 'cat-photographers.jpg', href: 'all/?category=Photographers' },
        { label: 'Drone Photography', note: 'Aerial coverage for venues', img: 'story-ananya.jpg', href: 'all/?category=Cinematographers' }
      ]
    },
    {
      title: 'Bridal Makeup & Beauty', seeAll: 'all/?category=Makeup',
      items: [
        { label: 'Bridal Makeup Artists', note: 'HD and airbrush bridal looks', img: 'vendor-makeup.jpg', href: 'all/?category=Makeup' },
        { label: 'Makeup Studios', note: 'Bridal and party makeovers', img: 'cat-makeup.jpg', href: 'all/?category=Makeup' },
        { label: 'Hairstylists', note: 'Bridal hair and styling', img: 'insp-bridal.jpg', href: 'all/?category=Hairstylists' },
        { label: 'Mehndi Artists', note: 'Traditional and modern henna', img: 'cat-mehndi.jpg', href: 'all/?category=Mehndi' }
      ]
    },
    {
      title: 'Wedding Planning & Decoration', seeAll: 'all/?category=Planners',
      items: [
        { label: 'Wedding Planners', note: 'End-to-end wedding management', img: 'cat-planners.jpg', href: 'all/?category=Planners' },
        { label: 'Decorators', note: 'Mandap and venue decor', img: 'vendor-decorator.jpg', href: 'all/?category=Decorators' },
        { label: 'Floral Designers', note: 'Seasonal flower styling', img: 'insp-decor.jpg', href: 'all/?category=Decorators' },
        { label: 'Stage Decorators', note: 'Sangeet and reception stages', img: 'insp-mandap.jpg', href: 'all/?category=Decorators' }
      ]
    },
    {
      title: 'Music & Entertainment', seeAll: 'all/?category=DJs',
      items: [
        { label: 'DJs', note: 'Sangeet and reception playlists', img: 'cat-djs.jpg', href: 'all/?category=DJs' },
        { label: 'Live Bands', note: 'Dhol, brass and live sets', img: 'vendor-decorator.jpg', href: 'all/?category=DJs' },
        { label: 'Wedding Singers', note: 'Classic and folk singers', img: 'story-meera.jpg', href: '../coming-soon/' },
        { label: 'Choreographers', note: 'Sangeet dance routines', img: 'insp-photography.jpg', href: '../coming-soon/' }
      ]
    },
    {
      title: 'Food & Catering', seeAll: 'all/?category=Caterers',
      items: [
        { label: 'Wedding Caterers', note: 'Multi-cuisine buffets', img: 'vendor-caterer.jpg', href: 'all/?category=Caterers' },
        { label: 'Cake Designers', note: 'Custom wedding cakes', img: 'cat-caterers.jpg', href: '../coming-soon/' },
        { label: 'Wedding Food Services', note: 'Live counters and chaat', img: 'cat-caterers.jpg', href: 'all/?category=Caterers' },
        { label: 'Beverage Bars', note: 'Mocktail and juice counters', img: 'vendor-caterer.jpg', href: '../coming-soon/' }
      ]
    },
    {
      title: 'Bridal & Groom Shopping', seeAll: '../coming-soon/',
      items: [
        { label: 'Bridal Lehengas', note: 'Designer bridal wear', img: 'cat-bridal.jpg', href: '../coming-soon/' },
        { label: 'Wedding Sarees', note: 'Banarasi and Kanjivaram', img: 'insp-bridal.jpg', href: '../coming-soon/' },
        { label: 'Sherwanis', note: 'Tailored groom wear', img: 'insp-outfits.jpg', href: '../coming-soon/' },
        { label: 'Jewellery', note: 'Bridal sets and kundan', img: 'cat-jewellery.jpg', href: '../coming-soon/' }
      ]
    },
    {
      title: 'Other Wedding Services', seeAll: '../coming-soon/',
      items: [
        { label: 'Invitations', note: 'Printed and e-cards', img: 'cat-planners.jpg', href: '../coming-soon/' },
        { label: 'Pandits', note: 'Ceremony priests', img: 'insp-mandap.jpg', href: '../coming-soon/' },
        { label: 'Transportation', note: 'Baraat cars and buses', img: 'hero.jpg', href: '../coming-soon/' },
        { label: 'Wedding Content Creators', note: 'Reels and social stories', img: 'insp-mehndi.jpg', href: '../coming-soon/' }
      ]
    }
  ];

  window.WD_VENDOR_CATEGORIES = [
    { slug: 'Photographers', label: 'Photographer', img: 'vendor-photographer.jpg' },
    { slug: 'Cinematographers', label: 'Cinematographer', img: 'insp-photography.jpg' },
    { slug: 'Makeup', label: 'Makeup Artist', img: 'vendor-makeup.jpg' },
    { slug: 'Hairstylists', label: 'Hairstylist', img: 'cat-makeup.jpg' },
    { slug: 'Mehndi', label: 'Mehndi Artist', img: 'cat-mehndi.jpg' },
    { slug: 'Decorators', label: 'Decorator', img: 'vendor-decorator.jpg' },
    { slug: 'Planners', label: 'Wedding Planner', img: 'cat-planners.jpg' },
    { slug: 'Caterers', label: 'Caterer', img: 'vendor-caterer.jpg' },
    { slug: 'DJs', label: 'DJ & Live Band', img: 'cat-djs.jpg' }
  ];

  /* Sample data for the All Vendors page. */
  window.WD_VENDORS = [
    { name: 'Lumi\u00E8re Frames', category: 'Photographers', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 75000, unit: '', rating: 4.9, reviews: 212, verified: true },
    { name: 'Glow by Ananya', category: 'Makeup', city: 'Mumbai', loc: 'Mumbai, Maharashtra', price: 40000, unit: '', rating: 4.8, reviews: 148, verified: true },
    { name: 'Mandap & Co.', category: 'Decorators', city: 'Udaipur', loc: 'Udaipur, Rajasthan', price: 120000, unit: '', rating: 4.9, reviews: 96, verified: true },
    { name: 'Saffron Kitchen', category: 'Caterers', city: 'Delhi NCR', loc: 'New Delhi', price: 800, unit: 'per plate', rating: 4.7, reviews: 310, verified: true },
    { name: 'Reel Story Studio', category: 'Cinematographers', city: 'Jodhpur', loc: 'Jodhpur, Rajasthan', price: 90000, unit: '', rating: 4.8, reviews: 121, verified: true },
    { name: 'Dhol & Dhun Live', category: 'DJs', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 65000, unit: '', rating: 4.6, reviews: 74, verified: true },
    { name: 'Candid Circle', category: 'Photographers', city: 'Delhi NCR', loc: 'New Delhi', price: 55000, unit: '', rating: 4.7, reviews: 165, verified: true },
    { name: 'Golden Hour Lens', category: 'Photographers', city: 'Goa', loc: 'Goa', price: 100000, unit: '', rating: 4.9, reviews: 88, verified: true },
    { name: 'Bridal Blush Studio', category: 'Makeup', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 25000, unit: '', rating: 4.9, reviews: 233, verified: true },
    { name: 'Mehendi & Muse', category: 'Mehndi', city: 'Udaipur', loc: 'Udaipur, Rajasthan', price: 8000, unit: '', rating: 4.8, reviews: 102, verified: true },
    { name: 'Hair & Hue Salon', category: 'Hairstylists', city: 'Hyderabad', loc: 'Hyderabad, Telangana', price: 12000, unit: '', rating: 4.6, reviews: 58, verified: true },
    { name: 'Shubh Events Planners', category: 'Planners', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 150000, unit: '', rating: 4.8, reviews: 87, verified: true },
    { name: 'Pheras Films', category: 'Cinematographers', city: 'Udaipur', loc: 'Udaipur, Rajasthan', price: 105000, unit: '', rating: 4.9, reviews: 110, verified: true },
    { name: 'Petal & Rouge', category: 'Makeup', city: 'Delhi NCR', loc: 'New Delhi', price: 35000, unit: '', rating: 4.8, reviews: 176, verified: true },
    { name: 'Henna by Nusrat', category: 'Mehndi', city: 'Hyderabad', loc: 'Hyderabad, Telangana', price: 9500, unit: '', rating: 4.9, reviews: 141, verified: true },
    { name: 'Royal Mandap Decorators', category: 'Decorators', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 100000, unit: '', rating: 4.7, reviews: 78, verified: true },
    { name: 'Spice Route Caterers', category: 'Caterers', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 950, unit: 'per plate', rating: 4.8, reviews: 194, verified: true },
    { name: 'Marigold Weddings', category: 'Planners', city: 'Delhi NCR', loc: 'New Delhi', price: 110000, unit: '', rating: 4.7, reviews: 64, verified: true },
    { name: 'Beat Box DJs', category: 'DJs', city: 'Delhi NCR', loc: 'New Delhi', price: 35000, unit: '', rating: 4.7, reviews: 69, verified: true },
    { name: 'Frames by Kabeer', category: 'Photographers', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 60000, unit: '', rating: 4.8, reviews: 134, verified: true },
    { name: 'Aura Bridal Studio', category: 'Makeup', city: 'Chandigarh', loc: 'Chandigarh, Punjab', price: 30000, unit: '', rating: 4.7, reviews: 102, verified: false },
    { name: 'Blossom Events Decor', category: 'Decorators', city: 'Mumbai', loc: 'Mumbai, Maharashtra', price: 95000, unit: '', rating: 4.6, reviews: 52, verified: false },
    { name: 'The Feast Company', category: 'Caterers', city: 'Mumbai', loc: 'Mumbai, Maharashtra', price: 1100, unit: 'per plate', rating: 4.7, reviews: 163, verified: false },
    { name: 'Skyline Aerial Works', category: 'Cinematographers', city: 'Goa', loc: 'Goa', price: 45000, unit: '', rating: 4.6, reviews: 49, verified: false },
    { name: 'Crown & Curl Studio', category: 'Hairstylists', city: 'Kolkata', loc: 'Kolkata, West Bengal', price: 15000, unit: '', rating: 4.5, reviews: 37, verified: false },
    { name: 'Brass & Beats Live', category: 'DJs', city: 'Kolkata', loc: 'Kolkata, West Bengal', price: 55000, unit: '', rating: 4.6, reviews: 41, verified: false },
    { name: 'Shutter Stories', category: 'Photographers', city: 'Bengaluru', loc: 'Bengaluru, Karnataka', price: 52000, unit: '', rating: 4.8, reviews: 121, verified: false },
    { name: 'Phool Mandap Decor', category: 'Decorators', city: 'Jaipur', loc: 'Jaipur, Rajasthan', price: 150000, unit: '', rating: 4.8, reviews: 139, verified: true }
  ];

  /* One URL slug per vendor, made from the name (for example vendors/profile/?vendor=lumiere-frames). */
  window.WD_VENDORS.forEach(function (v) {
    var s = v.name;
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    v.slug = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  });

  /* Pages of 6 cards, like the design. */
  window.WD_VENDOR_PAGE_SIZE = 6;

  /* Sample city counts and tile photos shown in the "Vendors in your city" strip. */
  window.WD_VENDOR_CITIES = [
    { name: 'Jaipur', count: 120, img: 'venue-mogra.jpg' },
    { name: 'Delhi NCR', count: 210, img: 'venue-crystal.jpg' },
    { name: 'Mumbai', count: 185, img: 'venue-lakeview.jpg' },
    { name: 'Udaipur', count: 90, img: 'venue-lakeview.jpg' },
    { name: 'Jodhpur', count: 64, img: 'venue-heritage.jpg' },
    { name: 'Bengaluru', count: 140, img: 'venue-crystal.jpg' },
    { name: 'Hyderabad', count: 110, img: 'venue-mogra.jpg' },
    { name: 'Chandigarh', count: 58, img: 'venue-heritage.jpg' },
    { name: 'Goa', count: 75, img: 'cat-venues.jpg' },
    { name: 'Kolkata', count: 95, img: 'venue-crystal.jpg' }
  ];
})();
