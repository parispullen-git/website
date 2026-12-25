// The house. Coordinates are percent of the room photo. go = page to open, to = room to enter.
// secret = only answers when the lights are out. fires = [x, y, strength]. tv = screen corners.
const D = (to, x, y, dir, name) => ({ id: 'to-' + to, to, x, y, dir, name });
const O = (id, x, y, name, go, note) => ({ id, x, y, name, go, note });
const X = (id, x, y, name, extra) => ({ id, x, y, name, secret: true, ...extra });

export const FLOORS = [['Rooftop', ['rooftop']], ['Level 28', ['closet', 'bedroom', 'bath', 'gallery']], ['Level 27', ['kitchen', 'living', 'study']], ['Level 26', ['musiclounge', 'cinema', 'gym', 'barbershop']], ['Street', ['arrival', 'city']]];

export const ROOMS = {
  living: { name: 'The living room', floor: 'Level 27', song: 'Views', tv: [.4368, .2014, .5836, .3369], fires: [[50, 38, 1], [75, 42, .5]],
    doors: [D('kitchen', 7, 57, 'left', 'Kitchen'), D('study', 93, 53, 'right', 'Study'), D('bedroom', 24, 28, 'up', 'Bedroom'), D('cinema', 50, 92, 'down', 'Cinema'), { id: 'to-gallery', go: 'gallery', to: 'gallery', x: 93, y: 15, dir: 'right', name: 'Art gallery' }],
    items: [
      { id: 'tv', x: 51, y: 27, name: 'Turn on the TV', act: 'tv', big: true },
      O('candle', 75, 42, 'The candle', 'candle'), O('car', 75, 13, 'The car on the wall', 'note', ['The car on the wall', 'Not the one in the garage. Paris drives a dark navy Stingray, a 1969. If you ever need to remember a number in this house, remember that one.', 'vault', 'Try the vault']),
      O('books', 48, 53, 'Coffee table books', 'books'), O('boxes', 44, 67, 'Suit boxes', 'style'), O('piano', 65, 82, 'The piano', 'listen'),
      O('eames', 12, 76, 'The reading chair', 'law'), O('whiskey', 7, 84, 'A drink, already poured', 'drink:0'), O('helmet', 88, 16, 'The portrait', 'dossier'),
      { id: 'vault', x: 92, y: 69, name: 'The vault', act: 'vault' }] },
  kitchen: { name: 'The kitchen', floor: 'Level 27', song: 'Passionfruit', fires: [[24, 19, .8], [29, 35, .4], [5, 88, .5]],
    doors: [D('living', 95, 66, 'right', 'Living room'), D('closet', 5, 12, 'up', 'Closet')],
    items: [O('cook', 60, 42, 'Paris, cooking', 'food'), O('card', 61, 66, 'The recipe card', 'food:0'), O('box', 38, 48, 'This week’s box', 'food'), O('espresso', 81, 34, 'Espresso machine', 'drink:2'), O('wine', 92, 45, 'The bar wall', 'drinks'), O('place', 88, 88, 'A place at the table', 'city'), O('flowers', 29, 34, 'Flowers and candles', 'candle')] },
  study: { name: 'The study', floor: 'Level 27', song: 'Champagne Poetry', fires: [[48, 57, .5], [33, 43, .5]],
    doors: [D('living', 4, 62, 'left', 'Living room'), D('gym', 25, 92, 'down', 'Gym'), D('bath', 95, 14, 'up', 'Bath')],
    items: [O('desk', 42, 38, 'Paris, at the desk', 'dossier'), O('journal', 49, 44, 'The journal', 'journal'), O('law', 35, 47, 'Today’s Law', 'law'), O('shelf', 52, 20, 'The bookshelf', 'books'), O('decanter', 77, 40, 'The decanters', 'drinks'), O('chess', 80, 81, 'The chess table', 'note', ['The chess table', 'Somebody left mid game. The next move is yours to think about, which is the point of keeping it here.', 'book:The 33 Strategies of War', 'Open The 33 Strategies of War']), O('skyline', 88, 21, 'Charlotte', 'city'),
      X('globe', 12, 47, 'The globe opens', { digit: 0 }), X('passage-ml', 20, 21, 'A door behind the books', { pass: 'musiclounge' })] },
  bedroom: { name: 'The bedroom', floor: 'Level 28', song: 'Marvins Room', fires: [[37, 34, 1], [45, 78, .4], [62, 92, .5]],
    doors: [D('closet', 5, 40, 'left', 'Closet'), D('bath', 88, 28, 'right', 'Bath'), D('living', 25, 93, 'down', 'Living room'), D('rooftop', 47, 12, 'up', 'Rooftop')],
    items: [O('suit', 63, 47, 'Tomorrow’s suit', 'style'), O('shoes', 72, 58, 'Black lace-ups', 'note', ['Black lace-ups', 'The gloves match the shoes. Black shoes, black gloves, black watch band. Brown goes with brown. That one rule does most of the work.', 'style', 'Lay out a look']), O('nightjournal', 90, 88, 'The nightstand journal', 'law'), O('novel', 45, 79, 'What’s on the table', 'books'), O('mono', 67, 18, 'The monogram', 'dossier'), O('candle2', 62, 92, 'The candle', 'candle')] },
  closet: { name: 'The closet', floor: 'Level 28', song: 'Furthest Thing', fires: [[46, 53, .5]],
    doors: [D('bedroom', 35, 17, 'right', 'Bedroom'), D('kitchen', 40, 93, 'down', 'Kitchen')],
    items: [O('blueprint', 59, 17, 'The Blueprint', 'style'), O('suits', 13, 37, 'The suits', 'style'), O('shirts', 92, 46, 'White shirts', 'note', ['White shirts', 'Crisp white, every time. No logos anywhere in this room. The clothes are custom, so nothing needs a name on it.', 'read:blueprint-book-01-navy-suit', 'Read Blueprint Book 01']), O('bottles', 14, 56, 'The fragrance shelf', 'urw'), O('gloves', 46, 21, 'Gloves and helmets', 'dossier'), O('boxes', 60, 70, 'New arrivals', 'journal:Style'),
      X('drawer', 10, 73, 'A false drawer', { digit: 1 }), X('passage-bs', 59, 30, 'Behind the poster', { pass: 'barbershop' })] },
  bath: { name: 'The bath', floor: 'Level 28', song: 'Jungle', fires: [[54, 82, .6], [95, 65, .6], [10, 45, .5]],
    doors: [D('bedroom', 4, 72, 'left', 'Bedroom'), D('study', 78, 92, 'down', 'Study')],
    items: [O('glass', 86, 32, 'Writing on the glass', 'law'), O('record', 56, 20, 'What’s playing', 'listen'), O('robe', 63, 17, 'The robe', 'note', ['The robe', 'Fragrance goes on warm skin. Out of the bath, before the shirt, and then you leave it alone.', 'urw', 'Open the UR Welcome file']), O('vanity', 10, 45, 'The vanity', 'urw'), O('book', 61, 81, 'A gentleman lives here', 'books'), O('candles', 54, 84, 'The candles', 'candle')] },
  musiclounge: { name: 'The music lounge', floor: 'Level 26', song: 'Pound Cake', fires: [[43, 60, .4], [3, 83, .6]],
    doors: [D('kitchen', 82, 12, 'up', 'Kitchen'), D('cinema', 74, 14, 'right', 'Cinema')],
    items: [O('player', 38, 33, 'The record player', 'listen'), O('sofa', 55, 68, 'Sit with Paris', 'listen'), O('bar', 85, 41, 'The bar', 'drinks'), O('whiskey2', 72, 71, 'Neat', 'drink:4'), O('cards', 90, 78, 'The card table', 'film:Rounders'), O('art', 37, 14, 'The wall', 'dossier'), O('box', 65, 94, 'The journal box', 'journal:Music'),
      X('groove', 23, 45, 'Something etched in the vinyl', { digit: 3 }), X('passage-st', 8, 62, 'Behind the figure', { pass: 'study' })] },
  cinema: { name: 'The cinema', floor: 'Level 26', song: 'Weston Road Flows', fires: [[25, 86, .5], [75, 86, .5]],
    doors: [D('musiclounge', 9, 76, 'left', 'Music lounge'), D('gym', 91, 76, 'right', 'Gym'), D('living', 50, 8, 'up', 'Living room')],
    items: [O('screen', 50, 32, 'The big screen', 'films'), O('casino', 14, 33, 'Casino Royale', 'films'), O('gangster', 20, 31, 'American Gangster', 'films'), O('scarface', 80, 33, 'Scarface', 'films'), O('bowl', 67, 88, 'Popcorn', 'films'), O('table', 50, 92, 'The snack table', 'drinks'),
      X('popcorn', 9, 55, 'The popcorn machine is hollow', { digit: 2 })] },
  gym: { name: 'The gym', floor: 'Level 26', song: 'Lord Knows', fires: [[91, 79, .6]],
    doors: [D('cinema', 4, 80, 'left', 'Cinema'), D('barbershop', 96, 45, 'right', 'Barbershop'), D('study', 50, 8, 'up', 'Study')],
    items: [{ id: 'boxer', x: 78, y: 38, name: 'Fight the boxer', act: 'game', big: true }, O('ring', 21, 30, 'The ring', 'note', ['The ring', 'After Hours is twelve levels. Match the combination before it runs out. Paris holds the left corner.', 'game', 'Step in']), O('wall', 7, 20, 'Discipline creates freedom', 'law'), O('bench', 45, 59, 'The bench journal', 'journal:Sports'), O('weights', 36, 45, 'The rack', 'training'), O('yoga', 78, 70, 'The mat', 'training'), O('fruit', 9, 62, 'Towels and fruit', 'food')] },
  barbershop: { name: 'The barbershop', floor: 'Level 26', song: 'Trophies', fires: [[5, 75, .5], [15, 48, .4], [53, 69, .5]],
    doors: [D('gym', 3, 55, 'left', 'Gym'), D('closet', 60, 6, 'up', 'Closet')],
    items: [O('chair', 48, 37, 'The first chair', 'dossier'), O('motto', 19, 17, 'The house motto', 'law'), O('products', 90, 31, 'The shelf', 'urw'), O('book3', 24, 63, 'Waiting room reading', 'journal'), O('cart', 96, 72, 'The bar cart', 'drinks'), O('mirror', 70, 20, 'The mirror', 'style')] },
  rooftop: { name: 'The Skyline Club', floor: 'Rooftop', song: 'Controlla', fires: [[50, 42, .8]],
    doors: [D('bedroom', 50, 92, 'down', 'Bedroom')],
    items: [O('bar', 50, 42, 'The rooftop bar', 'drinks'), O('booth', 60, 78, 'The corner booth', 'city'), O('pool', 20, 65, 'The pool', 'listen'), O('guests', 38, 60, 'The guests', 'case:hotel')] },
  arrival: { name: 'The Compliment Hotel', floor: 'Street level', song: 'Over My Dead Body', fires: [],
    doors: [D('living', 47, 60, 'up', 'Up to the penthouse')],
    items: [O('car', 72, 79, 'The car', 'journal:Motors'), O('desk', 27, 55, 'The concierge', 'concierge'), O('hotel', 50, 24, 'The Compliment Hotel', 'case:hotel'), O('town', 86, 58, 'Take the car into Charlotte', 'city:drive')] },
};
export const BEYOND = { gallery: ['The gallery', 'img/rooms/gallery-s.webp'], city: ['Charlotte', 'img/me/charlotte.webp'] };
export const CODE = '1969';
