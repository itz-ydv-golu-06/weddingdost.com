/* All Vendors page data: categories, service groups and the vendor list. Vendors come from Supabase. */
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

  /* No sample vendors. Real vendors load from Supabase (vendors table). */
  window.WD_VENDORS = [];

  /* One URL slug per vendor, made from the name (for example vendors/profile/?vendor=my-vendor). */
  window.WD_VENDORS.forEach(function (v) {
    var s = v.name;
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    v.slug = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  });

  /* Pages of 6 cards, like the design. */
  window.WD_VENDOR_PAGE_SIZE = 6;

  /* City tiles shown in the "Vendors in your city" strip. Counts come from real vendor data. */
  window.WD_VENDOR_CITIES = [
    { name: 'Jaipur', img: 'venue-mogra.jpg' },
    { name: 'Delhi NCR', img: 'venue-crystal.jpg' },
    { name: 'Mumbai', img: 'venue-lakeview.jpg' },
    { name: 'Udaipur', img: 'venue-lakeview.jpg' },
    { name: 'Jodhpur', img: 'venue-heritage.jpg' },
    { name: 'Bengaluru', img: 'venue-crystal.jpg' },
    { name: 'Hyderabad', img: 'venue-mogra.jpg' },
    { name: 'Chandigarh', img: 'venue-heritage.jpg' },
    { name: 'Goa', img: 'cat-venues.jpg' },
    { name: 'Kolkata', img: 'venue-crystal.jpg' }
  ];
})();
