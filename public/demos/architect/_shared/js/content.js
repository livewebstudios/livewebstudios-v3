/* NHA three demos: the copy deck as one object, window.NHA.
   One deck for all three demos so Noah compares design, not wording.
   Critical text (H1, nav, eyebrow, service names, phone) is also written into each page's HTML.
   Items still to confirm with Noah are flagged with confirm:true. They are never shown as flags on the page. */
(function () {
  'use strict';

  var IMG = '../_shared/img/';

  /* The 13 real NHA photos. Only Bergenfield has a known town and project type. */
  function photo(slug, w, h, alt, caption) {
    var mid = Math.min(800, w);
    return {
      slug: slug,
      alt: alt,
      caption: caption || null,
      w: w,
      h: h,
      src: IMG + slug + '-1600.jpg',
      srcMid: IMG + slug + '-800.jpg',
      srcSmall: IMG + slug + '-400.jpg',
      srcset: IMG + slug + '-400.jpg 400w, ' + IMG + slug + '-800.jpg ' + mid + 'w, ' + IMG + slug + '-1600.jpg ' + w + 'w'
    };
  }
  var BERGENFIELD = 'BERGENFIELD, NJ · NEW CONSTRUCTION';

  window.NHA = {
    core: {
      eyebrow: 'RESIDENTIAL ARCHITECT · BERGEN COUNTY, NJ',
      eyebrowLines: ['RESIDENTIAL ARCHITECT', 'BERGEN COUNTY, NJ'],
      h1: 'Homes that fit your life.',
      sub: 'New homes, additions, renovations and zoning approvals across North Jersey and the New York suburbs.',
      phone: '(201) 494-4224',
      phoneHref: 'tel:+12014944224',
      email: 'noah@nha-arch.com',
      emailHref: 'mailto:noah@nha-arch.com',
      firm: 'Noah Harris Adler Architect LLC'
    },

    buttons: {
      seeWork: 'SEE THE WORK',
      start: 'START A PROJECT',
      call: 'CALL (201) 494-4224',
      send: 'SEND TO NOAH',
      allProjects: 'ALL PROJECTS',
      meetNoah: 'MEET NOAH',
      close: 'CLOSE'
    },

    nav: ['HOME', 'WORK', 'SERVICES', 'ZONING', 'ABOUT', 'CONTACT'],

    proof: [
      { big: '15+', label: 'YEARS IN PRACTICE', confirm: true },
      { big: 'NJ + NY', label: 'LICENSED ARCHITECT' },
      { big: 'RA, NCARB', label: 'CARNEGIE MELLON', confirm: true }
    ],

    services: [
      {
        id: 'new-homes', num: '01', n: 1,
        name: 'NEW HOMES',
        line: 'Ground-up design, concept to construction documents.',
        note: 'ground-up, concept to construction docs',
        head: 'A custom home, built the way you want it.',
        body: 'Ground-up residential design that fits your lifestyle, your taste and your budget, and complies with local zoning and building codes.',
        formType: 'New home'
      },
      {
        id: 'additions', num: '02', n: 2,
        name: 'ADDITIONS',
        line: 'More room that looks original to the house.',
        note: 'more room that looks original',
        head: 'Outgrown your space? Stay in the neighborhood you love.',
        body: 'Additions that feel original to the house. More living space, better flow, more long-term value.',
        formType: 'Addition'
      },
      {
        id: 'renovations', num: '03', n: 3,
        name: 'RENOVATIONS',
        line: 'New layout, better flow, same address.',
        note: 'new layout, better flow, same address',
        head: 'Love your home but not the layout?',
        body: 'An open floor plan, better circulation or a complete transformation. Noah guides the renovation from idea to execution, without the guesswork.',
        formType: 'Renovation'
      },
      {
        id: 'zoning', num: '04', n: 4,
        name: 'PLANNING & ZONING',
        namePlus: 'PLANNING + ZONING',
        line: 'Feasibility studies, variances, board testimony.',
        note: 'feasibility, variances, board testimony',
        head: 'Know what you can build before you spend on design.',
        list: [
          'Zoning analysis and feasibility studies',
          'Building size, height, setbacks, coverage and FAR',
          'Variance applications',
          'Planning and zoning board testimony'
        ],
        noteLong: 'Noah has testified before planning and zoning boards throughout Bergen County and the surrounding counties, and before the NYC Landmarks Preservation Commission.',
        confirm: true,
        button: 'ASK NOAH A ZONING QUESTION',
        formType: 'Zoning question'
      }
    ],

    zoningHook: { label: 'ZONING FIRST', text: 'Can you build it? Find out before you design or buy.' },
    workHeading: 'Built in North Jersey.',
    contactHeading: 'Tell Noah what you want to build.',
    formHeading: 'What are you building?',

    areas: {
      label: 'WHERE WE WORK',
      list: ['Bergen County', 'North Jersey', 'Rockland', 'Westchester', 'Long Island']
    },

    about: {
      head: 'Noah Harris Adler, RA, NCARB',
      body: 'Registered architect in New Jersey and New York. Carnegie Mellon trained. A decade on high-end single-family residences, multi-family buildings and New York City townhouse renovations before opening his own practice.',
      quote: '“Architecture is the ultimate expression of creativity.”',
      confirm: true,
      portrait: { src: IMG + 'noah-adler.jpg', w: 329, h: 500, alt: 'Noah Harris Adler, RA, NCARB' }
    },

    form: {
      endpoint: 'https://formspree.io/f/REPLACE_WITH_NOAH_ID',
      fields: { name: 'Name', contact: 'Phone or email', type: 'Project type', more: 'Anything else?' },
      types: ['New home', 'Addition', 'Renovation', 'Zoning question', 'Not sure yet'],
      sending: 'SENDING',
      success: 'Sent. Noah has it.',
      failure: 'That did not go through. Call (201) 494-4224.'
    },

    footer: {
      firm: 'Noah Harris Adler Architect LLC',
      place: 'Bergen County, New Jersey',
      links: ['WORK', 'SERVICES', 'ZONING', 'ABOUT', 'CONTACT'],
      copyright: '© 2026 Noah Harris Adler Architect LLC',
      built: 'Built by Live Web Studios'
    },

    captions: { bergenfield: BERGENFIELD, bergenfieldShort: 'BERGENFIELD, NJ' },

    /* keyed by slug */
    photos: {
      'white-modern':     photo('white-modern', 1499, 1000, 'White two-story home with tall windows and a wide front lawn'),
      'bergenfield-front': photo('bergenfield-front', 1250, 1000, 'Front of a grey new construction home in Bergenfield, New Jersey, with a stone porch', BERGENFIELD),
      'bergenfield-rear': photo('bergenfield-rear', 1498, 1000, 'Rear of the Bergenfield home with two levels of decks', BERGENFIELD),
      'stucco-front':     photo('stucco-front', 1600, 900, 'White stucco home with arched windows and a paver driveway'),
      'stucco-aerial':    photo('stucco-aerial', 1600, 900, 'Aerial view of a white stucco home and its driveway'),
      'stucco-pool':      photo('stucco-pool', 1600, 900, 'Aerial view of a backyard with a pool and lawn'),
      'colonial-autumn':  photo('colonial-autumn', 1500, 1000, 'White colonial home in autumn with a gravel drive'),
      'street-view':      photo('street-view', 750, 1000, 'Three-story grey shingle home seen from the street'),
      'gambrel':          photo('gambrel', 1333, 1000, 'White home with gambrel roofs and a deep lawn'),
      'farmhouse':        photo('farmhouse', 1333, 1000, 'White farmhouse style home with black windows and a lawn'),
      'farmhouse-snow':   photo('farmhouse-snow', 1333, 1000, 'White farmhouse style home in the snow'),
      'board-batten':     photo('board-batten', 1333, 1000, 'White board and batten home with black windows'),
      'stone-chimney':    photo('stone-chimney', 1503, 1000, 'Detail of a stone chimney and balcony on a white home')
    },

    /* order for the "all 13" grids. Bergenfield first because it is the one captioned project. */
    allPhotos: ['bergenfield-front', 'bergenfield-rear', 'white-modern', 'farmhouse', 'gambrel', 'farmhouse-snow', 'colonial-autumn',
      'stucco-front', 'stucco-aerial', 'stucco-pool', 'board-batten', 'stone-chimney', 'street-view']
  };

  /* Small DOM helper shared by the "all 13 photos" grids. Returns a <figure>.
     Captions only where the town and project type are known. */
  window.NHA.figure = function (slug, opts) {
    opts = opts || {};
    var p = window.NHA.photos[slug];
    var fig = document.createElement('figure');
    var img = document.createElement('img');
    img.src = opts.small ? p.srcSmall : p.srcMid;
    img.srcset = p.srcset;
    img.sizes = opts.sizes || '(max-width: 767px) 50vw, 25vw';
    img.alt = p.alt;
    img.width = p.w;
    img.height = p.h;
    img.loading = 'lazy';
    img.decoding = 'async';
    fig.appendChild(img);
    if (p.caption && opts.caption !== false) {
      var cap = document.createElement('figcaption');
      cap.textContent = p.caption;
      fig.appendChild(cap);
    }
    return fig;
  };
})();
