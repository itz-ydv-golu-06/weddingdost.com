/* Fixed property option lists. Businesses pick from these lists in the dashboard.
   Couples see the picked options on the property and vendor pages. */
(function () {
  'use strict';

  window.WD_PROPERTY_OPTIONS = [
    {
      title: '1. Guest capacity',
      groups: [
        { key: 'guests', label: 'Guests', options: [
          '0–50 Guests', '50–100 Guests', '100–200 Guests', '200–300 Guests', '300–500 Guests',
          '500–750 Guests', '750–1,000 Guests', '1,000–1,500 Guests', '1,500–2,000 Guests',
          '2,000–3,000 Guests', '3,000+ Guests'
        ] }
      ]
    },
    {
      title: '2. Venue features',
      groups: [
        { key: 'venue_features', label: 'Venue features', options: [
          'Indoor', 'Outdoor', 'Indoor & Outdoor', 'Banquet Hall', 'Marriage Garden',
          'Wedding Lawn', 'Rooftop', 'Poolside', 'Beachside', 'Farmhouse',
          'Palace / Heritage Property', 'Resort', 'Hotel', 'Destination Wedding Venue',
          'Convention Centre', 'Open Terrace', 'AC Hall', 'Non-AC Hall',
          'Multiple Event Spaces', 'Separate Spaces for Different Functions'
        ] }
      ]
    },
    {
      title: '3. Catering',
      groups: [
        { key: 'catering_availability', label: 'Catering availability', options: [
          'In-house Catering', 'Outside Catering Allowed', 'Both In-house & Outside Catering', 'No Catering Available'
        ] },
        { key: 'food_options', label: 'Food options', options: [
          'Vegetarian', 'Non-Vegetarian', 'Jain Food Available', 'Vegan', 'Pure Vegetarian', 'Multi-Cuisine'
        ] },
        { key: 'catering_services', label: 'Catering services', options: [
          'Buffet', 'Plated Service', 'Live Food Counters', 'Customised Menu', 'Welcome Drinks',
          'Dessert Counter', 'Midnight Snacks'
        ] }
      ]
    },
    {
      title: '4. Accommodation',
      groups: [
        { key: 'accommodation', label: 'Accommodation', options: [
          'Rooms Available', 'Guest Accommodation', 'Bridal Suite', 'Groom Suite',
          'Family Accommodation', 'Luxury Rooms', 'Standard Rooms', 'Dormitory Available',
          'Nearby Hotels', 'Complimentary Stay', 'Accommodation Packages', 'No Accommodation'
        ] }
      ]
    },
    {
      title: '5. Other facilities',
      groups: [
        { key: 'basic_facilities', label: 'Basic facilities', options: [
          'Parking', 'Valet Parking', 'Power Backup', 'Generator', 'Air Conditioning',
          'Wi-Fi', 'Lift / Elevator', 'Wheelchair Accessibility', 'Security',
          'CCTV Surveillance', 'Fire Safety'
        ] },
        { key: 'wedding_facilities', label: 'Wedding facilities', options: [
          'Bridal Room', 'Groom Room', 'Green Room', 'Decoration', 'In-house Decoration',
          'Outside Decorators Allowed', 'DJ Allowed', 'Live Music Allowed', 'Dance Floor',
          'Stage Setup', 'Mandap Setup', 'Lighting & Sound',
          'Fireworks Allowed (subject to applicable permissions)', 'Baraat Entry',
          'Ghodi Entry', 'Separate Dining Area'
        ] },
        { key: 'additional_facilities', label: 'Additional facilities', options: [
          'Swimming Pool', 'Garden', 'Photography Areas', 'Kids Play Area', 'Pet Friendly',
          'Alcohol Allowed', 'Outside Alcohol Allowed', 'Liquor Licence Available',
          'Kitchen Available', 'Changing Rooms'
        ] }
      ]
    },
    {
      title: '6. Rating',
      groups: [
        { key: 'rating', label: 'Rating', single: true, options: [
          '5 Stars', '4+ Stars', '3+ Stars', '2+ Stars', '1+ Stars'
        ] }
      ]
    }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* All option strings in one flat list. */
  window.WD_propertyOptionAll = function () {
    var out = [];
    window.WD_PROPERTY_OPTIONS.forEach(function (sec) {
      sec.groups.forEach(function (g) { g.options.forEach(function (o) { out.push(o); }); });
    });
    return out;
  };

  /* HTML checkboxes for the vendor dashboard. */
  window.WD_propertyOptionInputs = function (selected) {
    var picked = {};
    (Array.isArray(selected) ? selected : []).forEach(function (o) { picked[o] = true; });
    return window.WD_PROPERTY_OPTIONS.map(function (sec, si) {
      var groups = sec.groups.map(function (g) {
        var type = g.single ? 'radio' : 'checkbox';
        var items = g.options.map(function (o, oi) {
          var id = 'po-' + si + '-' + g.key + '-' + oi;
          return '<label class="vd-opt" for="' + id + '">' +
            '<input type="' + type + '" id="' + id + '" name="' + esc(g.key) + '" value="' + esc(o) + '"' +
            ' data-prop-option="' + esc(g.key) + '"' + (picked[o] ? ' checked' : '') + ' />' +
            '<span>' + esc(o) + '</span></label>';
        }).join('');
        return '<div class="vd-opt-group">' +
          '<h4>' + esc(g.label) + '</h4>' +
          '<div class="vd-opt-list">' + items + '</div>' +
        '</div>';
      }).join('');
      return '<section class="vd-opt-sec">' +
        '<h3>' + esc(sec.title) + '</h3>' + groups +
      '</section>';
    }).join('');
  };

  /* HTML read-only chips grouped by section, for public pages. */
  window.WD_propertyOptionView = function (selected) {
    var picked = {};
    (Array.isArray(selected) ? selected : []).forEach(function (o) { picked[o] = true; });
    var html = '';
    window.WD_PROPERTY_OPTIONS.forEach(function (sec) {
      var groups = '';
      sec.groups.forEach(function (g) {
        var on = g.options.filter(function (o) { return picked[o]; });
        if (!on.length) return;
        groups += '<div class="wd-pot-group">' +
          '<h4>' + esc(g.label) + '</h4>' +
          '<ul class="wd-pot-list">' + on.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
        '</div>';
      });
      if (groups) html += '<section class="wd-pot-sec"><h3>' + esc(sec.title) + '</h3>' + groups + '</section>';
    });
    return html;
  };
})();
