'use strict';

// Hide & Seek Rooms — Keep CACHE in sw.js in sync: 'hide-seek-rooms-' + GAME_VERSION
const GAME_VERSION = '1.2.000';
const GAME_VERSION_LABEL = 'v' + GAME_VERSION;
const GAME_NAME = 'Hide & Seek Rooms';

/** Stage size in drawing units. Set from the window by setView() in game.js. */
let W = 390;
let H = 844;
const SAVE_KEY = 'hide-seek-rooms-save-v1';

/** Modes: toy count + free vs challenge */
const MODES = {
  free:  { id: 'free',  name: 'Free Play',  toys: 3, rooms: 0 },
  cozy:  { id: 'cozy',  name: 'Cozy Seek',  toys: 3, rooms: 4 },
  seek:  { id: 'seek',  name: 'Seeker',     toys: 4, rooms: 6 },
  pro:   { id: 'pro',   name: 'Super Seek', toys: 5, rooms: 8 },
};
const MODE_ORDER = ['free', 'cozy', 'seek', 'pro'];

/** Toy ids. The drawn versions are in toys.js. */
const TOYS = ['star', 'ball', 'teddy', 'duck', 'cookie', 'car', 'balloon', 'book', 'apple', 'bone', 'fish', 'sock']
  .map(id => ({ id }));

/**
 * Rooms. pieces are the named places: three against the wall (left, middle,
 * right), then three lower on the floor (left, middle, right).
 * A picture is named '<room>-<piece>'; drawn versions are in pieces.js.
 */
const ROOMS = [
  { id: 'bedroom',    accent: '#8E63CE', wall: '#D9C6F2', floor: '#D9A66C', pieces: ['wardrobe', 'bed', 'nightstand', 'toybox', 'pillows', 'beanbag'] },
  { id: 'kitchen',    accent: '#F2785C', wall: '#FFD3B0', floor: '#FFF0D2', pieces: ['fridge', 'cabinet', 'oven', 'chair', 'table', 'basket'] },
  { id: 'living',     accent: '#4F7FD0', wall: '#BBD8F5', floor: '#C68A55', pieces: ['bookshelf', 'sofa', 'tv', 'plant', 'armchair', 'ottoman'] },
  { id: 'playground', accent: '#E8574F', wall: '#A9E1F7', floor: '#86C956', pieces: ['tree', 'playhouse', 'slide', 'bench', 'sandbox', 'tires'] },
  { id: 'bathroom',   accent: '#2FA9C4', wall: '#A9E8E4', floor: '#CBE6F7', pieces: ['shelf', 'sink', 'towels', 'hamper', 'tub', 'stool'] },
  { id: 'garden',     accent: '#4FA84A', wall: '#BDE8FA', floor: '#93D163', pieces: ['bush', 'birdhouse', 'pots', 'wheelbarrow', 'pumpkins', 'wateringcan'] },
];

const HINT_AFTER = 7;           // quiet seconds before a sparkle
const FIRST_HINT_AFTER = 1.5;   // the first room ever teaches sooner

const MENU_BUTTON_PX = 56;      // the in-play menu button, in screen pixels

// Times in seconds, all on the game clock. The next room is ready within 1.6 s.
const FOUND_TIME = 0.65;        // the toy pops out and flies to its slot
const DANCE_TIME = 0.5;         // the toys dance
const CURTAIN_TIME = 0.2;       // the curtain closes, and again opens
const CALM_WAIT = 0.9;          // calm motion: the next room simply appears
const WOBBLE_TIME = 0.5;        // an empty piece
